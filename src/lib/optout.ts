import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { APP_URL } from "@/lib/email";
import { serverKey } from "@/lib/push";

/* Jury-500 n°290 : lien « Me désinscrire » signé (impossible de désinscrire quelqu'un d'autre en changeant l'adresse). */

const sign = (email: string, slug: string) =>
  createHmac("sha256", serverKey() || "siteclic").update(`optout|${email.toLowerCase()}|${slug}`).digest("base64url").slice(0, 32);

export function optoutUrl(email: string, slug: string) {
  const q = new URLSearchParams({ e: email.toLowerCase(), s: slug, t: sign(email, slug) });
  return `${APP_URL}/desinscription?${q}`;
}

export function optoutValid(email: string, slug: string, t: string) {
  if (!serverKey() || !email || !slug || !t) return false;
  const a = Buffer.from(sign(email, slug)), b = Buffer.from(t);
  return a.length === b.length && timingSafeEqual(a, b);
}
