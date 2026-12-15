import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { canMakeVideo, recordVideo } from "@/lib/site/limits";
import { VIDEO_CREDITS } from "@/lib/pricing";
import { canUpgradeVideo as canUpgrade, isOwnVideo } from "@/lib/site/cinema-intros";
import { checkVideo, cancelVideo, startVideo, videoAiReady, videoPrompt } from "@/lib/site/video-ai";
import { createClient } from "@/lib/supabase/server";

/* Vidéo d'intro du Mode cinéma faite par l'IA.
   POST : le commerçant décrit sa vidéo (ou la dicte) → on lance le tournage (environ 1 à 2 minutes).
   PUT  : le commerçant envoie SA propre vidéo (gratuit, aucune IA).
   GET  : où en est la vidéo ; quand elle est prête, on la range dans notre stockage et elle passe en intro du site. */

export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };
const Body = z.object({
  wish: z.string().trim().max(2000).default(""),
  fromPhoto: z.boolean().default(false),
  quality: z.enum(["essai", "max"]).default("max"),
  /** « Passer en Qualité max » : refait la vidéo Essai avec la même consigne et les mêmes images. */
  upgrade: z.boolean().default(false),
});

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
async function saveAi({ supabase, row, content }: Loaded, id: string, aiIntro: NonNullable<SiteContent["cinema"]>["aiIntro"], intro?: "ia", library?: AiIntro[]) {
  const cine = content.cinema ?? { enabled: true, look: "energie" as const, transition: "auto" as const, speed: "normale" as const, giant: "auto" as const, giantText: "", intro: "auto" as const };
  const cinema = { ...cine, aiIntro, ...(intro ? { intro } : {}), ...(library ? { library } : {}) };
  const next = { ...content, cinema };
  const update: Record<string, unknown> = { content: next };
  const published = parseStoredContent(row.published_content);
  if (published?.cinema) update.published_content = { ...published, cinema: { ...published.cinema, aiIntro, ...(intro ? { intro } : {}), ...(library ? { library } : {}) } };
  const { error } = await supabase.from("sites").update(update).eq("id", id);
  if (error) throw error;
  if (row.status === "en_ligne" && row.slug) revalidatePath(publicPath(row.slug));
  return next;
}

/** Range une vidéo dans « Mes vidéos » (la plus récente en premier, sans doublon, 12 max). */
function shelve(list: AiIntro[] | undefined, ai: AiIntro | undefined): AiIntro[] {
  const out = (list ?? []).filter((v) => v.src && v.src !== ai?.src);
  if (ai?.src) out.unshift({ ...ai, status: "ready", upgrade: undefined });
  return out.slice(0, 12);
}

