import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/* Cadeau d'anniversaire : le client laisse son e-mail et le jour de son anniversaire (jamais l'année). */

const Body = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  contact: z.string().trim().min(6).max(120),
  birthday: z.string().regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/),
  consent: z.literal(true),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Indiquez votre e-mail, le jour et le mois, et cochez la case." }, { status: 400 });
  const b = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("subscribe_plus", { p_slug: b.slug, p_contact: b.contact, p_birthday: b.birthday, p_source: "anniversaire" });
  if (!error) return NextResponse.json({ ok: true });
  if (error.message?.includes("contact_invalide")) return NextResponse.json({ error: "Cet e-mail ne semble pas valide." }, { status: 400 });
  if (error.message?.includes("newsletter_trop")) return NextResponse.json({ error: "Réessayez un peu plus tard." }, { status: 429 });
  console.error("Anniversaire", error);
  return NextResponse.json({ error: "Inscription indisponible pour le moment." }, { status: 503 });
}
