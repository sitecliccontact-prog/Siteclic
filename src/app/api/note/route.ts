import { after, NextResponse } from "next/server";
import { z } from "zod";
import { notifyOwner } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";

/* Avis privé de satisfaction : le client note sa visite (code à scanner sur la table). Seul le commerçant le lit. */

const Body = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  stars: z.number().int().min(1).max(5),
  text: z.string().trim().max(1000).default(""),
  contact: z.string().trim().max(120).default(""),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choisissez une note de 1 à 5 étoiles." }, { status: 400 });
  const b = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_feedback", { p_slug: b.slug, p_stars: b.stars, p_text: b.text, p_contact: b.contact });
  if (error) {
    if (error.message?.includes("avis_trop")) return NextResponse.json({ error: "Merci ! Réessayez un peu plus tard." }, { status: 429 });
    if (error.message?.includes("avis_ferme")) return NextResponse.json({ error: "Les avis ne sont pas ouverts ici." }, { status: 404 });
    console.error("Avis privé", error);
    return NextResponse.json({ error: "Envoi impossible pour le moment." }, { status: 503 });
  }
  // Une note basse prévient tout de suite le commerçant : il peut rappeler le client avant qu'il parte fâché.
  if (b.stars <= 3) after(() => notifyOwner(b.slug, { title: `Avis ${b.stars}★ à regarder`, body: b.text.slice(0, 140) || "Sans commentaire", url: "/tableau-de-bord", tag: "avis-prive" }));
  return NextResponse.json({ ok: true });
}