export async function POST(request: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await load(id);
  if ("error" in ctx) return ctx.error;
  if (!videoAiReady()) return NextResponse.json({ error: "La vidéo faite par l'IA n'est pas encore activée. En attendant, touchez « 📁 Ou mettre ma propre vidéo (gratuit) » juste en dessous. (code VIDEO-CLE)" }, { status: 503 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  const upgrade = parsed.success && parsed.data.upgrade;
  if (!parsed.success || (!upgrade && parsed.data.wish.length < 3)) return NextResponse.json({ error: "Décrivez votre vidéo en quelques mots (2000 caractères max)." }, { status: 400 });
  const c = ctx.content;
  const prev = c.cinema?.aiIntro;
  if (prev?.status === "pending") return NextResponse.json({ error: "Une vidéo est déjà en préparation. Patientez une minute." }, { status: 409 });
  if (upgrade && !(prev && canUpgrade(prev))) return NextResponse.json({ error: "Cette vidéo ne peut pas passer en qualité max. Refaites-la en choisissant « Qualité max »." }, { status: 400 });

  const quality = upgrade ? "max" : parsed.data.quality;
  const cost = VIDEO_CREDITS[quality];
  const blocked = await canMakeVideo(ctx.supabase, ctx.user, cost);
  if (blocked) return NextResponse.json({ error: blocked.message, subscribe: blocked.subscribe, packs: blocked.packs }, { status: 402 });

  try {
    let next: SiteContent;
    if (upgrade && prev?.veo) {
      // Même consigne, mêmes images de départ/arrivée (ou même photo) : seul le modèle change (Veo Fast 1080p).
      const frames = prev.first && prev.last ? { first: prev.first, last: prev.last } : undefined;
      const shot = await startVideo(prev.veo, frames ? undefined : prev.image, undefined, "max", frames, prev.secs === 8 ? 8 : 6);
      await recordVideo(ctx.supabase, ctx.user, cost);
      next = await saveAi(ctx, id, { ...prev, status: "pending", job: shot.job, at: new Date().toISOString(), quality: "max", upgrade: true });
    } else {
      const photo = upgrade ? prev?.image : parsed.data.fromPhoto ? c.photos.find((u) => /^https:\/\//.test(u)) : undefined;
      const business = [c.brand.name, c.brand.tagline, c.hero.eyebrow].filter(Boolean).join(" · ");
      // Essai fait avant le 09/12 (consigne non gardée) : on refait la vidéo avec la même description.
      const wish = upgrade ? prev?.prompt ?? "" : parsed.data.wish;
      const plan = await videoPrompt(wish, business, Boolean(photo));
      const { prompt, start, end } = plan;
      const labels = upgrade && prev?.labels?.length ? prev.labels : plan.labels;
      const shot = await startVideo(prompt, photo, { start, end, reverse: plan.reverse }, quality, undefined, plan.secs ?? 6);
      // Les crédits ne sont comptés qu'une fois le tournage vraiment lancé.
      await recordVideo(ctx.supabase, ctx.user, cost);
      next = await saveAi(ctx, id, { status: "pending", src: prev?.src ?? "", job: shot.job, prompt: wish, at: new Date().toISOString(), labels, quality, veo: prompt, secs: plan.secs, first: shot.first, last: shot.last, image: shot.image, ...(upgrade ? { upgrade: true } : {}) }, undefined, !upgrade && prev?.status === "ready" ? shelve(c.cinema?.library, prev) : undefined);
    }
    return NextResponse.json({ content: next });
  } catch (err) {
    console.error("Vidéo IA : lancement impossible", err);
    return NextResponse.json({ error: "L'IA vidéo ne répond pas. Réessayez dans un instant (code VIDEO-LANCEMENT)." }, { status: 502 });
  }
}

type AiIntro = NonNullable<NonNullable<SiteContent["cinema"]>["aiIntro"]>;

/** Les images de départ/arrivée du service vidéo ne sont gardées que quelques jours : on les range chez nous,
    pour pouvoir refaire la même vidéo en qualité max plus tard. En cas de souci, on garde l'adresse d'origine. */
async function keepFrame(ctx: Loaded, id: string, url: string | undefined, tag: string) {
  if (!url || url.includes(".supabase.co/")) return url;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return url;
    const name = `${ctx.user.id}/intro-${tag}-${id.slice(0, 8)}-${Date.now()}.jpg`;
    const up = await ctx.supabase.storage.from("photos").upload(name, await res.arrayBuffer(), { contentType: "image/jpeg", upsert: false });
    return up.error ? url : ctx.supabase.storage.from("photos").getPublicUrl(name).data.publicUrl;
  } catch {
    return url;
  }
}

/** Le tournage a raté : si c'était un passage en qualité max, on garde simplement la vidéo Essai. */
function failed(ai: AiIntro): AiIntro {
  return ai.upgrade && ai.src ? { ...ai, status: "ready", quality: "essai", upgrade: undefined } : { ...ai, status: "error", upgrade: undefined };
}

export async function GET(request: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await load(id);
  if ("error" in ctx) return ctx.error;
  if (new URL(request.url).searchParams.get("library")) return findLost(ctx, id);
  const ai = ctx.content.cinema?.aiIntro;
  if (!ai || ai.status !== "pending") return NextResponse.json({ content: ctx.content });
  try {
    const r = await checkVideo(ai.job);
    if (r.state === "pending") {
      // Plus de 15 minutes : on abandonne (le compteur n'est pas rendu, mais c'est très rare).
      if (Date.now() - Date.parse(ai.at) > 15 * 60_000) return NextResponse.json({ content: await saveAi(ctx, id, failed(ai)), failed: true });
      return NextResponse.json({ content: ctx.content, pending: true, phase: r.phase, position: r.position });
    }
    if (r.state === "error") return NextResponse.json({ content: await saveAi(ctx, id, failed(ai)), failed: true });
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
    // Gardées chez nous (les adresses du service d'images expirent) : qualité max, et image d'attente sur le site.
    const [first, last] = await Promise.all([keepFrame(ctx, id, ai.first, "debut"), keepFrame(ctx, id, ai.last, "fin")]);
    return NextResponse.json({ content: await saveAi(ctx, id, { ...ai, status: "ready", src, first, last, upgrade: undefined, marks: undefined }, "ia") });
  } catch (err) {
    console.error("Vidéo IA : récupération impossible", err);
    // Après 20 minutes de soucis, on arrête d'attendre : le commerçant voit un message et peut réessayer.
    if (Date.now() - Date.parse(ai.at) > 20 * 60_000) {
      try { return NextResponse.json({ content: await saveAi(ctx, id, failed(ai)), failed: true }); } catch { /* on renvoie l'erreur ci-dessous */ }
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
  // « Mes vidéos » : remettre une ancienne vidéo sur le site (celle d'avant retourne dans « Mes vidéos »).
  const use = typeof (body as { use?: unknown })?.use === "string" ? (body as { use: string }).use : "";
  if (use) {
    const cur = ctx.content.cinema?.aiIntro;
    if (cur?.status === "pending") return NextResponse.json({ error: "Attendez la fin de la vidéo en cours (ou arrêtez-la)." }, { status: 409 });
    const lib = ctx.content.cinema?.library ?? [];
    const pick = lib.find((v) => v.src === use);
    if (!pick) return NextResponse.json({ error: "Vidéo introuvable." }, { status: 404 });
    try {
      const rest = shelve(lib.filter((v) => v.src !== use), cur?.status === "ready" ? cur : undefined);
      return NextResponse.json({ content: await saveAi(ctx, id, { ...pick, status: "ready", upgrade: undefined }, "ia", rest) });
    } catch (err) {
      console.error("Mes vidéos : choix", err);
      return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
    }
  }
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
    const cur = ctx.content.cinema?.aiIntro;
    return NextResponse.json({ content: await saveAi(ctx, id, { status: "ready", src, job: "", prompt: "", at: new Date().toISOString() }, "ia", cur?.status === "ready" ? shelve(ctx.content.cinema?.library, cur) : undefined) });
  } catch (err) {
    console.error("Vidéo d'intro perso", err);
    return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
  }
}

/** Retire la vidéo d'une scène (?slot=1 à 4) : la photo revient. ?stop=1 : arrête la vidéo IA en cours. */
export async function DELETE(request: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await load(id);
  if ("error" in ctx) return ctx.error;
  // « Mes vidéos » : supprimer une ancienne vidéo (seulement sur demande du commerçant).
  const lib = new URL(request.url).searchParams.get("lib");
  if (lib) {
    const list = ctx.content.cinema?.library ?? [];
    if (!list.some((v) => v.src === lib)) return NextResponse.json({ error: "Vidéo introuvable." }, { status: 404 });
    try {
      const content = await saveAi(ctx, id, ctx.content.cinema?.aiIntro, undefined, list.filter((v) => v.src !== lib));
      // Le fichier lui-même, s'il est rangé dans le dossier de ce commerçant.
      const m = lib.match(/\/storage\/v1\/object\/public\/videos\/(.+)$/);
      if (m && decodeURIComponent(m[1]).startsWith(`${ctx.user.id}/intro/`)) await ctx.supabase.storage.from("videos").remove([decodeURIComponent(m[1])]).catch(() => null);
      return NextResponse.json({ content });
    } catch (err) {
      console.error("Mes vidéos : suppression", err);
      return NextResponse.json({ error: "Suppression impossible. Réessayez." }, { status: 500 });
    }
  }
  if (new URL(request.url).searchParams.get("stop")) {
    const ai = ctx.content.cinema?.aiIntro;
    if (!ai || ai.status !== "pending") return NextResponse.json({ content: ctx.content, stopped: "too-late" });
    // Les crédits du commerçant ne sont JAMAIS rendus à l'arrêt : images et tournage sont déjà payés au service vidéo.
    const stopped = await cancelVideo(ai.job);
    // L'ancienne vidéo revient sur le site (ou rien s'il n'y en avait pas).
    const back: AiIntro = ai.upgrade && ai.src
      ? { ...ai, status: "ready", quality: "essai", upgrade: undefined }
      : ai.src ? { ...ai, status: "ready", job: "", quality: undefined, veo: undefined, first: undefined, last: undefined, upgrade: undefined } : { ...ai, status: "error", upgrade: undefined };
    try {
      return NextResponse.json({ content: await saveAi(ctx, id, back), stopped });
    } catch (err) {
      console.error("Arrêt vidéo", err);
      return NextResponse.json({ error: "Arrêt impossible. Réessayez." }, { status: 500 });
    }
  }
  const slot = Number(new URL(request.url).searchParams.get("slot"));
  if (!Number.isInteger(slot) || slot < 1 || slot > 4) return NextResponse.json({ error: "Scène inconnue." }, { status: 400 });
  try {
    return NextResponse.json({ content: await saveClips(ctx, id, slot, "") });
  } catch (err) {
    console.error("Vidéo de scène", err);
    return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
  }
}

/** Retrouve les vidéos IA de ce site encore rangées chez nous mais plus dans la liste (faites avant « Mes vidéos »). */
async function findLost(ctx: Loaded, id: string) {
  const cine = ctx.content.cinema;
  const known = new Set([cine?.aiIntro?.src, ...(cine?.library ?? []).map((v) => v.src), ...(cine?.clips ?? [])].filter(Boolean));
  const { data } = await ctx.supabase.storage.from("videos").list(`${ctx.user.id}/intro`, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  const found: AiIntro[] = (data ?? [])
    .filter((f) => f.name.startsWith(`ia-${id.slice(0, 8)}-`))
    .map((f) => ({ name: f.name, src: ctx.supabase.storage.from("videos").getPublicUrl(`${ctx.user.id}/intro/${f.name}`).data.publicUrl, at: f.created_at ?? "" }))
    .filter((f) => !known.has(f.src))
    .map((f) => ({ status: "ready" as const, src: f.src, job: "", prompt: "", at: f.at }));
  if (!found.length) return NextResponse.json({ content: ctx.content, found: 0 });
  const library = [...(cine?.library ?? []), ...found].slice(0, 12);
  try {
    return NextResponse.json({ content: await saveAi(ctx, id, cine?.aiIntro, undefined, library), found: found.length });
  } catch (err) {
    console.error("Mes vidéos : recherche", err);
    return NextResponse.json({ content: ctx.content, found: 0 });
  }
}
