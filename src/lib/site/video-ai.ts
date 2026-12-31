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
/** `reverse` : l'image d'ARRIVÉE (produit complet) est faite d'abord, puis l'image de départ en retirant les couches :
    une seule base, exactement au même endroit (sinon l'IA ajoutait un 2e pain en dessous). */
export type VideoPlan = { prompt: string; labels: string[]; start?: string; end?: string; secs?: 6 | 8; reverse?: boolean };

/** Deux essais : si la réponse de l'IA est coupée ou mal formée, on redemande (sinon la vidéo partirait sans plan). */
export async function videoPrompt(wish: string, business: string, fromPhoto: boolean): Promise<VideoPlan> {
  const first = await planOnce(wish, business, fromPhoto);
  if (first.ok) return first.plan;
  const again = await planOnce(wish, business, fromPhoto);
  return again.plan;
}

async function planOnce(wish: string, business: string, fromPhoto: boolean): Promise<{ ok: boolean; plan: VideoPlan }> {
  const client = new Anthropic();
  const long = wish.length > 220;
  const res = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 3000,
    output_config: { effort: "low" },
    system: `You write prompts for Google Veo, for the opening shot of a small business website (vertical phone video, 6 seconds, no sound).
Goal: a breathtaking, premium commercial shot, like a high-end TV ad. One single continuous shot, slow motion, locked or very slow camera, dramatic studio lighting, rich textures, shallow depth of field, ultra realistic, 4k detail.
Rules: describe ONLY what is seen. No text, no letters, no logos, no watermarks, no people's faces. Keep the main subject centered (the top and bottom of the frame will have text over them). Smooth, continuous motion from start to end (the video is scrubbed by scrolling).
${fromPhoto ? "The video starts from the business's own photo: keep its subject and colors, and bring it to life with motion." : ""}
${long ? "The owner wrote a detailed description: keep EVERY element, detail, color and the exact order of events they asked for. Describe the timeline second by second (0-1s, 1-2s… up to 6s)." : ""}
If the owner wants a TRANSFORMATION between two different states (something that comes apart into its parts / exploded view, opens, assembles or stacks up, transforms, is revealed), also write two still-image prompts in English, so the video can go exactly from the first to the last image:
- "start": a photorealistic premium product photo of the FIRST frame (vertical 9:16, subject centered, dark studio background, same style as the video), 40 to 90 words.
- "end": an edit instruction that turns that first image into the LAST frame, keeping the same subject, background, lighting and camera (e.g. "Separate the burger into its layers floating one above the other in this order from top to bottom: ... with small gaps, like a premium exploded view"), 30 to 90 words.
For STACKING / ASSEMBLING (a burger, sandwich, cake, bowl… built layer by layer), ALSO fill "stack" (otherwise leave it empty):
- "product": the product in English (e.g. "gourmet burger").
- "layers": every layer from the BOTTOM to the TOP, in the exact order the owner asked (if the owner names a product from the menu, use its ingredients; for a burger the normal order is bottom bun, meat, cheese, sauce, salad and tomato, top bun). 3 to 7 layers. Merge things that land together into one layer (e.g. "Salade et tomate").
  A burger bun is ALWAYS a round hamburger bun sliced in two halves. If the French text says 'pain brioché' or 'brioche', it means a soft, glossy golden hamburger bun: write 'glossy golden burger bun', never the word 'brioche' (the image model then draws a brioche loaf or pastry instead of a burger bun).
  Each layer: {"fr": "<short French label, 1-3 words, capitalized>", "en": "<precise visual description in English, e.g. 'the bottom half of a classic round sesame burger bun, sliced, flat cut side facing up'>", "fx": "<optional small effect in English, max 14 words, e.g. 'seared with a brief burst of flame and smoke'>"}.
  The FIRST layer is the base alone: for a burger it is ALWAYS the flat bottom half of the bun, cut side up (never a whole bun). The cheese always lands ON the meat. A kitchen torch only touches the cheese, briefly. Effects stay small and close to their layer.
  Up to 8 layers. Keep separate the things the owner wants to see land one after the other (e.g. "Salade", then "Tomate", or each tomato slice).
  "surface": what the product stands on, in English. Default "a dark wooden board". If the owner mentions a grill, barbecue or flames under the product, use "a black cast-iron grill grate with bright live flames rising from below it".
  When "stack" is filled, the video, start and end are written by our program from your layers: keep "prompt" short (under 40 words) and leave "start" and "end" empty.
When several elements appear, make them appear ONE AT A TIME, in order, at regular intervals across the 6 seconds (each scroll step on the website shows the next one).
Otherwise leave "start" and "end" empty.
Also list the main elements the viewer sees appear, in order of appearance, as short French labels (1 to 3 words, capitalized, e.g. "Avocat", "Steak haché", "Pain du bas"). 0 to 6 labels; none if there are no distinct elements.
Answer ONLY with JSON, "stack" first: {"stack": {"product": "", "surface": "", "layers": []}, "prompt": "<the prompt in English, ${long ? "120 to 260" : "60 to 110"} words>", "labels": ["..."], "start": "", "end": ""}`,
    messages: [{ role: "user", content: `Business: ${business}\nWhat the owner wants (in French): ${wish}` }],
  });
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  try {
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { prompt?: unknown; labels?: unknown; start?: unknown; end?: unknown; stack?: unknown };
    const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 1200) : "");
    // Montage couche par couche : les images et la consigne sont écrites par le programme, toujours de la même façon,
    // pour que l'ordre, les images de départ/arrivée et les mots affichés soient parfaitement cohérents.
    const st = json.stack as { product?: unknown; surface?: unknown; layers?: unknown } | undefined;
    const layers = Array.isArray(st?.layers)
      ? (st.layers as { fr?: unknown; en?: unknown; fx?: unknown }[]).map((l) => ({ fr: str(l?.fr).slice(0, 40), en: noBrioche(str(l?.en)).slice(0, 200), fx: str(l?.fx).slice(0, 120) })).filter((l) => l.fr && l.en).slice(0, 8)
      : [];
    if (layers.length >= 3) return { ok: true, plan: stackPlan(str(st?.product).slice(0, 60) || "product", layers, str(st?.surface).slice(0, 160) || "a dark wooden board") };
    const prompt = typeof json.prompt === "string" ? json.prompt.trim() : "";
    const labels = Array.isArray(json.labels) ? json.labels.filter((l): l is string => typeof l === "string" && !!l.trim()).map((l) => l.trim().slice(0, 40)).slice(0, 6) : [];
    if (prompt) return { ok: true, plan: { prompt: prompt.slice(0, 2400), labels, start: str(json.start), end: str(json.end) } };
  } catch { /* réponse sans JSON : on garde le texte tel quel */ }
  return { ok: false, plan: { prompt: text.replace(/[{}"]/g, " ").slice(0, 2400), labels: [] } };
}

type Layer = { fr: string; en: string; fx: string };

/** Le produit se monte de bas en haut : une couche à la fois, chacune prend environ une seconde pour descendre et se poser.
    Vidéo de 8 secondes (au lieu de 6) : avec 6 à 8 couches, chaque étape a le temps d'être vue. */
/** « Brioche » makes the image model draw a brioche loaf: always a plain burger bun. */
const noBrioche = (t: string) => t.replace(/\b(toasted\s+)?brioche(\s+burger)?\s+buns?\b/gi, "$1glossy golden burger bun").replace(/\bbrioche\b/gi, "glossy golden burger bun");

/** Deux couches de suite du même nom (« Tomate », « Tomate ») = une seule étape : un seul mot, et l'IA vidéo les fait tomber ensemble de toute façon. */
function mergeSame(layers: Layer[]): Layer[] {
  const out: Layer[] = [];
  for (const l of layers) {
    const prev = out[out.length - 1];
    if (prev && prev.fr.trim().toLowerCase() === l.fr.trim().toLowerCase()) out[out.length - 1] = { ...prev, en: `${prev.en}, together with ${l.en}`.slice(0, 260), fx: prev.fx || l.fx };
    else out.push(l);
  }
  return out;
}

function stackPlan(product: string, all: Layer[], surface: string): VideoPlan {
  product = noBrioche(product);
  const layers = mergeSame(all);
  const n = layers.length;
  const T = 8;
  const base = layers[0];
  const grill = /grill|flame/i.test(surface);
  const sec = (x: number) => Math.round(x * 10) / 10;
  // Couche k : arrive à k×T/n, comme les mots affichés sur le site (un mot par part égale de la vidéo).
  // La dernière couche se pose une demi-seconde avant la fin : la vidéo finit sur le produit complet, immobile.
  const land = sec(T - 0.5);
  const at = (k: number) => sec((k * land) / n);
  const order = layers.map((l, k) => `${k + 1}. ${l.en}`).join("; ");
  const fire = grill ? ` Bright live grill flames flicker below the grate the whole time, under the ${product}, never on top of it.` : "";
  // Image d'arrivée d'abord (produit complet), puis départ = la même image où l'on retire tout sauf la base.
  const end = `Ultra realistic premium food advertising photo, vertical 9:16. Dark studio, deep black background, warm soft side light, shallow depth of field. A complete, fully assembled ${product} standing directly on ${surface}, seen from the side at eye level, centered horizontally, sitting slightly above the middle of the frame, about 60% of the frame width, with generous dark empty space above it and the whole product fully inside the frame (nothing cut off). Every layer is clearly visible and neatly stacked, from BOTTOM to TOP in exactly this order: ${order}. COMPACT and REAL: each layer rests directly on the one below it, touching it, with NO gap and nothing floating; the top bun or top layer sits firmly on the toppings. There is ONLY ONE bottom bun or base, directly on the surface; nothing under it, nothing else around.${grill ? " Live flames glow under the grate." : ""} No hands, no people, no text, no logo.`;
  const start = `Remove every layer above ${base.en}: keep ONLY ${base.en}, exactly at the same place, same size, same angle, resting directly on the same surface, fully inside the frame. Keep exactly the same surface, background, lighting, camera and framing${grill ? ", and the same flames under the grate" : ""}. Large empty dark space above it. Nothing else.`;
  // Court : la consigne entière doit tenir (8 couches) ; la règle commune est dite une seule fois plus haut.
  const timeline = layers.map((l, k) => k === 0
    ? `${at(0)}-${at(1)}s: only ${l.en}${l.fx ? `, ${l.fx}` : ""}.`
    : k === n - 1
      ? `${at(k)}-${land}s: ${l.en} falls and lands firmly on top, closing the ${product}${l.fx ? `, ${l.fx}` : ""}. ${land}-${T}s: the finished ${product} holds still, every layer touching, nothing floating.`
      : `${at(k)}-${at(k + 1)}s: ${l.en} falls and lands${l.fx ? `, ${l.fx}` : ""}.`).join(" ");
  const prompt = `One single continuous ${T}-second shot, locked-off camera, smooth slow motion, premium food commercial. Dark studio, deep black background, warm side light, ultra realistic, rich textures. A ${product} is assembled from the bottom up on ${surface}, ONE layer at a time, at a steady regular pace, in this exact order. There is only ONE base, which never moves. Each layer enters from the top of the frame, slowly falls and lands ON TOP of the previous one, clearly seen, never appearing instantly; everything below stays exactly the same; the next layer starts falling only once the previous one has landed, never two layers in the air at once, never changing the order: ${timeline}${fire} The product stays centered, the same size and fully inside the frame; the camera never moves or zooms. Effects stay small and close to their layer; the bread never burns. No hands, no people, no text, no letters, no logo.`;
  return { prompt: prompt.slice(0, 2400), labels: layers.map((l) => l.fr), start, end, secs: T, reverse: true };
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
export async function startVideo(prompt: string, imageUrl?: string, plan?: Pick<VideoPlan, "start" | "end" | "reverse">, quality: VideoQuality = "max", frames?: { first: string; last: string }, secs: 6 | 8 = 6): Promise<VideoShot> {
  const m = MODELS[quality];
  const submit = (endpoint: string, p: string, resolution: string, img?: string, f?: { first_frame_url: string; last_frame_url: string }) => send(endpoint, p, resolution, img, f, secs);
  if (frames) return { job: await submit(m.flf, prompt, m.resolution, undefined, { first_frame_url: frames.first, last_frame_url: frames.last }), ...frames };
  if (plan?.end && (imageUrl || plan.start)) {
    try {
      let first: string, last: string;
      if (plan.reverse && !imageUrl && plan.start) {
        // Produit complet d'abord, puis on retire les couches : une seule base, au même endroit.
        last = await image(plan.end);
        first = await image(plan.start, last);
      } else {
        first = imageUrl ?? (await image(plan.start!));
        last = await image(plan.end, first);
      }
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

async function send(endpoint: string, prompt: string, resolution: string, imageUrl?: string, frames?: { first_frame_url: string; last_frame_url: string }, secs: 6 | 8 = 6) {
  const res = await fetch(`https://queue.fal.run/${endpoint}`, {
    method: "POST",
    headers: auth(),
    body: JSON.stringify({
      prompt,
      ...(imageUrl ? { image_url: imageUrl } : {}),
      ...(frames ?? {}),
      aspect_ratio: "9:16",
      duration: `${secs}s`,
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
  const r = (await out.json().catch(() => null)) as { video?: { url?: string }; images?: { url?: string }[] } | null;
  const url = r?.video?.url ?? r?.images?.[0]?.url;
  return url ? { state: "done", url } : { state: "error" };
}

/** Met un travail (image ou vidéo) dans la file de fal.ai et renvoie l'adresse pour le suivre. */
export async function queueJob(endpoint: string, input: Record<string, unknown>): Promise<string> {
  const res = await fetch(`https://queue.fal.run/${endpoint}`, { method: "POST", headers: auth(), body: JSON.stringify(input), signal: AbortSignal.timeout(20_000) });
  const data = (await res.json().catch(() => null)) as { request_id?: string; response_url?: string } | null;
  if (!res.ok || !data?.request_id) throw new Error(`fal ${res.status}`);
  return data.response_url ?? `https://queue.fal.run/${endpoint}/requests/${data.request_id}`;
}
