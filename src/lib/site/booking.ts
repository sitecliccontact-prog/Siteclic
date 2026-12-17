import "server-only";
import { after } from "next/server";
import type { createClient } from "@/lib/supabase/server";
import { notifyOwner, whenLabel } from "@/lib/push";
import { allowAll, DAY, visitorKey } from "@/lib/rate";
import { gated } from "@/lib/supabase/admin";

type Supa = Awaited<ReturnType<typeof createClient>>;
export type BookingInput = { slug: string; name: string; phone: string; day: string; time: string; people: number; message: string; table?: string };

/** Enregistre une réservation (avec la table choisie). Si le texte SQL 09 n'est pas encore passé, utilise l'ancienne fonction. */
export async function bookTable(supabase: Supa, b: BookingInput) {
  const base = { p_slug: b.slug, p_name: b.name, p_phone: b.phone, p_day: b.day, p_time: b.time, p_people: b.people, p_message: b.message };
  // Fonctions protégées : seul le serveur de SiteClic peut enregistrer une réservation (après les limites anti-abus).
  const db = gated(supabase);
  const res = await db.rpc("book_table", { ...base, p_table: b.table ?? "" });
  const out = res.error && (res.error.code === "PGRST202" || res.error.code === "42883") ? await db.rpc("request_reservation", base) : res;
  if (!out.error) {
    after(() => notifyOwner(b.slug, {
      title: "Nouvelle réservation",
      body: `${b.name}, ${b.people} pers., ${whenLabel(b.day, b.time)}${b.table ? ` · table ${b.table}` : ""}`,
      url: "/tableau-de-bord/reservations", tag: "reservation",
    }));
  }
  return out;
}

/** Anti-abus (jury n°5) : 3 réservations par jour et par site pour un même visiteur ou un même numéro,
    10 par jour pour un même visiteur sur tous les sites. Empêche de bloquer un restaurant avec de fausses réservations. */
export async function bookingAllowed(request: Request, slug: string, phone: string) {
  const who = visitorKey(request);
  const tel = phone.replace(/\D/g, "").slice(-9);
  return allowAll([
    [`resa:${slug}:${who}`, 3, DAY],
    [`resa-tel:${slug}:${tel}`, 3, DAY],
    [`resa-tout:${who}`, 10, DAY],
  ]);
}
