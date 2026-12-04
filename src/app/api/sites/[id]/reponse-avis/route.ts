import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { smallAiBlocked } from "@/lib/site/small-ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/* Réponses aux avis Google : le commerçant colle un avis, l'IA écrit une réponse polie et personnelle à copier.
   Inclus (Sonnet, moins d'1 centime). */

const Body = z.object({ review: z.string().trim().min(3).max(3000), stars: z.number().int().min(1).max(5), author: z.string().trim().max(60).default("") });
const Out = z.object({ replies: z.array(z.string()).describe("2 réponses différentes, prêtes à coller sous l'avis") });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Collez le texte de l'avis et choisissez le nombre d'étoiles." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const blocked = await smallAiBlocked(supabase, user, "avis");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });
  const b = parsed.data;
  try {
    const out = await ask(
      Out,
      `Tu réponds aux avis Google de « ${c.brand.name} » (${c.hero.eyebrow}), au nom de l'équipe. Style : sincère, chaleureux, professionnel, jamais de phrases toutes faites ni de flatterie. 2 à 4 phrases. Vouvoiement. Reprends un détail précis de l'avis. Si l'avis est négatif : remercie, reconnais le problème sans te justifier longuement, propose de revenir ou d'en parler${c.contact.phone ? ` au ${c.contact.phone}` : ""}, jamais d'agressivité. Signe « L'équipe de ${c.brand.name} ». Pas d'emoji, sauf un seul si l'avis est très positif. Réponds dans la langue de l'avis.`,
      `<avis etoiles="${b.stars}"${b.author ? ` auteur="${b.author.replace(/"/g, "")}"` : ""}>${b.review}</avis>`,
      "low",
      "eco",
    );
    return NextResponse.json({ replies: out.replies.slice(0, 2).map((r) => r.trim()).filter(Boolean) });
  } catch (err) {
    console.error("Réponse avis", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu écrire la réponse. Réessayez.") }, { status: 500 });
  }
}
