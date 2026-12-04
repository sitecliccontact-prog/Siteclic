import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { isTeam } from "@/lib/team";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 90;

/* « Bien sortir sur Google » : l'IA règle le titre et la description vus sur Google, et choisit les recherches locales
   à viser (« boulangerie Sanary », « restaurant poisson Bandol »…). Mis en ligne tout de suite.
   Option 5 €/mois, une fois par semaine au plus (Sonnet, ≈ 2 centimes). */

const Out = z.object({
  city: z.string().describe("Ville principale du commerce"),
  title: z.string().describe("Titre Google : 50 à 60 caractères, « Métier + ville · Nom » ou proche, naturel"),
  description: z.string().describe("Description Google : 140 à 160 caractères, donne envie de cliquer, avec la ville et le métier"),
  keywords: z.array(z.string()).describe("6 à 10 recherches que tapent les gens du coin, ex. « boulangerie Sanary-sur-Mer », « pain au levain Bandol »"),
  tips: z.array(z.string()).describe("3 conseils concrets et simples pour mieux sortir sur Google (fiche Google, avis, photos…), adaptés à ce commerce"),
});

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { data: row } = await supabase.from("sites").select("content, published_content, status, slug").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!row || !c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const last = c.seoLocal?.at ? Date.parse(c.seoLocal.at) : 0;
  if (!isTeam(user) && Date.now() - last < 6 * 86400000) {
    return NextResponse.json({ error: "Votre site est déjà optimisé cette semaine. Google met quelques jours à voir les changements." }, { status: 429 });
  }
  try {
    const out = await ask(
      Out,
      "Tu es un expert du référencement local en France pour les petits commerces. Tu écris pour Google ET pour les humains : naturel, précis, jamais de bourrage de mots-clés. Tu n'inventes aucun service.",
      `<commerce>${JSON.stringify({ nom: c.brand.name, metier: c.hero.eyebrow, adresse: c.contact.address, presentation: c.about.paragraphs.join(" "), carte: c.offer.categories.map((k) => ({ categorie: k.name, produits: k.items.slice(0, 5).map((i) => i.name) })), titre_actuel: c.seo.title, description_actuelle: c.seo.description })}</commerce>`,
      "low",
      "eco",
    );
    const seo = { title: out.title.slice(0, 70), description: out.description.slice(0, 170) };
    const seoLocal = { city: out.city.slice(0, 60), keywords: out.keywords.slice(0, 10).map((k) => k.slice(0, 60)), at: new Date().toISOString() };
    const next = { ...c, seo, seoLocal };
    const published = parseStoredContent(row.published_content);
    const update: Record<string, unknown> = { content: next };
    if (published) update.published_content = { ...published, seo, seoLocal };
    const { error } = await supabase.from("sites").update(update).eq("id", id);
    if (error) throw error;
    if (row.status === "en_ligne" && row.slug) revalidatePath(publicPath(row.slug));
    return NextResponse.json({ content: next, tips: out.tips.slice(0, 3) });
  } catch (err) {
    console.error("Google", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu optimiser le site. Réessayez.") }, { status: 500 });
  }
}
