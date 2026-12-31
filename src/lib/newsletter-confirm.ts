import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { APP_URL } from "@/lib/email";
import { serverKey } from "@/lib/push";

/* « Confirmez votre inscription » : rien n'est enregistré tant que la personne n'a pas touché le bouton reçu par e-mail.
   Lien signé et valable 7 jours (impossible d'inscrire quelqu'un d'autre en changeant l'adresse). */

const DAYS = 7;

const sign = (email: string, slug: string, exp: string) =>
  createHmac("sha256", serverKey()).update(`newsletter|${email.toLowerCase()}|${slug}|${exp}`).digest("base64url").slice(0, 32);

export function newsletterConfirmUrl(email: string, slug: string) {
  const x = String(Math.floor(Date.now() / 1000) + DAYS * 86_400);
  return `${APP_URL}/confirmer-inscription?${new URLSearchParams({ e: email.toLowerCase(), s: slug, x, t: sign(email, slug, x) })}`;
}

export function newsletterConfirmValid(email: string, slug: string, exp: string, t: string) {
  if (!serverKey() || !email || !slug || !t || !/^\d{10}$/.test(exp) || Number(exp) * 1000 < Date.now()) return false;
  const a = Buffer.from(sign(email, slug, exp)), b = Buffer.from(t);
  return a.length === b.length && timingSafeEqual(a, b);
}
