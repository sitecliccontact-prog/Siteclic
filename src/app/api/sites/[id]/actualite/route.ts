import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { isTeam } from "@/lib/team";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 90;

/* Actualités : l'IA écrit un court article (nouveauté, coulisses, saison) pour le site. Bon pour Google.
   Option 5 €/mois, 4 articles par mois au maximum (Sonnet, ≈ 2 centimes l'article). Le commerçant relit avant d'enregistrer. */

const Body = z.object({ topic: z.string().trim().min(3).max(400) });
const Out = z.object({
  title: z.string().describe("Titre accrocheur et précis, 4 à 10 mots, sans point final"),
  paragraphs: z.array(z.string()).describe("3 ou 4 paragraphes courts, concrets et vivants"),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dites en quelques mots de quoi parle l'article." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const month = new Date().toISOString().slice(0, 7);
  if (!isTeam(user) && (c.news ?? []).filter((n) => n.date.startsWith(month)).length >= 4) {
    return NextResponse.json({ error: "Vous avez déjà 4 articles ce mois-ci. Le prochain, le mois prochain !" }, { status: 429 });
  }
  const city = c.seoLocal?.city || c.contact.address.split(",").at(-1)?.replace(/\d{5}/, "").trim() || "";
  try {
    const out = await ask(
      Out,
      `Tu écris les actualités du site de « ${c.brand.name} » (${c.hero.eyebrow}${city ? `, ${city}` : ""}). Ton : celui du patron qui raconte, simple, chaleureux, précis, jamais publicitaire, jamais de clichés (« niché au cœur », « véritable institution »…). Français naturel. Mentionne naturellement le métier et la ville une fois (bon pour Google), sans bourrage de mots-clés. N'invente aucun fait, prix ou date absent des informations.`,
      `<commerce>${JSON.stringify({ presentation: c.about.paragraphs.join(" "), carte: c.offer.categories.map((k) => k.name), points_forts: c.highlights.map((h) => h.title) })}</commerce>\n<sujet>${parsed.data.topic}</sujet>`,
      "low",
      "eco",
    );
    return NextResponse.json({ title: out.title.slice(0, 100), text: out.paragraphs.join("\n\n").slice(0, 2500) });
  } catch (err) {
    console.error("Actualité", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu écrire l'article. Réessayez.") }, { status: 500 });
  }
}
