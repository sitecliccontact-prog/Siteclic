import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { canMakeVideo, recordVideo } from "@/lib/site/limits";
import { VIDEO_CREDITS } from "@/lib/pricing";
import { isOwnVideo } from "@/lib/site/cinema-intros";
import { checkVideo, startVideo, videoAiReady, videoPrompt } from "@/lib/site/video-ai";
import { createClient } from "@/lib/supabase/server";

/* Vidéo d'intro du Mode cinéma faite par l'IA.
   POST : le commerçant décrit sa vidéo (ou la dicte) → on lance le tournage (environ 1 à 2 minutes).
   PUT  : le commerçant envoie SA propre vidéo (gratuit, aucune IA).
   GET  : où en est la vidéo ; quand elle est prête, on la range dans notre stockage et elle passe en intro du site. */

export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };
const Body = z.object({ wish: z.string().trim().min(3).max(2000), fromPhoto: z.boolean().default(false), quality: z.enum(["essai", "max"]).default("max") });

async function load(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 }) } as const;
  const { data: row } = await supabase.from("sites").select("content, published_content, status, slug").eq("id", id).maybeSingle();
  const content = parseStoredContent(row?.content);
  if (!row || !content) return { error: NextResponse.json({ error: "Site introuvable." }, { status: 404 }) } as const;
  return { supabase, user, row, content } as const;
}

type Loaded = Exclude<Awaited<ReturnType<typeof load>>, { error: NextResponse }>;

/** Enregistre la vidéo du site (brouillon + site en ligne, comme les autres réglages). */
async function saveAi({ supabase, row, content }: Loaded, id: string, aiIntro: NonNullable<SiteContent["cinema"]>["aiIntro"], intro?: "ia") {
  const cine = content.cinema ?? { enabled: true, look: "energie" as const, transition: "auto" as const, speed: "normale" as const, giant: "auto" as const, giantText: "", intro: "auto" as const };
  const cinema = { ...cine, aiIntro, ...(intro ? { intro } : {}) };
  const next = { ...content, cinema };
  const update: Record<string, unknown> = { content: next };
  const published = parseStoredContent(row.published_content);
  if (published?.cinema) update.published_content = { ...published, cinema: { ...published.cinema, aiIntro, ...(intro ? { intro } : {}) } };
  const { error } = await supabase.from("sites").update(update).eq("id", id);
  if (error) throw error;
  if (row.status === "en_ligne" && row.slug) revalidatePath(publicPath(row.slug));
  return next;
}

