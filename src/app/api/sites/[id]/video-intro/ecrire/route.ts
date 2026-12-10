import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { parseStoredContent } from "@/lib/site/schema";
import { videoCredits } from "@/lib/site/limits";
import { createClient } from "@/lib/supabase/server";

/* « ✨ L'IA écrit ma description » (09/12) : le commerçant dit son idée comme elle vient (dictée, phrases en vrac,
   « euh », répétitions) ; l'IA en fait une description vidéo précise, plan par plan, prête pour « Créer ma vidéo ».
   Coût : Claude Haiku, environ 0,3 centime par appel.
   Limite liée aux vidéos achetées (décidé 09/12) : environ 3 aides par vidéo, soit 3/4 des crédits vidéo
   (pack 3 € → 4, pack 8 € → 10, pack 18 € → 26, Premium → 7), 3 pour essayer sans pack. Max ≈ 8 centimes par pack. */

export const maxDuration = 30;
/** Aides offertes pour essayer, avant tout achat de vidéos. */
const FREE_WRITES = 3;
const Body = z.object({ idea: z.string().trim().min(3).max(2000) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dites ou écrivez d'abord votre idée en quelques mots." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const content = parseStoredContent(row?.content);
  if (!row || !content) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });

  const used = content.cinema?.writes?.n ?? 0;
  const credits = await videoCredits(supabase, user).catch(() => ({ left: 0, total: 0 }));
  const allowed = credits === null ? Infinity : Math.max(FREE_WRITES, Math.round(credits.total * 0.75));
  if (used >= allowed) return NextResponse.json({ error: credits && credits.total > 0 ? "Vous avez utilisé toutes vos aides à l'écriture. Un nouveau pack vidéo en redonne (onglet « Packs »), ou modifiez le texte vous-même." : "Vous avez utilisé vos 3 aides d'essai. Les packs vidéo en donnent d'autres (onglet « Packs », dès 3 €)." }, { status: 429 });

  const business = [content.brand.name, content.brand.tagline, content.hero.eyebrow].filter(Boolean).join(" · ");
  try {
    const res = await new Anthropic().messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 1200,
      output_config: { effort: "low" },
      system: `Tu aides un commerçant à décrire la vidéo d'ouverture de son site (vidéo verticale de 6 secondes, sans son, tournée par une IA, qui s'affiche en haut du site).
Il a souvent dicté son idée à voix haute : phrases en vrac, « euh », répétitions, hésitations, mots mal compris par la dictée.
Ta tâche : en faire UNE description vidéo claire, précise et visuelle, en français simple, prête à être envoyée telle quelle.
Règles :
- Garde TOUTES ses idées, éléments, ingrédients, couleurs et l'ordre qu'il souhaite. N'invente pas de produit qu'il n'a pas cité ; corrige les mots mal dictés quand c'est évident.
- Enlève les hésitations, les répétitions et tout ce qui ne se voit pas à l'écran.
- Ajoute ce qui rend la vidéo belle : fond (studio sombre par défaut), lumière, ralenti, gros plan, caméra lente, matières.
- Écris le déroulé seconde par seconde : « 0-1 s : … », « 1-2 s : … » jusqu'à 6 s. Puis une ligne « Style : … ».
- Si plusieurs éléments apparaissent (ex. les couches d'un burger), nomme-les un par un dans l'ordre, et fais apparaître UN SEUL élément à la fois, à intervalles réguliers (6 éléments → un par seconde) : sur ordinateur, chaque geste de défilement montre l'élément suivant.
- S'il parle d'empiler, monter ou assembler (burger, gâteau, sandwich…), décris l'assemblage de bas en haut : on part de la base seule (ex. le pain du dessous sur une planche), chaque ingrédient tombe ou se pose dessus, et on finit sur le produit complet.
- Pas de texte, lettres ni logo dans l'image. Pas de visage.
- 500 à 1400 caractères. Réponds UNIQUEMENT avec la description, sans titre ni commentaire.`,
      messages: [{ role: "user", content: `Commerce : ${business}\nCe que le commerçant a dit :\n${parsed.data.idea}` }],
    });
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim().slice(0, 2000);
    if (!text) throw new Error("réponse vide");
    // On compte l'aide utilisée (brouillon seulement : ce compteur n'est pas affiché sur le site).
    // Relu juste avant d'écrire, pour ne pas effacer un réglage enregistré pendant que l'IA écrivait.
    const { data: fresh } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
    const now = parseStoredContent(fresh?.content);
    if (now?.cinema) await supabase.from("sites").update({ content: { ...now, cinema: { ...now.cinema, writes: { day: new Date().toISOString().slice(0, 10), n: used + 1 } } } }).eq("id", id);
    return NextResponse.json({ text, left: allowed === Infinity ? null : Math.max(0, allowed - used - 1) });
  } catch (err) {
    console.error("Aide à la description vidéo", err);
    return NextResponse.json({ error: "L'IA ne répond pas. Réessayez dans un instant." }, { status: 502 });
  }
}
