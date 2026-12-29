import { NextResponse } from "next/server";
import { z } from "zod";
import { editSiteContent, explainError } from "@/lib/site/generate";
import { keepExtras, parseStoredContent } from "@/lib/site/schema";
import { requireSubscription } from "@/lib/billing/guard";
import { consumeAi, giveBackEdit } from "@/lib/site/limits";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 300;

const Body = z.object({ instruction: z.string().trim().min(2).max(4000), capture: z.string().max(500).optional() });

/** Modifie le site à partir d'une demande écrite (« on ferme à 19h le samedi »). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });

  // Réservé aux abonnés.
  const blocked = await requireSubscription(user, supabase);
  if (blocked) return blocked;

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Écrivez ce que vous voulez changer." }, { status: 400 });

  const { data: row } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const current = parseStoredContent(row?.content);
  if (!current) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });

  // Non abonnés (dont la période gratuite actuelle) : nombre limité de modifications par l'IA.
  const limit = await consumeAi(supabase, user, "modification");
  if (limit) return NextResponse.json({ error: limit.message, needsSubscription: limit.subscribe, pass: limit.pass, packs: limit.packs }, { status: 429 });

  try {
    const edited = await editSiteContent(current, parsed.data.instruction, parsed.data.capture);
    const reply = edited.reply;
    const content = keepExtras(current, edited.content);
    // Réglages demandés à l'IA (avis, questions fréquentes, réseaux, réservation, plat du jour, bandeau).
    Object.assign(content, edited.settings);
    const { error } = await supabase
      .from("sites")
      .update({ content, name: content.brand.name || "Mon site", updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    // Demande floue : l'IA pose une question sans rien changer, la modification est rendue (3 fois par jour au plus).
    const same = JSON.stringify(content) === JSON.stringify(current);
    const back = same && (await giveBackEdit(user, "rien", 3).catch(() => false));
    return NextResponse.json({ reply: back ? `${reply} (Rien n'a changé : cette demande ne compte pas.)` : reply, content, changed: !same });
  } catch (err) {
    console.error("Modification IA échouée", err);
    const message = explainError(err, "La modification a échoué. Réessayez dans un instant.");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** « Annuler ce changement » juste après une modification par l'IA : elle est rendue, une fois par jour. */
export async function DELETE() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  return NextResponse.json({ back: await giveBackEdit(user, "annule", 1).catch(() => false) });
}
