"use client";

import { createClient } from "@/lib/supabase/client";

import { LIGHT_WIDTH } from "@/lib/site/photo-sizes";

/** Grand côté de la photo haute définition : nette même en plein écran sur un grand écran (4K, Retina). */
const MAX_SIDE = 3200;
const HD_QUALITY = 0.93;
const LIGHT_QUALITY = 0.88;

type Encoded = { blob: Blob; width: number };

/** Lit la photo (bien tournée) une seule fois. */
async function readBitmap(file: File): Promise<ImageBitmap> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) throw new Error("Ce fichier n'est pas une photo lisible. Essayez une photo JPEG ou PNG.");
  return bitmap;
}

/**
 * Réduit l'image par étapes (moitié par moitié) puis à la taille finale :
 * une réduction en une seule fois rend les photos pixelisées et « baveuses ».
 */
function resizeTo(bitmap: ImageBitmap, targetW: number, targetH: number): HTMLCanvasElement {
  let src: CanvasImageSource = bitmap;
  let w = bitmap.width;
  let h = bitmap.height;
  while (w / 2 >= targetW && h / 2 >= targetH) {
    const step = document.createElement("canvas");
    step.width = Math.round(w / 2);
    step.height = Math.round(h / 2);
    const ctx = step.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, step.width, step.height);
    src = step;
    w = step.width;
    h = step.height;
  }
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, targetW, targetH);
  return canvas;
}

async function encode(bitmap: ImageBitmap, w: number, quality: number): Promise<Encoded> {
  const h = Math.max(1, Math.round((bitmap.height * w) / bitmap.width));
  const canvas = resizeTo(bitmap, w, h);
  const webp = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
  // Certains navigateurs (Safari ancien) ne savent pas faire du WebP : ils rendent du PNG. On prend alors du JPEG.
  const blob = webp?.type === "image/webp" ? webp : await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
  if (!blob) throw new Error("Impossible de préparer cette photo.");
  return { blob, width: w };
}

/** Envoie une photo du client et renvoie son adresse publique. */
export async function uploadPhoto(file: File, siteId: string): Promise<string> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Veuillez vous reconnecter.");
  const bitmap = await readBitmap(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const hdWidth = Math.max(1, Math.round(bitmap.width * scale));
    let hd = await encode(bitmap, hdWidth, HD_QUALITY);
    // Le dossier photos accepte 8 Mo au plus : une photo très détaillée est un peu plus compressée.
    if (hd.blob.size > 7_500_000) hd = await encode(bitmap, hdWidth, 0.85);
    const ext = hd.blob.type === "image/webp" ? "webp" : "jpg";
    const base = `${user.id}/${siteId}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const upload = (path: string, blob: Blob) =>
      supabase.storage.from("photos").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });

    // Version légère pour les téléphones (seulement si la photo est plus grande que ça).
    let marked = false;
    if (hd.width > LIGHT_WIDTH) {
      const light = await encode(bitmap, LIGHT_WIDTH, LIGHT_QUALITY);
      if (light.blob.type === hd.blob.type) {
        const { error } = await upload(`${base}.w${LIGHT_WIDTH}.${ext}`, light.blob);
        marked = !error;
      }
    }
    const path = marked ? `${base}.w${hd.width}.${ext}` : `${base}.${ext}`;
    const { error } = await upload(path, hd.blob);
    if (error) {
      console.error("Envoi photo", error);
      throw new Error(/bucket|not found/i.test(error.message)
        ? "L'envoi de photos n'est pas encore activé. (code PHOTO-dossier)"
        : /size|large|exceed/i.test(error.message)
          ? "Cette photo est trop lourde. Essayez une autre photo. (code PHOTO-taille)"
          : `L'envoi de la photo a échoué. Réessayez. (code PHOTO : ${error.message.slice(0, 80)})`);
    }
    return supabase.storage.from("photos").getPublicUrl(path).data.publicUrl;
  } finally {
    bitmap.close();
  }
}

export const MAX_PHOTOS = 12;
