import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/* Boîte à idées et sondage : réponse d'un visiteur (choix du sondage et/ou idée libre). */

const Body = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  choice: z.string().trim().max(60).default(""),
  text: z.string().trim().max(600).default(""),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.choice && parsed.data.text.length < 2)) {
    return NextResponse.json({ error: "Choisissez une réponse ou écrivez votre idée." }, { status: 400 });
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_idea", { p_slug: parsed.data.slug, p_choice: parsed.data.choice, p_text: parsed.data.text });
  if (error) {
    const m = error.message ?? "";
    if (m.includes("idees_trop")) return NextResponse.json({ error: "Beaucoup de réponses aujourd'hui : réessayez demain." }, { status: 429 });
    if (m.includes("idee_invalide")) return NextResponse.json({ error: "Choisissez une réponse ou écrivez votre idée." }, { status: 400 });
    if (m.includes("idees_fermees")) return NextResponse.json({ error: "La boîte à idées est fermée." }, { status: 404 });
    console.error("Idée", error);
    return NextResponse.json({ error: "Envoi impossible pour le moment." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
