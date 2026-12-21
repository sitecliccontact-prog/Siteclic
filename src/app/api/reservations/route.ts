import { NextResponse } from "next/server";
import { z } from "zod";
import { gated } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/* Jury-500 n°175 : « + Ajouter une réservation » (prise au téléphone, au comptoir…).
   Elle est tout de suite confirmée et compte dans les places max par service, comme les autres. */
const Body = z.object({
  site: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).default(""),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^[0-2]\d:[0-5]\d$/),
  people: z.number().int().min(1).max(60),
  message: z.string().trim().max(300).default(""),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifiez le nom, le jour, l'heure et le nombre de personnes." }, { status: 400 });
  const b = parsed.data;
  const { data: site } = await supabase.from("sites").select("id, slug, name").eq("id", b.site).maybeSingle();
  if (!site) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const message = `${b.message ? `${b.message} · ` : ""}ajoutée à la main`;
  const row = { site_id: site.id, name: b.name, phone: b.phone || "—", day: b.day, time: b.time, people: b.people, message, status: "confirmee", seen: true };
  const ins = await supabase.from("reservations").insert(row).select("*").maybeSingle();
  if (!ins.error && ins.data) return NextResponse.json({ ok: true, resa: { ...ins.data, site: site.name } });
  // SQL 32 pas encore passé : on passe par la fonction des réservations du site, puis on confirme.
  const rpc = await gated(supabase).rpc("request_reservation", {
    p_slug: site.slug, p_name: b.name, p_phone: b.phone.length >= 6 ? b.phone : "0000000000", p_day: b.day, p_time: b.time, p_people: Math.min(30, b.people), p_message: message,
  });
  if (rpc.error) {
    const m = rpc.error.message ?? "";
    return NextResponse.json({ error: m.includes("indisponible") ? "Le site doit être en ligne avec la réservation activée." : m.includes("invalide") ? "Vérifiez le jour (aujourd'hui ou plus tard) et l'heure." : "L'ajout n'a pas marché. Réessayez." }, { status: 400 });
  }
  const { data: last } = await supabase.from("reservations").select("*").eq("site_id", site.id).eq("name", b.name).eq("day", b.day).eq("time", b.time)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (last) await supabase.from("reservations").update({ status: "confirmee", seen: true }).eq("id", last.id);
  return NextResponse.json({ ok: true, resa: last ? { ...last, status: "confirmee", site: site.name } : null });
}
