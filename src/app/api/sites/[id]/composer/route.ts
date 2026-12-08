import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { COMPOSE_KINDS, KINDS, cleanCompose, defaultCompose, euroText } from "@/lib/site/compose";
import { parseStoredContent } from "@/lib/site/schema";
import { smallAiBlocked } from "@/lib/site/small-ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/* « Compose ton… » : l'IA lit la carte du commerçant et prépare les choix (ingrédients, fleurs, prestations)
   avec ses noms et ses prix, en les reliant aux dessins disponibles. Rien n'est enregistré : le commerçant relit puis enregistre.
   Inclus (Sonnet, effort faible, moins d'1 centime ; 20 petits usages IA par jour et par compte). */

const Body = z.object({ kind: z.enum(COMPOSE_KINDS) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choisissez d'abord ce que vos clients composent." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content, trade").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!row || !c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const blocked = await smallAiBlocked(supabase, user, "composer");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });

  const kind = parsed.data.kind;
  const K = KINDS[kind];
  const ids = K.items.map((i) => i.id) as [string, ...string[]];
  const variants = K.variants.map((v) => v.id) as [string, ...string[]];
  const Out = z.object({
    variant: z.enum(variants).describe(`Le nom le plus juste pour ce commerce : ${K.variants.map((v) => `${v.id} = « ${v.title} »`).join(", ")}`),
    price: z.string().describe("Prix de départ au format « 12 € » (ce qu'il comprend est expliqué plus haut)"),
    items: z.array(z.object({
      id: z.enum(ids).describe("Le dessin le plus proche dans le catalogue"),
      label: z.string().describe("Le nom tel que le commerçant l'écrirait (repris de sa carte quand il existe), court"),
      price: z.string().describe("Supplément au format « 1,50 € », ou chaîne vide si compris"),
    })).describe("Les choix à proposer, au moins un pour chaque étape obligatoire, au plus 30"),
  });
  const catalog = K.steps.map((st) => ({
    etape: st.label, obligatoire: st.min > 0, choix_max: st.max,
    dessins: K.items.filter((i) => i.step === st.id).map((i) => ({ id: i.id, nom: i.label, supplement_conseille: i.price ? euroText(i.price) : "" })),
  }));
  try {
    const out = await ask(
      Out,
      `Tu prépares l'option « ${K.variants[0].title} » du site d'un commerce. Le client du site compose lui-même, étape par étape, et chaque choix est dessiné.
Règles : reprends en priorité ce que le commerce propose vraiment (sa carte, ses prestations, ses prix). Relie chaque produit au dessin le plus proche (ex. « saumon mariné au citron vert » → saumon). Garde le nom du commerçant dans « label ».
Si la carte ne détaille pas assez, complète avec les choix les plus classiques pour ce type de commerce, à des prix raisonnables en France. Ne propose jamais un choix qui ne colle pas au commerce.
Prix de départ : ${K.base}. Les suppléments sont en plus.`,
      `<commerce>${JSON.stringify({ nom: c.brand.name, metier: row.trade || c.hero.eyebrow, accroche: c.brand.tagline,
        carte: c.offer.categories.map((k) => ({ categorie: k.name, produits: k.items.slice(0, 30).map((i) => [i.name, i.description, i.price].filter(Boolean).join(" · ")) })) })}</commerce>
<catalogue>${JSON.stringify(catalog)}</catalogue>`,
      "low",
      "eco",
    );
    const fallback = defaultCompose(kind);
    const draft = cleanCompose({ enabled: true, kind, variant: out.variant, price: out.price || fallback.price, items: out.items.slice(0, 30).map((t) => ({ id: t.id, label: t.label.slice(0, 50), price: t.price.slice(0, 20) })) });
    // Une étape obligatoire vide : on la complète avec les choix classiques.
    for (const st of K.steps.filter((s) => s.min > 0)) {
      if (!draft.items.some((t) => K.items.find((i) => i.id === t.id)?.step === st.id)) {
        draft.items.push(...fallback.items.filter((t) => K.items.find((i) => i.id === t.id)?.step === st.id && !draft.items.some((d) => d.id === t.id)));
      }
    }
    return NextResponse.json({ compose: draft });
  } catch (err) {
    console.error("Compose IA", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu préparer la liste. Réessayez.") }, { status: 500 });
  }
}
