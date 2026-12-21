import "server-only";
import { after } from "next/server";
import type { createClient } from "@/lib/supabase/server";
import { notifyOwner, whenLabel } from "@/lib/push";
import { allowAll, DAY, visitorKey } from "@/lib/rate";
import { ownerActions } from "@/lib/resa-links";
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
    after(async () => notifyOwner(b.slug, {
      title: "Nouvelle réservation",
      body: `${b.name}, ${b.people} pers., ${whenLabel(b.day, b.time)}${b.table ? ` · table ${b.table}` : ""}`,
      url: "/tableau-de-bord/reservations", tag: "reservation",
      links: await ownerActions(b.slug, b.phone, b.day, b.time),
    }));
  }
  return out;
}

/** Jury n°384-385 : quand l'IA promet « l'équipe va vous rappeler », c'est vrai.
    Le commerçant reçoit une notification + un e-mail « À rappeler » avec le numéro et la demande,
    et, si on a de quoi, une demande marquée « À RAPPELER » est gardée dans le tableau des réservations. */
export async function askCallback(supabase: Supa, slug: string, c: { phone: string; why: string; name?: string; day?: string; time?: string; people?: number }) {
  const phone = c.phone.trim() || "numéro masqué";
  const wish = c.day ? `voulait réserver ${whenLabel(c.day, c.time)}${c.people ? ` pour ${c.people}` : ""}` : "";
  let saved = false;
  if (c.day && c.time && c.phone.trim()) {
    const { error } = await gated(supabase).rpc("request_reservation", {
      p_slug: slug, p_name: (c.name || "Client à rappeler").slice(0, 80), p_phone: c.phone.trim(), p_day: c.day, p_time: c.time,
      p_people: Math.max(1, c.people ?? 1), p_message: `⚠ À RAPPELER · ${c.why}`.slice(0, 300),
    });
    saved = !error;
    if (error) console.error("Demande à rappeler non gardée", error);
  }
  after(() => notifyOwner(slug, {
    title: "À rappeler",
    body: [`${c.name ? `${c.name}, ` : ""}${phone}`, wish, c.why].filter(Boolean).join(" · ")
      + (saved ? " (gardé dans vos réservations, à confirmer)" : ""),
    url: "/tableau-de-bord/reservations", tag: "rappel",
  }));
  return saved;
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
