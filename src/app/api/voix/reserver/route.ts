import { NextResponse } from "next/server";
import { z } from "zod";
import { bookingAllowed, askCallback, bookTable } from "@/lib/site/booking";
import { capacityProblem, openingProblem } from "@/lib/site/booking-check";
import { dayLoad } from "@/lib/site/load";
import { checkPhone } from "@/lib/site/phone";
import { getPublishedSite } from "@/lib/site/published";
import { parseStoredContent } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";
import { checkVoice } from "@/lib/voice-server";

/* Réservation prise pendant un appel en direct : l'IA vocale demande, le téléphone transmet ici.
   Seuls les appels ouverts par /api/voix/direct ont le jeton qui l'autorise. */

const Body = z.object({
  slug: z.string().max(120).optional(),
  siteId: z.string().uuid().optional(),
  conv: z.string().min(8).max(64),
  book: z.string().max(64),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(4).max(30),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{1,2}:\d{2}$/),
  people: z.coerce.number().int().min(1).max(60),
  message: z.string().max(300).optional(),
  table: z.string().max(20).optional(),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, probleme: "Il manque une information ou elle n'est pas au bon format (date AAAA-MM-JJ, heure HH:MM, téléphone)." });
  }
  const b = parsed.data;
  const where = b.slug ? `slug:${b.slug}` : `site:${b.siteId}`;
  if (!checkVoice(`reserver|${where}|${b.conv}`, b.book)) return NextResponse.json({ ok: false, probleme: "refusé" }, { status: 403 });

  const supabase = await createClient();
  const time = b.time.padStart(5, "0");

  // Vrai numéro ? Restaurant ouvert à cette heure-là ?
  const phone = checkPhone(b.phone);
  if (!phone.ok) return NextResponse.json({ ok: false, probleme: `Numéro de téléphone faux : ${phone.why} Redemande le numéro.` });
  const content = b.slug
    ? (await getPublishedSite(b.slug))?.content ?? null
    : parseStoredContent((await supabase.from("sites").select("content").eq("id", b.siteId ?? "").maybeSingle()).data?.content);
  const closed = content ? openingProblem(content, b.day, time) : null;
  if (closed) return NextResponse.json({ ok: false, probleme: closed });
  const full = content && b.slug ? capacityProblem(content, b.day, time, b.people, await dayLoad(supabase, b.slug, b.day)) : null;
  if (full) return NextResponse.json({ ok: false, probleme: full });

  // Aperçu dans l'éditeur : rien n'est enregistré.
  if (!b.slug) return NextResponse.json({ ok: true, apercu: "Aperçu : sur le site en ligne, cette réservation arrivera dans le tableau du commerçant." });

  if (!(await bookingAllowed(request, b.slug, phone.phone))) {
    return NextResponse.json({ ok: false, probleme: "Cette personne a déjà fait plusieurs réservations aujourd'hui : dis-lui gentiment d'appeler directement le restaurant pour une autre." });
  }
  const { error } = await bookTable(supabase, {
    slug: b.slug, name: b.name, phone: phone.phone, day: b.day, time, people: b.people,
    message: `${b.message ? `${b.message} · ` : ""}via l'appel avec l'assistant`, table: b.table || undefined,
  });
  if (error?.message?.includes("table_prise")) return NextResponse.json({ ok: false, probleme: `La table ${b.table} vient d'être prise à cette heure-là : propose une autre table.` });
  if (error) {
    console.error("Réservation par l'appel en direct impossible", error);
    // Jury n°385 : rien ne se perd, le commerçant est prévenu et rappelle.
    await askCallback(supabase, b.slug, { phone: phone.phone, name: b.name, day: b.day, time, people: b.people, why: "réservation par l'appel avec l'assistant pas enregistrée" });
    return NextResponse.json({ ok: false, probleme: "La réservation n'a pas pu être enregistrée automatiquement, mais la demande et le numéro sont transmis à l'équipe : dis que l'équipe va rappeler très vite pour confirmer." });
  }
  return NextResponse.json({ ok: true });
}
