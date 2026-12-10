import { NextResponse } from "next/server";
import { z } from "zod";
import { bookTable } from "@/lib/site/booking";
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

  // Aperçu dans l'éditeur : rien n'est enregistré.
  if (!b.slug) return NextResponse.json({ ok: true, apercu: "Aperçu : sur le site en ligne, cette réservation arrivera dans le tableau du commerçant." });

  const supabase = await createClient();
  const time = b.time.padStart(5, "0");
  const { error } = await bookTable(supabase, {
    slug: b.slug, name: b.name, phone: b.phone, day: b.day, time, people: b.people,
    message: `${b.message ? `${b.message} · ` : ""}via l'appel avec l'assistant`, table: b.table || undefined,
  });
  if (error?.message?.includes("table_prise")) return NextResponse.json({ ok: false, probleme: `La table ${b.table} vient d'être prise à cette heure-là : propose une autre table.` });
  if (error) {
    console.error("Réservation par l'appel en direct impossible", error);
    return NextResponse.json({ ok: false, probleme: "La réservation n'a pas pu être enregistrée : vérifie la date, l'heure et le téléphone, ou propose d'appeler le restaurant." });
  }
  return NextResponse.json({ ok: true });
}
