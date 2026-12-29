import { NextResponse } from "next/server";
import { z } from "zod";
import { realPhone } from "@/lib/site/phone-check";
import { bookingAllowed, bookTable } from "@/lib/site/booking";
import { gated } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { clearPending, payingSite, startPaid } from "@/lib/site/paid-booking";
import { getPublishedSite } from "@/lib/site/published";
import { capacityProblem, groupMaxOf, openingProblem } from "@/lib/site/booking-check";
import { allow, forgetKey } from "@/lib/rate";
import { dayLoad } from "@/lib/site/load";

/* Demande de réservation envoyée depuis le site public d'un commerçant. */

const Body = z.object({
  slug: z.string().min(1).max(120),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).refine(realPhone),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^[0-2]\d:[0-5]\d$/),
  people: z.coerce.number().int().min(1).max(30),
  message: z.string().trim().max(500).default(""),
  table: z.string().trim().max(20).default(""),
  /** E-mail facultatif : pour le rappel automatique de la veille (option Rappels). */
  email: z.string().trim().max(120).default(""),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifiez votre nom, votre téléphone, la date et l'heure." }, { status: 400 });
  const b = parsed.data;
  const supabase = await createClient();
  if (!(await bookingAllowed(request, b.slug, b.phone))) {
    return NextResponse.json({ error: "Vous avez déjà fait plusieurs demandes aujourd'hui : merci d'appeler directement." }, { status: 429 });
  }
  // Jury n°6 : comme l'assistant, le formulaire respecte les horaires d'ouverture et les places disponibles.
  const site = await getPublishedSite(b.slug);
  // Le restaurant fait payer la réservation : on libère d'abord les places jamais payées (et les essais précédents de ce client).
  const NO_PAY = "Le paiement ne s'ouvre pas pour le moment : rien n'est réservé. Réessayez dans quelques minutes, ou appelez directement.";
  const pay = await payingSite(site).catch((e) => { console.error("Compte de paiement illisible", e); return "panne" as const; });
  if (pay === "panne") return NextResponse.json({ error: NO_PAY }, { status: 503 });
  if (pay && await clearPending(b.slug, b.phone, b).catch(() => false)) return NextResponse.json({ ok: true, payUrl: null, paid: true });
  if (site) {
    if (b.people > groupMaxOf(site.content)) {
      return NextResponse.json({ error: `Pour les groupes de plus de ${groupMaxOf(site.content)} personnes, merci d'appeler directement.` }, { status: 400 });
    }
    const closed = openingProblem(site.content, b.day, b.time);
    if (closed) return NextResponse.json({ error: closed.replace(/ Propose[^.]*\.$/, " Choisissez une autre heure.") }, { status: 400 });
    const full = capacityProblem(site.content, b.day, b.time, b.people, await dayLoad(supabase, b.slug, b.day));
    if (full) return NextResponse.json({ error: full.replace(/ Propose[^.]*\.$/, " Choisissez une autre heure ou un autre jour.") }, { status: 409 });
  }
  if (pay && site) {
    // Pas payé = pas réservé : si la page de paiement ne s'ouvre pas, rien n'est enregistré.
    try {
      return NextResponse.json({ ok: true, payUrl: await startPaid(new URL(request.url).origin, b, site.content.brand.name, pay) });
    } catch (e) {
      return refused(e instanceof Error ? e.message : "", e, NO_PAY);
    }
  }
  // Jury-500 n°208 : la même demande (même téléphone, même jour, même heure) renvoyée dans les 10 minutes
  // (double toucher, réseau lent) n'est enregistrée qu'une fois.
  const twice = `resa-double:${b.slug}:${b.phone.replace(/\D/g, "")}:${b.day}:${b.time}`;
  if (!(await allow(twice, 1, 600))) return NextResponse.json({ ok: true, payUrl: null });
  const { error } = await bookTable(supabase, b);
  if (error) await forgetKey(twice);
  if (!error) {
    if (b.email) await gated(supabase).rpc("reservation_email", { p_slug: b.slug, p_phone: b.phone, p_day: b.day, p_time: b.time, p_email: b.email }).then(() => null, () => null);
    return NextResponse.json({ ok: true, payUrl: null });
  }
  return refused(error.message ?? "", error, "La réservation en ligne n'est pas disponible pour le moment. Merci d'appeler directement.");
}

/** Traduit le refus de la base en phrase claire pour le client. */
function refused(msg: string, error: unknown, fallback: string) {
  if (msg.includes("table_prise")) return NextResponse.json({ error: "Cette table vient d'être réservée à cette heure-là. Choisissez-en une autre." }, { status: 409 });
  if (msg.includes("reservation_trop")) return NextResponse.json({ error: "Beaucoup de demandes aujourd'hui : merci d'appeler directement." }, { status: 429 });
  if (msg.includes("reservation_invalide")) return NextResponse.json({ error: "Vérifiez la date (aujourd'hui ou plus tard), l'heure et votre téléphone." }, { status: 400 });
  console.error("Réservation impossible", error);
  return NextResponse.json({ error: fallback }, { status: 503 });
}
