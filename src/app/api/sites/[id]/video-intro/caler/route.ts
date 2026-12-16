import Anthropic from "@anthropic-ai/sdk";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { createClient } from "@/lib/supabase/server";

/* « Mots calés sur la vidéo » (11/12) : l'IA vidéo ne respecte pas toujours le minutage demandé
   (parfois trois couches arrivent presque ensemble, puis plus rien pendant une seconde).
   Quand la vidéo est prête, l'éditeur prend une vingtaine de petites images de la vidéo finie et les envoie ici :
   Claude Haiku regarde à quel moment chaque élément apparaît vraiment, et on range ces moments (aiIntro.marks).
   Sur le site, chaque mot (« Steak haché », « Cheddar »…) s'affiche alors pile quand son élément tombe.
   Coût : environ 0,5 centime, une seule fois par vidéo. Gratuit pour le commerçant (aucun crédit utilisé). */

export const maxDuration = 45;

type AiIntro = NonNullable<NonNullable<SiteContent["cinema"]>["aiIntro"]>;
const FRAME = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const Body = z.object({
  src: z.string().url().max(500),
  /** Durée de la vidéo (secondes). */
  dur: z.number().min(1).max(30),
  /** Petites images de la vidéo, dans l'ordre, avec leur moment (secondes). */
  frames: z.array(z.object({ t: z.number().min(0).max(30), data: z.string().max(90_000).regex(FRAME) })).min(6).max(28),
  /** Moments (0 à 1) où un élément commence à tomber, trouvés sans IA en mesurant le mouvement (lib/site/motion-marks.ts). */
  motion: z.array(z.number().min(0).max(1)).max(12).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Images illisibles." }, { status: 400 });
  const { src, dur, frames, motion } = parsed.data;
  const { data: row } = await supabase.from("sites").select("content, published_content, status, slug").eq("id", id).maybeSingle();
  const content = parseStoredContent(row?.content);
  if (!row || !content?.cinema) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });

  // Seulement une vidéo de CE site (sur le site ou dans « Mes vidéos »), avec ses mots, et une seule fois.
  const all = [content.cinema.aiIntro, ...(content.cinema.library ?? [])].filter((v): v is AiIntro => !!v && v.src === src);
  const ai = all[0];
  const labels = ai?.labels?.filter((l) => l.trim()) ?? [];
  if (!ai || labels.length < 2 || labels.length !== ai.labels?.length) return NextResponse.json({ marks: null });
  if (ai.marks?.length === labels.length) return NextResponse.json({ marks: ai.marks });

  const list = labels.map((l, k) => `${k + 1}. ${l}`).join("\n");
  const guess = motion?.length === labels.length ? motion : null;
  const hint = guess ? `\nMeasured motion (a hint, not always right): something starts falling at ${guess.slice(1).map((x) => `${(x * dur).toFixed(2)} s`).join(", ")}.` : "";
  let marks: number[] | null = null;
  try {
    const res = await new Anthropic().messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 400,
      output_config: { effort: "low" },
      system: `You watch frames of a short food video in which a product is assembled from the bottom up, one element at a time: each element falls from the top of the frame and lands on the stack. You receive the frames in order, each preceded by its time in seconds.
For each element of the list, give the time (in seconds) of the FIRST frame where that element is visible in the picture (already falling from the top, or landed). The first element is there from 0 s.
Times never go backwards: an element listed later never appears before an earlier one. If an element never clearly appears, give the time where it most likely arrives.
Answer with JSON only: {"t":[<one number per element, in list order>]}`,
      messages: [{
        role: "user",
        content: [
          ...frames.flatMap((f) => [
            { type: "text" as const, text: `t = ${f.t.toFixed(2)} s` },
            { type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data: f.data.slice(f.data.indexOf(",") + 1) } },
          ]),
          { type: "text" as const, text: `Video length: ${dur.toFixed(2)} s. Elements, bottom to top (French names):\n${list}${hint}` },
        ],
      }],
    });
    const raw = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const json = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as { t?: unknown };
    const t = Array.isArray(json.t) ? json.t.map(Number) : [];
    if (t.length !== labels.length || t.some((x) => !Number.isFinite(x))) throw new Error(`réponse inattendue : ${raw.slice(0, 200)}`);
    marks = tidy(t.map((x) => x / dur));
  } catch (err) {
    // L'IA n'a pas répondu : on garde les moments mesurés sur le mouvement (bien mieux que des intervalles réguliers).
    console.error("Mots calés sur la vidéo (IA)", err);
    if (guess) marks = tidy(guess);
  }
  if (!marks) return NextResponse.json({ marks: null }, { status: 502 });
  const done = marks;
  try {

    // Relu juste avant d'écrire : on ne touche qu'aux moments de CETTE vidéo (sur le site et dans « Mes vidéos »).
    const { data: fresh } = await supabase.from("sites").select("content, published_content").eq("id", id).maybeSingle();
    const put = (c: SiteContent | null) => {
      if (!c?.cinema) return null;
      const set = (v?: AiIntro) => (v && v.src === src ? { ...v, marks: done } : v);
      return { ...c, cinema: { ...c.cinema, aiIntro: set(c.cinema.aiIntro), ...(c.cinema.library ? { library: c.cinema.library.map((v) => set(v)!) } : {}) } };
    };
    const update: Record<string, unknown> = {};
    const draft = put(parseStoredContent(fresh?.content));
    if (draft) update.content = draft;
    const live = put(parseStoredContent(fresh?.published_content));
    if (live) update.published_content = live;
    if (Object.keys(update).length) {
      const { error } = await supabase.from("sites").update(update).eq("id", id);
      if (error) throw error;
    }
    if (row.status === "en_ligne" && row.slug) revalidatePath(publicPath(row.slug));
    return NextResponse.json({ marks: done, content: draft });
  } catch (err) {
    console.error("Mots calés sur la vidéo", err);
    return NextResponse.json({ marks: null }, { status: 502 });
  }
}

/** Remet les moments dans l'ordre et laisse à chaque mot le temps d'être lu (au moins ≈ 5 % du film, soit 0,4 s sur 8 s). */
function tidy(raw: number[]) {
  const n = raw.length, gap = Math.min(0.05, 0.9 / n);
  const out: number[] = [];
  raw.forEach((x, k) => {
    const v = k === 0 ? 0 : Math.max(Math.min(Math.max(0, x), 0.97), out[k - 1] + gap);
    out.push(Math.round(Math.min(v, 0.97 - (n - 1 - k) * gap) * 1000) / 1000);
  });
  // Le plafond de la fin peut avoir réduit un écart : on repasse dans l'ordre.
  for (let k = 1; k < n; k++) out[k] = Math.max(out[k], out[k - 1]);
  return out;
}
