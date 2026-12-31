import { NextResponse } from "next/server";
import { z } from "zod";
import { CAP_CENTS, EDIT_MODEL, FILM_CENTS, IMAGE_CENTS, IMAGE_MODEL, RECIPES, VIDEO_MODEL, type TradeVideo } from "@/lib/site/trade-videos";
import { checkVideo, queueJob, videoAiReady } from "@/lib/site/video-ai";
import { createClient } from "@/lib/supabase/server";
import { isTeam } from "@/lib/team";

/* Vidéos de métier (propriétaire seulement).
   POST { trade }  : fait l'image du produit.
   POST { film }   : l'image plaît → image de départ, puis vidéo.
   GET             : fait avancer le travail en cours et renvoie la liste.
   La dépense est écrite AVANT chaque commande à fal.ai, et rien ne part au-delà du plafond. */

export const maxDuration = 60;

const Body = z.union([z.object({ trade: z.string().max(40) }), z.object({ film: z.string().uuid() })]);
const BUSY = ["image", "depart", "lancement", "video"];
const COLUMNS = "id, trade, step, job, cost_cents, first_url, last_url, src, updated_at, created_at";

async function owner() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user && isTeam(user) ? { supabase, user } : null;
}
type Owner = NonNullable<Awaited<ReturnType<typeof owner>>>;

const no = (error: string, status: number) => NextResponse.json({ error }, { status });

async function list({ supabase }: Owner) {
  const { data, error } = await supabase.from("trade_videos").select(COLUMNS).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as TradeVideo[];
}
const spent = (rows: TradeVideo[]) => rows.reduce((t, r) => t + r.cost_cents, 0);
const answer = async (o: Owner) => { const rows = await list(o); return NextResponse.json({ rows, spent: spent(rows) }); };

/** Change une ligne seulement si elle est encore à l'étape attendue : deux appels en même temps ne lancent jamais deux fois. */
async function move({ supabase }: Owner, row: TradeVideo, patch: Partial<TradeVideo>) {
  const { data, error } = await supabase.from("trade_videos").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", row.id).eq("step", row.step).select("id");
  if (error) throw error;
  return Boolean(data?.length);
}

/** Range un fichier de fal.ai chez nous (ses adresses ne durent que quelques jours). */
async function keep({ supabase, user }: Owner, row: TradeVideo, url: string, kind: "fini" | "ouvert" | "film") {
  const file = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!file.ok) throw new Error(`téléchargement ${file.status}`);
  const film = kind === "film";
  const bucket = supabase.storage.from(film ? "videos" : "photos");
  const name = `${user.id}/metier/${row.trade}-${kind}-${row.id.slice(0, 8)}.${film ? "mp4" : "jpg"}`;
  const up = await bucket.upload(name, await file.arrayBuffer(), { contentType: film ? "video/mp4" : "image/jpeg", cacheControl: "31536000", upsert: false });
  // Déjà rangé par un appel juste avant : même fichier, même adresse.
  if (up.error && !/exist/i.test(up.error.message)) throw up.error;
  return bucket.getPublicUrl(name).data.publicUrl;
}

const image = { aspect_ratio: "16:9", resolution: "2K", num_images: 1, output_format: "jpeg" };

