import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/* Vidéos d'intro du Mode cinéma faites par l'IA (service fal.ai, modèle Google Veo 3.1 Fast).
   Le commerçant écrit ou dit une phrase (« burger grillé à la flamme ») ; Claude la transforme en vraie
   consigne de tournage, puis Veo tourne 6 secondes de vidéo verticale, sans son.
   Coût : environ 0,10 $ la seconde en 1080p sans son, soit ~0,60 $ la vidéo (3 incluses par site payé),
   + ~0,08 $ quand on fait les images de départ et d'arrivée (transformation : burger qui se décompose…). */

const T2V = "fal-ai/veo3.1/fast";
const I2V = "fal-ai/veo3.1/fast/image-to-video";
/** Vidéo qui va d'une image de départ à une image d'arrivée (burger entier → burger décomposé, boîte fermée → ouverte…). */
const FLF = "fal-ai/veo3.1/fast/first-last-frame-to-video";
/** Images de départ et d'arrivée (Nano Banana, ~0,04 $ l'image). */
const IMG = "fal-ai/nano-banana";
/** « Essai » : Veo 3.1 Lite en 720p (~0,03 $/s, ~0,18 $ la vidéo) pour essayer pas cher ;
    « Qualité max » : Veo 3.1 Fast en 1080p (~0,10 $/s, ~0,60 $ la vidéo). */
export type VideoQuality = "essai" | "max";
const MODELS: Record<VideoQuality, { t2v: string; i2v: string; flf: string; resolution: string }> = {
  essai: { t2v: "fal-ai/veo3.1/lite", i2v: "fal-ai/veo3.1/lite/image-to-video", flf: "fal-ai/veo3.1/lite/first-last-frame-to-video", resolution: "720p" },
  max: { t2v: T2V, i2v: I2V, flf: FLF, resolution: "1080p" },
};
const IMG_EDIT = "fal-ai/nano-banana/edit";

export const videoAiReady = () => Boolean(process.env.FAL_KEY);

const auth = () => ({ Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" });

/** Transforme la demande du commerçant en consigne de tournage précise (en anglais, ce que Veo comprend le mieux),
    et trouve les mots à afficher pendant le défilement (« Avocat », « Steak »…), dans l'ordre où ils apparaissent. */
export type VideoPlan = { prompt: string; labels: string[]; start?: string; end?: string };

export async function videoPrompt(wish: string, business: string, fromPhoto: boolean): Promise<VideoPlan> {
  const client = new Anthropic();
  const long = wish.length > 220;
  const res = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 1500,
    output_config: { effort: "low" },
    system: `You write prompts for Google Veo, for the opening shot of a small business website (vertical phone video, 6 seconds, no sound).
Goal: a breathtaking, premium commercial shot, like a high-end TV ad. One single continuous shot, slow motion, locked or very slow camera, dramatic studio lighting, rich textures, shallow depth of field, ultra realistic, 4k detail.
Rules: describe ONLY what is seen. No text, no letters, no logos, no watermarks, no people's faces. Keep the main subject centered (the top and bottom of the frame will have text over them). Smooth, continuous motion from start to end (the video is scrubbed by scrolling).
${fromPhoto ? "The video starts from the business's own photo: keep its subject and colors, and bring it to life with motion." : ""}
${long ? "The owner wrote a detailed description: keep EVERY element, detail, color and the exact order of events they asked for. Describe the timeline second by second (0-1s, 1-2s… up to 6s)." : ""}
If the owner wants a TRANSFORMATION between two different states (something that comes apart into its parts / exploded view, opens, assembles or stacks up, transforms, is revealed), also write two still-image prompts in English, so the video can go exactly from the first to the last image:
- "start": a photorealistic premium product photo of the FIRST frame (vertical 9:16, subject centered, dark studio background, same style as the video), 40 to 90 words.
- "end": an edit instruction that turns that first image into the LAST frame, keeping the same subject, background, lighting and camera (e.g. "Separate the burger into its layers floating one above the other in this order from top to bottom: ... with small gaps, like a premium exploded view"), 30 to 90 words.
For STACKING / ASSEMBLING (a burger or a cake built layer by layer): "start" = only the base (e.g. the bottom bun alone on a board), "end" = the complete product with every layer in the requested order.
When several elements appear, make them appear ONE AT A TIME, in order, at regular intervals across the 6 seconds (each scroll step on the website shows the next one).
Otherwise leave "start" and "end" empty.
Also list the main elements the viewer sees appear, in order of appearance, as short French labels (1 to 3 words, capitalized, e.g. "Avocat", "Steak haché", "Pain brioché"). 0 to 6 labels; none if there are no distinct elements.
Answer ONLY with JSON: {"prompt": "<the prompt in English, ${long ? "120 to 260" : "60 to 110"} words>", "labels": ["..."], "start": "", "end": ""}`,
    messages: [{ role: "user", content: `Business: ${business}\nWhat the owner wants (in French): ${wish}` }],
  });
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  try {
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { prompt?: unknown; labels?: unknown; start?: unknown; end?: unknown };
    const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 1200) : "");
    const prompt = typeof json.prompt === "string" ? json.prompt.trim() : "";
    const labels = Array.isArray(json.labels) ? json.labels.filter((l): l is string => typeof l === "string" && !!l.trim()).map((l) => l.trim().slice(0, 40)).slice(0, 6) : [];
    if (prompt) return { prompt: prompt.slice(0, 2400), labels, start: str(json.start), end: str(json.end) };
  } catch { /* réponse sans JSON : on garde le texte tel quel */ }
  return { prompt: text.slice(0, 2400), labels: [] };
}

