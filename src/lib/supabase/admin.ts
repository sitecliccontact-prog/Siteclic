import "server-only";
import { createClient as createSupabase, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./config";

/* Accès « serveur seulement » à la base (clé secrète Supabase, dans Vercel : SUPABASE_SECRET_KEY).
   Sert aux compteurs anti-abus (conversations de l'assistant, réservations, voix) : depuis le 17/12,
   ces compteurs ne peuvent plus être appelés directement par n'importe qui depuis Internet,
   seulement par le serveur de SiteClic, qui vérifie d'abord les limites par visiteur.
   Sans la clé, on garde l'ancien accès public (rien ne casse avant que la clé soit posée). */

let cached: SupabaseClient | null | undefined;

export function adminClient(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  cached = key ? createSupabase(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return cached;
}

/** Client pour les fonctions protégées : la clé serveur si elle est posée, sinon le client normal. */
export function gated<T>(fallback: T): T {
  return (adminClient() as unknown as T) ?? fallback;
}

export function serverKeyReady() {
  return adminClient() !== null;
}