export async function POST(request: Request) {
  const o = await owner();
  if (!o) return no("Réservé au propriétaire.", 403);
  if (!videoAiReady()) return no("L'IA vidéo n'est pas branchée sur cette version du site.", 503);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return no("Demande non comprise.", 400);
  try {
    const rows = await list(o);
    if (rows.some((r) => BUSY.includes(r.step))) return no("Une vidéo est déjà en préparation. Attends qu'elle soit finie.", 409);

    if ("trade" in parsed.data) {
      const { trade } = parsed.data;
      if (!Object.hasOwn(RECIPES, trade)) return no("Ce métier n'est pas encore prêt.", 400);
      if (spent(rows) + IMAGE_CENTS > CAP_CENTS) return no("Le plafond de dépense est atteint. Rien n'a été lancé.", 402);
      const { data, error } = await o.supabase.from("trade_videos").insert({ trade, cost_cents: IMAGE_CENTS }).select(COLUMNS).single();
      if (error) throw error;
      const row = data as TradeVideo;
      try {
        await move(o, row, { job: await queueJob(IMAGE_MODEL, { prompt: RECIPES[trade].closed, ...image }) });
      } catch (err) {
        await move(o, row, { step: "erreur", cost_cents: 0 });
        throw err;
      }
      return await answer(o);
    }

    const id = parsed.data.film;
    const row = rows.find((r) => r.id === id);
    if (!row || row.step !== "choix") return no("Cette image n'est plus disponible.", 404);
    if (spent(rows) + FILM_CENTS > CAP_CENTS) return no("Il ne reste pas assez avant le plafond de dépense. Rien n'a été lancé.", 402);
    // La place de la vidéo entière est réservée dès maintenant dans le plafond.
    if (!(await move(o, row, { step: "depart", job: "", cost_cents: row.cost_cents + FILM_CENTS }))) return await answer(o);
    const now = { ...row, step: "depart" as const };
    try {
      await move(o, now, { job: await queueJob(EDIT_MODEL, { prompt: RECIPES[row.trade].open, image_urls: [row.last_url], ...image }) });
    } catch (err) {
      await move(o, now, { step: "choix", cost_cents: row.cost_cents });
      throw err;
    }
    return await answer(o);
  } catch (err) {
    console.error("Vidéo de métier : lancement", err);
    return no("L'IA vidéo ne répond pas. Réessaie dans un instant.", 502);
  }
}

/** Fait avancer d'une étape le travail en cours, s'il est prêt. */
async function advance(o: Owner, row: TradeVideo) {
  const age = Date.now() - Date.parse(row.updated_at);
  // Coupé net entre deux étapes : on rend la main (la dépense reste comptée, par prudence).
  if (!row.job || row.step === "lancement") {
    if (age > 3 * 60_000) await move(o, row, { step: "erreur" });
    return;
  }
  const r = await checkVideo(row.job);
  if (r.state === "pending") {
    if (age > 30 * 60_000) await move(o, row, { step: "erreur" });
    return;
  }
  if (r.state === "error") {
    await move(o, row, { step: "erreur" });
    return;
  }
  if (row.step === "image") await move(o, row, { step: "choix", job: "", last_url: await keep(o, row, r.url, "fini") });
  if (row.step === "video") await move(o, row, { step: "pret", job: "", src: await keep(o, row, r.url, "film") });
  if (row.step === "depart") {
    const first_url = await keep(o, row, r.url, "ouvert");
    if (!(await move(o, row, { step: "lancement", job: "", first_url }))) return;
    const now = { ...row, step: "lancement" as const };
    try {
      const job = await queueJob(VIDEO_MODEL, {
        prompt: RECIPES[row.trade].film, first_frame_url: first_url, last_frame_url: row.last_url,
        aspect_ratio: "16:9", duration: "8s", resolution: "1080p", generate_audio: false,
        negative_prompt: "text, letters, logo, watermark, blurry, low quality, morphing, distorted food, plastic, cartoon, camera shake",
      });
      await move(o, now, { step: "video", job });
    } catch (err) {
      await move(o, now, { step: "erreur" });
      throw err;
    }
  }
}

export async function GET() {
  const o = await owner();
  if (!o) return no("Réservé au propriétaire.", 403);
  try {
    const current = (await list(o)).find((r) => BUSY.includes(r.step));
    if (current) {
      await advance(o, current).catch(async (err) => {
        console.error("Vidéo de métier : suivi", err);
        // Toujours bloqué après 30 minutes : on libère le bouton.
        if (Date.now() - Date.parse(current.updated_at) > 30 * 60_000) await move(o, current, { step: "erreur" });
      });
    }
    return await answer(o);
  } catch (err) {
    console.error("Vidéo de métier : liste", err);
    return no("Impossible de lire l'avancement pour le moment.", 502);
  }
}
