import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient as createAnon } from "@supabase/supabase-js";
import { APP_URL } from "@/lib/email";
import { serverKey } from "@/lib/push";
import { supabaseAnonKey, supabaseReady, supabaseUrl } from "@/lib/supabase/config";

/* Liens signés envoyés par e-mail (impossible de les fabriquer pour une autre réservation) :
   - Jury-500 n°123 : le client annule lui-même sa réservation ou son rendez-vous ;
   - Jury-500 n°308 : le commerçant confirme ou refuse en 1 toucher depuis l'e-mail « Nouvelle réservation ».
   Fonction reservation_act (texte SQL 33), appelable seulement par le serveur de SiteClic. */

export type ResaAction = "annulee" | "confirmee" | "refusee";

const sign = (id: string, action: ResaAction | "voir") =>
  createHmac("sha256", serverKey() || "siteclic").update(`resa|${id}|${action === "voir" ? "annulee" : action}`).digest("base64url").slice(0, 32);

export function resaLink(id: string, action: ResaAction) {
  return `${APP_URL}/reservation/${encodeURIComponent(id)}?a=${action}&t=${sign(id, action)}`;
}

export function resaLinkValid(id: string, action: ResaAction, t: string) {
  if (!serverKey() || !id || !t) return false;
  const a = Buffer.from(sign(id, action)), b = Buffer.from(t);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type ResaRow = {
  id: string; status: string; prev?: string; already?: boolean; name: string; email: string; phone: string; day: string; time: string;
  people: number; kind: string | null; service: string | null; table_label: string | null; slug: string; site: string;
  content?: { brand?: { name?: string }; contact?: { phone?: string; address?: string; email?: string } } | null;
};

/** Lit (action « voir ») ou change une réservation. null = introuvable ou base pas prête (texte SQL 33). */
export async function resaAct(id: string, action: ResaAction | "voir"): Promise<ResaRow | null> {
  if (!supabaseReady || !serverKey() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = createAnon(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("reservation_act", { p_key: serverKey(), p_id: id, p_action: action });
  if (error) { console.error("reservation_act", error.message); return null; }
  return (data as ResaRow | null) ?? null;
}

/** Identifiant de la demande qui vient d'être enregistrée (null si introuvable ou texte SQL 33 pas lancé). */
export async function resaFind(slug: string, phone: string, day: string, time: string): Promise<string | null> {
  if (!supabaseReady || !serverKey()) return null;
  const db = createAnon(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("reservation_find", { p_key: serverKey(), p_slug: slug, p_phone: phone, p_day: day, p_time: time });
  return error || typeof data !== "string" ? null : data;
}

/** Boutons « Confirmer » / « Refuser » pour l'e-mail « Nouvelle réservation » du commerçant. */
export async function ownerActions(slug: string, phone: string, day: string, time: string) {
  const id = await resaFind(slug, phone, day, time).catch(() => null);
  return id ? [{ label: "✓ Confirmer", url: resaLink(id, "confirmee") }, { label: "Refuser", url: resaLink(id, "refusee") }] : undefined;
}
