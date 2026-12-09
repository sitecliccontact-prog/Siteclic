import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/* Vidéos d'intro du Mode cinéma faites par l'IA (service fal.ai, modèle Google Veo 3.1 Fast).
   Le commerçant écrit ou dit une phrase (« burger grillé à la flamme ») ; Claude la transforme en vraie
   consigne de tournage, puis Veo tourne 6 secondes de vidéo verticale, sans son.
   Coût : environ 0,10 $ la seconde en 1080p sans son, soit ~0,60 $ la vidéo (3 incluses par site payé). */

const T2V = "fal-ai/veo3.1/fast";
const I2V = "fal-ai/veo3.1/fast/image-to-video";
/** Vidéos incluses par site payé. */
export const VIDEOS_PER_SITE = 3;

export const videoAiReady = () => Boolean(process.env.FAL_KEY);

const auth = () => ({ Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" });

/** Transforme la demande du commerçant en consigne de tournage précise (en anglais, ce que Veo comprend le mieux),
    et trouve les mots à afficher pendant le défilement (« Avocat », « Steak »…), dans l'ordre où ils apparaissent. */
export async function videoPrompt(wish: string, business: string, fromPhoto: boolean): Promise<{ prompt: string; labels: string[] }> {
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
Also list the main elements the viewer sees appear, in order of appearance, as short French labels (1 to 3 words, capitalized, e.g. "Avocat", "Steak haché", "Pain brioché"). 0 to 6 labels; none if there are no distinct elements.
Answer ONLY with JSON: {"prompt": "<the prompt in English, ${long ? "120 to 260" : "60 to 110"} words>", "labels": ["..."]}`,
    messages: [{ role: "user", content: `Business: ${business}\nWhat the owner wants (in French): ${wish}` }],
  });
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  try {
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { prompt?: unknown; labels?: unknown };
    const prompt = typeof json.prompt === "string" ? json.prompt.trim() : "";
    const labels = Array.isArray(json.labels) ? json.labels.filter((l): l is string => typeof l === "string" && !!l.trim()).map((l) => l.trim().slice(0, 40)).slice(0, 6) : [];
    if (prompt) return { prompt: prompt.slice(0, 2400), labels };
  } catch { /* réponse sans JSON : on garde le texte tel quel */ }
  return { prompt: text.slice(0, 2400), labels: [] };
}

/** Lance le tournage ; renvoie l'adresse pour suivre la vidéo. */
export async function startVideo(prompt: string, imageUrl?: string) {
  // À partir d'une photo : Veo 3.1 Fast si disponible, sinon Veo 3.1 Lite (même réglages).
  const endpoints = imageUrl ? [I2V, "fal-ai/veo3.1/lite/image-to-video"] : [T2V];
  let lastError: unknown;
  for (const endpoint of endpoints) {
    try { return await submit(endpoint, prompt, imageUrl); } catch (err) { lastError = err; }
  }
  throw lastError;
}

async function submit(endpoint: string, prompt: string, imageUrl?: string) {
  const res = await fetch(`https://queue.fal.run/${endpoint}`, {
    method: "POST",
    headers: auth(),
    body: JSON.stringify({
      prompt,
      ...(imageUrl ? { image_url: imageUrl } : {}),
      aspect_ratio: "9:16",
      duration: "6s",
      resolution: "1080p",
      generate_audio: false,
      negative_prompt: "text, letters, words, logo, watermark, subtitles, blurry, low quality, distorted, cartoon",
    }),
  });
  const data = (await res.json().catch(() => null)) as { request_id?: string; status_url?: string; response_url?: string } | null;
  if (!res.ok || !data?.request_id) throw new Error(`fal ${res.status}`);
  // On garde l'adresse de suivi complète (elle contient le bon chemin du modèle).
  return data.response_url ?? `https://queue.fal.run/${endpoint}/requests/${data.request_id}`;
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
