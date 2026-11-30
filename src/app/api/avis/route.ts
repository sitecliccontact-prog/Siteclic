import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/* Un visiteur laisse un avis sur le site. Il n'apparaît qu'après validation du commerçant. */

const Body = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  name: z.string().trim().min(1).max(60),
  text: z.string().trim().min(10).max(400),
  stars: z.number().int().min(1).max(5),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Indiquez votre prénom et quelques mots (10 caractères au moins)." }, { status: 400 });
  const { slug, name, text, stars } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_review", { p_slug: slug, p_name: name, p_text: text, p_stars: stars });
  if (!error) return NextResponse.json({ ok: true });
  if (error.message?.includes("avis_trop")) return NextResponse.json({ error: "Réessayez un peu plus tard." }, { status: 429 });
  if (error.message?.includes("avis_invalide")) return NextResponse.json({ error: "Avis trop court." }, { status: 400 });
  console.error("Avis visiteur", error);
  return NextResponse.json({ error: "Les avis ne sont pas ouverts pour le moment." }, { status: 503 });
}
