import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";

/* Le commerçant confirme, refuse ou supprime une demande (protégé : seulement ses propres sites). */

const Body = z.object({ status: z.enum(["nouvelle", "confirmee", "refusee"]) });

async function auth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  const { data: before } = await supabase.from("reservations").select("status").eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("reservations").update({ status: parsed.data.status, seen: true }).eq("id", id).select("id").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Impossible de modifier cette réservation." }, { status: 500 });
  // Jury n°6 : le client est prévenu tout seul quand le restaurant confirme (ou refuse), s'il a laissé son e-mail.
  let mailed = false;
  if (before?.status !== parsed.data.status && parsed.data.status !== "nouvelle") {
    mailed = await tellCustomer(supabase, id, parsed.data.status === "confirmee").catch(() => false);
  }
  return NextResponse.json({ ok: true, mailed });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { error } = await supabase.from("reservations").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Impossible de supprimer." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

async function tellCustomer(supabase: Awaited<ReturnType<typeof createClient>>, id: string, ok: boolean) {
  const { data: r } = await supabase.from("reservations").select("*, sites(name, slug, content)").eq("id", id).maybeSingle();
  const email = String(r?.email ?? "");
  if (!r || !email.includes("@")) return false;
  const site = (r as { sites?: { name?: string; slug?: string; content?: { brand?: { name?: string }; contact?: { phone?: string; address?: string } } } }).sites;
  const brand = site?.content?.brand?.name || site?.name || "Le restaurant";
  const phone = site?.content?.contact?.phone ?? "";
  const d = new Date(`${r.day}T12:00:00Z`);
  const when = `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} à ${String(r.time).replace(":", "h")}`;
  const people = `${r.people} personne${r.people > 1 ? "s" : ""}`;
  return sendEmail(ok ? {
    to: email,
    subject: `Votre réservation chez ${brand} est confirmée`,
    kicker: brand,
    title: "Votre réservation est confirmée",
    lines: [
      `Bonjour ${String(r.name).split(" ")[0]},`,
      `${brand} confirme votre table pour ${people}, ${when}${r.table_label ? ` (table ${r.table_label})` : ""}.`,
      site?.content?.contact?.address ? `Adresse : ${site.content.contact.address}` : "",
      phone ? `Un empêchement ? Prévenez le restaurant au ${phone}.` : "Un empêchement ? Merci de prévenir le restaurant.",
    ].filter(Boolean),
    footer: "Vous recevez cet e-mail car vous avez réservé sur le site du restaurant.",
  } : {
    to: email,
    subject: `Votre demande de réservation chez ${brand}`,
    kicker: brand,
    title: "Désolé, ce n'est pas possible",
    lines: [
      `Bonjour ${String(r.name).split(" ")[0]},`,
      `${brand} ne peut pas vous accueillir ${when} pour ${people}.`,
      phone ? `Pour trouver un autre moment, appelez le ${phone}.` : "N'hésitez pas à refaire une demande pour un autre moment.",
    ],
    footer: "Vous recevez cet e-mail car vous avez fait une demande sur le site du restaurant.",
  });
}
