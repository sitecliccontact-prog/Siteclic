import "server-only";
import { createHash } from "node:crypto";
import { adminClient } from "@/lib/supabase/admin";

/* Limites anti-abus par visiteur (17/12, rapport du jury n°5).
   Empêche une personne malveillante de vider l'assistant payé d'un restaurant, de bloquer ses réservations
   avec de fausses demandes, ou d'épuiser le crédit de la voix en appelant en boucle.
   Compteur dans la base (fonction rate_hit, SQL 30, appelable seulement par le serveur) ;
   en secours, compteur en mémoire du serveur. */

/** Adresse du visiteur (son réseau), jamais enregistrée en clair : seulement une empreinte. */
export function visitorKey(request: Request, withAgent = false) {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "inconnu";
  const raw = withAgent ? `${ip}|${request.headers.get("user-agent") ?? ""}` : ip;
  return createHash("sha256").update(`siteclic|${raw}`).digest("hex").slice(0, 32);
}

const memory = new Map<string, number[]>();

function memoryHit(key: string, max: number, seconds: number) {
  const now = Date.now();
  const list = (memory.get(key) ?? []).filter((t) => t > now - seconds * 1000);
  if (list.length >= max) { memory.set(key, list); return false; }
  list.push(now);
  memory.set(key, list);
  if (memory.size > 5000) for (const [k, v] of memory) if (!v.some((t) => t > now - 86_400_000)) memory.delete(k);
  return true;
}

/** true = c'est permis (et compté) ; false = limite atteinte. Ne bloque jamais à cause d'une panne. */
export async function allow(key: string, max: number, seconds: number): Promise<boolean> {
  const db = adminClient();
  if (db) {
    const { data, error } = await db.rpc("rate_hit", { p_key: key.slice(0, 120), p_max: max, p_seconds: seconds });
    if (!error) return data !== false;
    if (!/rate_hit|PGRST202|42883/.test(`${error.code} ${error.message}`)) console.error("Compteur anti-abus indisponible", error);
  }
  return memoryHit(key, max, seconds);
}

/** Plusieurs limites à la fois (toutes doivent passer). */
export async function allowAll(rules: [key: string, max: number, seconds: number][]) {
  const results = await Promise.all(rules.map(([k, m, s]) => allow(k, m, s)));
  return results.every(Boolean);
}

export const HOUR = 3600;
export const DAY = 86_400;

/** Annule un passage compté par allow() (ex. la réservation n'a finalement pas été enregistrée). */
export async function forgetKey(key: string): Promise<void> {
  memory.delete(key);
  const db = adminClient();
  if (db) await db.rpc("rate_forget", { p_key: key.slice(0, 120) }).then(() => null, () => null);
}
