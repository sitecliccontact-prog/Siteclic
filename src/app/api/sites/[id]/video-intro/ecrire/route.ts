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
const Body = z.object({ idea: z.string().trim().min(3).max(2000), base: z.string().trim().max(2000).optional() });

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
  // La carte du site : « le burger Guacamole » suffit, l'IA retrouve ses ingrédients.
  const menu = content.offer.categories.flatMap((cat) => cat.items.map((it) => `- ${it.name}${it.description ? ` : ${it.description}` : ""}`)).join("\n").slice(0, 1500);
  try {
    const res = await new Anthropic().messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 1600,
      output_config: { effort: "low" },
      system: `Tu aides un commerçant à décrire la vidéo d'ouverture de son site (vidéo verticale sans son de 6 secondes, ou 8 secondes quand un produit se monte couche par couche, tournée par une IA, qui s'affiche en haut du site).
Il a souvent dicté son idée à voix haute : phrases en vrac, « euh », répétitions, hésitations, mots mal compris par la dictée.
Ta tâche : en faire UNE description vidéo claire, précise et visuelle, en français simple, prête à être envoyée telle quelle.
Règles :
- Garde TOUTES ses idées, éléments, ingrédients, couleurs et l'ordre qu'il souhaite. N'invente pas de produit qu'il n'a pas cité ; corrige les mots mal dictés quand c'est évident.
- Enlève les hésitations, les répétitions et tout ce qui ne se voit pas à l'écran.
- Ajoute ce qui rend la vidéo belle : fond (studio sombre par défaut), lumière, ralenti, gros plan, caméra lente, matières.
- Écris le déroulé seconde par seconde : « 0-1 s : … », « 1-2 s : … » jusqu'à 6 s (jusqu'à 8 s pour un montage). Puis une ligne « Style : … ».
- Si plusieurs éléments apparaissent (ex. les couches d'un burger), UN SEUL élément par seconde, jamais deux dans la même seconde : chaque élément descend lentement et se pose pendant sa seconde, on le voit bien arriver. Au plus 8 éléments en tout (base comprise). Si la salade et la tomate sont prévues, la salade a sa seconde, puis les rondelles de tomate ont la leur (toutes ensemble, posées côte à côte). Sur ordinateur, chaque geste de défilement montre l'élément suivant.
- S'il parle d'empiler, monter ou assembler (burger, gâteau, sandwich…), décris l'assemblage de bas en haut : on part de la base seule (ex. le pain du dessous sur une planche), chaque ingrédient tombe ou se pose dessus, et on finit sur le produit complet.
- S'il cite un produit de la carte (ci-dessous), reprends EXACTEMENT ses ingrédients, dans l'ordre normal de montage (burger : pain du dessous, viande ou poisson ou poulet, fromage, galette éventuelle, sauce, salade et tomate, pain du dessus). N'ajoute aucun ingrédient absent de la carte.
- Rends chaque étape spectaculaire : la viande grille (petites flammes, fumée, jus qui grésille, marques de grill), le pané est croustillant (miettes qui volent, vapeur), le fromage tombe puis fond au chalumeau (il coule sur les bords, petites étincelles), la sauce coule doucement, les légumes sont frais et croquants, le pain du dessus parsemé de sésame descend et ferme. Dernière seconde : produit complet, parfait.
- Caméra fixe, produit bien au centre, pas de mains.
- S'il parle de grill, de barbecue ou de flammes en dessous : le produit est posé sur une grille de barbecue en fonte, avec de belles flammes qui montent EN DESSOUS de la grille pendant toute la vidéo (jamais sur le pain). Une seule base : le pain du bas est posé directement sur la grille.
- Burger : la base est TOUJOURS la moitié du bas du pain, face coupée vers le haut (jamais un pain entier). Écris toujours « pain à burger » (rond, coupé en deux). Si la carte ou lui disent « pain brioché », garde l'idée en écrivant « pain à burger brioché, doré et brillant », jamais « brioche » tout seul, pour que l'IA vidéo ne le confonde pas avec une brioche. Le fromage se pose toujours SUR la viande. Les effets restent petits et près de leur élément (rien d'autre ne brûle).
- Pas de texte, lettres ni logo dans l'image. Pas de visage.
- 500 à 1700 caractères.

Exemple de très bonne description, 8 secondes (burger Guacamole : bœuf, cheddar, salade, tomate, sauce guacamole) :
Vidéo verticale, fond noir de studio, lumière chaude de côté, gros plan, ralenti, caméra fixe, le burger reste bien au centre. Le burger se construit de bas en haut, un élément à la fois, toujours dans cet ordre :
0-1 s : seulement la moitié du bas d'un pain à burger rond, tranché, face coupée vers le haut, posée sur une planche en bois sombre.
1-2 s : un steak de bœuf épais se pose dessus, il grille : petites flammes juste sous le steak, fumée, belles marques de grill.
2-3 s : une tranche de cheddar se pose SUR le steak, un petit chalumeau la fait fondre un instant, elle coule sur les bords.
3-4 s : une généreuse couche de sauce guacamole vert vif coule doucement sur le cheddar.
4-5 s : une feuille de salade verte croquante descend lentement et se pose sur le guacamole.
5-6 s : deux rondelles de tomate rouge bien fraîche descendent ensemble et se posent côte à côte sur la salade.
6-7,5 s : le pain à burger du dessus, parsemé de sésame, descend lentement et se pose bien à plat : il ferme le burger, rien ne flotte.
7,5-8 s : le burger complet, parfait, reste immobile, légère fumée.
Style : publicité haut de gamme, couleurs riches, très appétissant. Aucun texte, aucun logo, pas de mains, pas de visage.

Réponds dans ce même format. Réponds UNIQUEMENT avec la description, sans titre ni commentaire.`,
      messages: [{ role: "user", content: `Commerce : ${business}\n${menu ? `Carte du site :\n${menu}\n` : ""}${parsed.data.base ? `Description actuelle de sa vidéo (à garder) :\n${parsed.data.base}\n\nCe qu'il veut CHANGER (applique seulement ces changements, garde tout le reste identique) :\n` : "Ce que le commerçant a dit :\n"}${parsed.data.idea}` }],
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
