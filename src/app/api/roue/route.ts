import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublishedSite } from "@/lib/site/published";
import { createClient } from "@/lib/supabase/server";

/* Roue de la chance : le visiteur laisse son e-mail (avec son accord) et tente sa chance une fois. Le lot est tiré dans la base. */

const Body = z.object({ slug: z.string().regex(/^[a-z0-9-]{1,60}$/), email: z.string().trim().max(120), consent: z.literal(true) });

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Indiquez votre e-mail et cochez la case." }, { status: 400 });
  const { slug, email } = parsed.data;
  const site = await getPublishedSite(slug);
  const prizes = site?.content.wheel?.enabled ? site.content.wheel.prizes : [];
  if (!site?.available || !prizes.length) return NextResponse.json({ error: "Le jeu est terminé." }, { status: 404 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("wheel_spin", { p_slug: slug, p_email: email });
  if (error) {
    const m = error.message ?? "";
    if (m.includes("deja_joue")) return NextResponse.json({ error: "Vous avez déjà tenté votre chance avec cet e-mail. Rendez-vous bientôt !" }, { status: 409 });
    if (m.includes("contact_invalide")) return NextResponse.json({ error: "Cet e-mail ne semble pas valide." }, { status: 400 });
    if (m.includes("newsletter_trop")) return NextResponse.json({ error: "Beaucoup de joueurs aujourd'hui : réessayez demain." }, { status: 429 });
    console.error("Roue", error);
    return NextResponse.json({ error: "Le jeu n'est pas disponible pour le moment." }, { status: 503 });
  }
  const index = typeof data === "number" && data >= 0 && data < prizes.length ? data : 0;
  return NextResponse.json({ ok: true, index, prize: prizes[index] });
}