/** Fait une image (ou en modifie une) et renvoie son adresse. Appel direct : quelques secondes. */
async function image(prompt: string, from?: string) {
  const res = await fetch(`https://fal.run/${from ? IMG_EDIT : IMG}`, {
    method: "POST",
    headers: auth(),
    body: JSON.stringify({ prompt, ...(from ? { image_urls: [from] } : {}), aspect_ratio: "9:16", num_images: 1, output_format: "jpeg" }),
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => null)) as { images?: { url?: string }[] } | null;
  const url = data?.images?.[0]?.url;
  if (!res.ok || !url) throw new Error(`image ${res.status}`);
  return url;
}

/** Ce qu'il faut pour refaire la même vidéo en qualité max : la consigne de tournage et les images utilisées. */
export type VideoShot = { job: string; first?: string; last?: string; image?: string };

/** Lance le tournage ; renvoie l'adresse pour suivre la vidéo (+ les images utilisées, gardées pour « Passer en Qualité max »).
    Pour une transformation (burger qui se décompose…), on fait d'abord l'image de départ et celle d'arrivée,
    puis la vidéo va exactement de l'une à l'autre : bien plus fidèle qu'une simple phrase.
    `frames` : images déjà faites (montée en qualité d'un essai) → on ne les refait pas, le résultat reste le même. */
export async function startVideo(prompt: string, imageUrl?: string, plan?: Pick<VideoPlan, "start" | "end">, quality: VideoQuality = "max", frames?: { first: string; last: string }): Promise<VideoShot> {
  const m = MODELS[quality];
  if (frames) return { job: await submit(m.flf, prompt, m.resolution, undefined, { first_frame_url: frames.first, last_frame_url: frames.last }), ...frames };
  if (plan?.end && (imageUrl || plan.start)) {
    try {
      const first = imageUrl ?? (await image(plan.start!));
      const last = await image(plan.end, first);
      return { job: await submit(m.flf, prompt, m.resolution, undefined, { first_frame_url: first, last_frame_url: last }), first, last };
    } catch (err) {
      console.error("Vidéo IA : images de départ/arrivée impossibles, tournage simple", err);
    }
  }
  // À partir d'une photo : le modèle choisi, sinon Veo 3.1 Lite (même réglages).
  const endpoints = imageUrl ? [...new Set([m.i2v, MODELS.essai.i2v])] : [m.t2v];
  let lastError: unknown;
  for (const endpoint of endpoints) {
    try { return { job: await submit(endpoint, prompt, m.resolution, imageUrl), ...(imageUrl ? { image: imageUrl } : {}) }; } catch (err) { lastError = err; }
  }
  throw lastError;
}

async function submit(endpoint: string, prompt: string, resolution: string, imageUrl?: string, frames?: { first_frame_url: string; last_frame_url: string }) {
  const res = await fetch(`https://queue.fal.run/${endpoint}`, {
    method: "POST",
    headers: auth(),
    body: JSON.stringify({
      prompt,
      ...(imageUrl ? { image_url: imageUrl } : {}),
      ...(frames ?? {}),
      aspect_ratio: "9:16",
      duration: "6s",
      resolution,
      generate_audio: false,
      negative_prompt: "text, letters, words, logo, watermark, subtitles, blurry, low quality, distorted, cartoon",
    }),
  });
  const data = (await res.json().catch(() => null)) as { request_id?: string; status_url?: string; response_url?: string } | null;
  if (!res.ok || !data?.request_id) throw new Error(`fal ${res.status}`);
  // On garde l'adresse de suivi complète (elle contient le bon chemin du modèle).
  return data.response_url ?? `https://queue.fal.run/${endpoint}/requests/${data.request_id}`;
}

/** Arrête un tournage. En file d'attente : retiré, rien n'est facturé. Déjà en tournage : on demande l'arrêt. */
export async function cancelVideo(job: string): Promise<"removed" | "asked" | "too-late"> {
  if (!/^https:\/\/queue\.fal\.run\/[\w./-]+$/.test(job)) return "too-late";
  const res = await fetch(`${job}/cancel`, { method: "PUT", headers: auth() }).catch(() => null);
  if (res?.status === 200) return "removed";
  if (res?.status === 202) return "asked";
  return "too-late";
}

/** Où en est la vidéo : en cours, prête (adresse du fichier) ou ratée. */
export async function checkVideo(job: string): Promise<{ state: "pending"; phase: "queue" | "shoot"; position?: number } | { state: "done"; url: string } | { state: "error" }> {
  if (!/^https:\/\/queue\.fal\.run\/[\w./-]+$/.test(job)) return { state: "error" };
  const st = await fetch(`${job}/status`, { headers: auth() });
  const s = (await st.json().catch(() => null)) as { status?: string; queue_position?: number } | null;
  if (st.status >= 400 && st.status !== 404) return { state: "error" };
  if (s?.status === "IN_QUEUE") return { state: "pending", phase: "queue", position: typeof s.queue_position === "number" ? s.queue_position : undefined };
  if (s?.status !== "COMPLETED") return { state: "pending", phase: "shoot" };
  const out = await fetch(job, { headers: auth() });
  const r = (await out.json().catch(() => null)) as { video?: { url?: string } } | null;
  return r?.video?.url ? { state: "done", url: r.video.url } : { state: "error" };
}
