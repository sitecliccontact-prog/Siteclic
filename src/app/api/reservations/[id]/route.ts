import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { mailCustomer } from "@/lib/resa-mail";
import { refundBooking } from "@/lib/site/paid-booking";

/* Le commerçant confirme, refuse ou supprime une demande (protégé : seulement ses propres sites). */

/* Jury-500 n°176 : on peut aussi changer le jour, l'heure ou le nombre de personnes (le client a rappelé).
   n°295 : petit mot facultatif envoyé au client avec le refus. */
const Body = z.object({
  status: z.enum(["nouvelle", "confirmee", "refusee"]).optional(),
  note: z.string().trim().max(300).optional(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time: z.string().regex(/^[0-2]\d:[0-5]\d$/).optional(),
  people: z.number().int().min(1).max(500).optional(),
});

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
  const b = parsed.data;
  const { data: before } = await supabase.from("reservations").select("status").eq("id", id).maybeSingle();
  const patch: Record<string, unknown> = { seen: true };
  if (b.status) patch.status = b.status;
  if (b.day) patch.day = b.day;
  if (b.time) patch.time = b.time;
  if (b.people) patch.people = b.people;
  const { data, error } = await supabase.from("reservations").update(patch).eq("id", id).select("id").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Impossible de modifier cette réservation." }, { status: 500 });
  // Refusée par le commerce : le client récupère tout seul ce qu'il a payé d'avance.
  let refunded = 0, refundFailed = false;
  if (b.status === "refusee" && before?.status !== "refusee") {
    refunded = await refundBooking(id).catch(() => { refundFailed = true; return 0; });
  }
  // Jury n°6 : le client est prévenu tout seul quand le restaurant confirme (ou refuse), s'il a laissé son e-mail.
  // Une réservation confirmée dont on change le jour, l'heure ou le nombre : le client reçoit la nouvelle confirmation.
  let mailed = false;
  const changedStatus = b.status && before?.status !== b.status && b.status !== "nouvelle";
  const moved = !b.status && (b.day || b.time || b.people) && before?.status === "confirmee";
  if (changedStatus || moved) {
    mailed = await tellCustomer(supabase, id, changedStatus ? b.status === "confirmee" : true, b.note ?? "", b.status === "refusee" && before?.status === "confirmee").catch(() => false);
  }
  return NextResponse.json({ ok: true, mailed, refunded, refundFailed });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { data: r } = await supabase.from("reservations").select("*").eq("id", id).maybeSingle();
  if (r?.pay_mode === "acompte" && r.status === "confirmee" && !r.pay_refunded && r.day >= new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date())) {
    return NextResponse.json({ error: "Ce client a déjà payé : touchez d'abord « Annuler et rembourser »." }, { status: 409 });
  }
  const { error } = await supabase.from("reservations").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Impossible de supprimer." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

async function tellCustomer(supabase: Awaited<ReturnType<typeof createClient>>, id: string, ok: boolean, note: string, cancelled: boolean) {
  const { data: r } = await supabase.from("reservations").select("*, sites(name, slug, content)").eq("id", id).maybeSingle();
  if (!r) return false;
  const site = (r as { sites?: { name?: string; slug?: string; content?: { brand?: { name?: string }; contact?: { phone?: string; address?: string; email?: string } } } }).sites;
  return mailCustomer({ ...r, email: String(r.email ?? ""), slug: site?.slug, siteName: site?.name, content: site?.content }, ok, note, cancelled);
}