export async function POST(request: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await load(id);
  if ("error" in ctx) return ctx.error;
  if (!videoAiReady()) return NextResponse.json({ error: "La vidéo par l'IA arrive très bientôt (code VIDEO-CLE)." }, { status: 503 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Décrivez votre vidéo en quelques mots (2000 caractères max)." }, { status: 400 });
  if (ctx.content.cinema?.aiIntro?.status === "pending") return NextResponse.json({ error: "Une vidéo est déjà en préparation. Patientez une minute." }, { status: 409 });

  const cost = VIDEO_CREDITS[parsed.data.quality];
  const blocked = await canMakeVideo(ctx.supabase, ctx.user, cost);
  if (blocked) return NextResponse.json({ error: blocked.message, subscribe: blocked.subscribe, packs: blocked.packs }, { status: 402 });

  const c = ctx.content;
  const photo = parsed.data.fromPhoto ? c.photos.find((u) => /^https:\/\//.test(u)) : undefined;
  try {
    const business = [c.brand.name, c.brand.tagline, c.hero.eyebrow].filter(Boolean).join(" · ");
    const { prompt, labels, start, end } = await videoPrompt(parsed.data.wish, business, Boolean(photo));
    const job = await startVideo(prompt, photo, { start, end }, parsed.data.quality);
    // Les crédits ne sont comptés qu'une fois le tournage vraiment lancé.
    await recordVideo(ctx.supabase, ctx.user, cost);
    const next = await saveAi(ctx, id, { status: "pending", src: c.cinema?.aiIntro?.src ?? "", job, prompt: parsed.data.wish, at: new Date().toISOString(), labels });
    return NextResponse.json({ content: next });
  } catch (err) {
    console.error("Vidéo IA : lancement impossible", err);
    return NextResponse.json({ error: "L'IA vidéo ne répond pas. Réessayez dans un instant (code VIDEO-LANCEMENT)." }, { status: 502 });
  }
}

export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await load(id);
  if ("error" in ctx) return ctx.error;
  const ai = ctx.content.cinema?.aiIntro;
  if (!ai || ai.status !== "pending") return NextResponse.json({ content: ctx.content });
  try {
    const r = await checkVideo(ai.job);
    if (r.state === "pending") {
      // Plus de 15 minutes : on abandonne (le compteur n'est pas rendu, mais c'est très rare).
      if (Date.now() - Date.parse(ai.at) > 15 * 60_000) return NextResponse.json({ content: await saveAi(ctx, id, { ...ai, status: "error" }) });
      return NextResponse.json({ content: ctx.content, pending: true, phase: r.phase, position: r.position });
    }
    if (r.state === "error") return NextResponse.json({ content: await saveAi(ctx, id, { ...ai, status: "error" }) });
    // Prête : on la range chez nous (l'adresse du service vidéo n'est pas permanente).
    const file = await fetch(r.url);
    if (!file.ok) throw new Error(`téléchargement ${file.status}`);
    const bytes = await file.arrayBuffer();
    // Rangée dans le dossier « videos » (celui des vidéos envoyées par le commerçant : il accepte déjà le MP4 jusqu'à 50 Mo).
    // Avant, on la rangeait dans « photos », qui refuse les vidéos tant que le texte SQL 26 n'a pas été lancé : la vidéo restait bloquée.
    const name = `${ctx.user.id}/intro/ia-${id.slice(0, 8)}-${Date.now()}.mp4`;
    let src = "";
    const up = await ctx.supabase.storage.from("videos").upload(name, bytes, { contentType: "video/mp4", cacheControl: "31536000", upsert: false });
    if (!up.error) src = ctx.supabase.storage.from("videos").getPublicUrl(name).data.publicUrl;
    else {
      console.error("Vidéo IA : dossier videos refusé, essai dans photos", up.error);
      const alt = `${ctx.user.id}/intro-${id.slice(0, 8)}-${Date.now()}.mp4`;
      const up2 = await ctx.supabase.storage.from("photos").upload(alt, bytes, { contentType: "video/mp4", upsert: false });
      if (up2.error) throw up2.error;
      src = ctx.supabase.storage.from("photos").getPublicUrl(alt).data.publicUrl;
    }
    return NextResponse.json({ content: await saveAi(ctx, id, { ...ai, status: "ready", src }, "ia") });
  } catch (err) {
    console.error("Vidéo IA : récupération impossible", err);
    // Après 20 minutes de soucis, on arrête d'attendre : le commerçant voit un message et peut réessayer.
    if (Date.now() - Date.parse(ai.at) > 20 * 60_000) {
      try { return NextResponse.json({ content: await saveAi(ctx, id, { ...ai, status: "error" }) }); } catch { /* on renvoie l'erreur ci-dessous */ }
    }
    return NextResponse.json({ error: "Récupération de la vidéo impossible pour le moment (code VIDEO-STOCKAGE).", content: ctx.content, pending: true }, { status: 502 });
  }
}

const Own = z.object({ src: z.string().max(500), slot: z.number().int().min(1).max(4).optional() });
const Labels = z.object({ labels: z.array(z.string().trim().max(40)).max(8) });

/** Vidéos des scènes (une par photo après l'ouverture), rangées dans le brouillon et le site en ligne. */
async function saveClips({ supabase, row, content }: Loaded, id: string, slot: number, src: string) {
  const cine = content.cinema ?? { enabled: true, look: "energie" as const, transition: "auto" as const, speed: "normale" as const, giant: "auto" as const, giantText: "", intro: "auto" as const };
  const put = (list: string[] | undefined) => {
    const next = Array.from({ length: 4 }, (_, k) => list?.[k] ?? "");
    next[slot - 1] = src;
    return next;
  };
  const clips = put(cine.clips);
  const next = { ...content, cinema: { ...cine, clips } };
  const update: Record<string, unknown> = { content: next };
  const published = parseStoredContent(row.published_content);
  if (published?.cinema) update.published_content = { ...published, cinema: { ...published.cinema, clips: put(published.cinema.clips) } };
  const { error } = await supabase.from("sites").update(update).eq("id", id);
  if (error) throw error;
  if (row.status === "en_ligne" && row.slug) revalidatePath(publicPath(row.slug));
  return next;
}

export async function PUT(request: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await load(id);
  if ("error" in ctx) return ctx.error;
  const body = await request.json().catch(() => null);
  // Les mots qui s'affichent pendant la vidéo, modifiés par le commerçant.
  const words = Labels.safeParse(body);
  if (words.success && !(body as { src?: unknown })?.src) {
    const ai = ctx.content.cinema?.aiIntro;
    if (!ai) return NextResponse.json({ error: "Créez d'abord votre vidéo." }, { status: 400 });
    try {
      return NextResponse.json({ content: await saveAi(ctx, id, { ...ai, labels: words.data.labels.filter(Boolean) }) });
    } catch (err) {
      console.error("Mots de la vidéo", err);
      return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
    }
  }
  const parsed = Own.safeParse(body);
  const src = parsed.success ? parsed.data.src : "";
  // Seulement une vidéo rangée dans le dossier de ce commerçant.
  if (!isOwnVideo(src) || !src.includes(`/public/videos/${ctx.user.id}/intro/`)) return NextResponse.json({ error: "Vidéo non reconnue. Réessayez." }, { status: 400 });
  try {
    if (parsed.data?.slot) return NextResponse.json({ content: await saveClips(ctx, id, parsed.data.slot, src) });
    return NextResponse.json({ content: await saveAi(ctx, id, { status: "ready", src, job: "", prompt: "", at: new Date().toISOString() }, "ia") });
  } catch (err) {
    console.error("Vidéo d'intro perso", err);
    return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
  }
}

/** Retire la vidéo d'une scène (?slot=1 à 4) : la photo revient. */
export async function DELETE(request: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await load(id);
  if ("error" in ctx) return ctx.error;
  const slot = Number(new URL(request.url).searchParams.get("slot"));
  if (!Number.isInteger(slot) || slot < 1 || slot > 4) return NextResponse.json({ error: "Scène inconnue." }, { status: 400 });
  try {
    return NextResponse.json({ content: await saveClips(ctx, id, slot, "") });
  } catch (err) {
    console.error("Vidéo de scène", err);
    return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
  }
}
