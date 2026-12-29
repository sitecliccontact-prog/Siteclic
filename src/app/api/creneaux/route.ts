import { after, NextResponse } from "next/server";
import { z } from "zod";
import { realPhone } from "@/lib/site/phone-check";
import { notifyOwner, whenLabel } from "@/lib/push";
import { getPublishedSite } from "@/lib/site/published";
import { liveSessions } from "@/lib/site/sessions";
import { createClient } from "@/lib/supabase/server";

/* Agenda en ligne : places déjà prises un jour donné (GET) et réservation de places sur un créneau (POST, revérifiée dans la base). */

const Slug = z.string().regex(/^[a-z0-9-]{1,60}$/);
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const slug = Slug.safeParse(q.get("slug"));
  const day = Day.safeParse(q.get("day"));
  if (!slug.success || !day.success) return NextResponse.json({ taken: [] });
  const supabase = await createClient();
  const { data } = await supabase.rpc("session_taken", { p_slug: slug.data, p_day: day.data });
  return NextResponse.json({ taken: Array.isArray(data) ? data : [] }, { headers: { "Cache-Control": "no-store" } });
}

const Body = z.object({
  slug: Slug,
  day: Day,
  time: z.string().regex(/^[0-2]\d:[0-5]\d$/),
  activity: z.number().int().min(0).max(7),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).refine(realPhone),
  people: z.coerce.number().int().min(1).max(50),
  message: z.string().trim().max(300).default(""),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifiez votre nom, votre téléphone et le nombre de places." }, { status: 400 });
  const b = parsed.data;
  const site = await getPublishedSite(b.slug);
  const s = site ? liveSessions(site.content) : null;
  const act = s?.activities[b.activity];
  if (!site?.available || !act) return NextResponse.json({ error: "La réservation en ligne n'est pas disponible." }, { status: 404 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("book_session", {
    p_slug: b.slug, p_day: b.day, p_time: b.time, p_activity: b.activity,
    p_name: b.name, p_phone: b.phone, p_people: b.people, p_message: b.message,
  });
  if (!error) {
    after(() => notifyOwner(b.slug, { title: `Réservation · ${act.name}`, body: `${b.name}, ${b.people} place(s), ${whenLabel(b.day, b.time)}`, url: "/tableau-de-bord/reservations", tag: "agenda" }));
    return NextResponse.json({ ok: true, left: typeof data === "number" ? data : -1 });
  }
  const m = error.message ?? "";
  const left = /complet:(\d+)/.exec(m);
  if (left) return NextResponse.json({ error: Number(left[1]) > 0 ? `Il ne reste que ${left[1]} place(s) sur ce créneau.` : "Ce créneau est complet, choisissez-en un autre." }, { status: 409 });
  if (m.includes("jour_ferme") || m.includes("creneau_ferme")) return NextResponse.json({ error: "Ce créneau n'est plus disponible. Choisissez-en un autre." }, { status: 409 });
  if (m.includes("reservation_trop")) return NextResponse.json({ error: "Beaucoup de demandes aujourd'hui : merci d'appeler directement." }, { status: 429 });
  if (m.includes("agenda_invalide")) return NextResponse.json({ error: "Vérifiez votre nom, votre téléphone et le nombre de places." }, { status: 400 });
  console.error("Agenda en ligne", error);
  return NextResponse.json({ error: "La réservation n'est pas disponible pour le moment. Merci d'appeler." }, { status: 503 });
}
