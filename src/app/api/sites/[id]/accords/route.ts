import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { smallAiBlocked } from "@/lib/site/small-ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 90;

/* Accords mets et vins : l'IA propose un vin (ou une boisson) pour chaque plat de la carte,
   en priorité dans la carte des vins du restaurant si elle est donnée. Option 3 € une fois (Sonnet, ≈ 2 centimes). */

const Body = z.object({ wines: z.string().trim().max(4000).default("") });
const Out = z.object({
  pairings: z.array(z.object({
    dish: z.string().describe("Nom du plat, recopié exactement comme dans la carte"),
    pairing: z.string().describe("Accord conseillé en une ligne courte (12 mots maximum), ex. « Bandol rosé, frais et épicé » ; vide pour un dessert sans accord évident ou une boisson"),
  })),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Carte des vins trop longue." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content, published_content, status, slug").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!row || !c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const dishes = c.offer.categories.flatMap((k) => k.items.map((it) => ({ categorie: k.name, plat: it.name, description: it.description })));
  if (!dishes.length) return NextResponse.json({ error: "Ajoutez d'abord vos plats dans la carte." }, { status: 400 });
  const blocked = await smallAiBlocked(supabase, user, "accords");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });
  try {
    const out = await ask(
      Out,
      `Tu es le sommelier de « ${c.brand.name} » (${c.hero.eyebrow}). Pour chaque plat, propose un accord juste et simple à comprendre : appellation ou type de vin + 2 ou 3 mots qui donnent envie. ${parsed.data.wines ? "Choisis UNIQUEMENT parmi la carte des vins fournie (recopie le nom tel quel)." : "Propose de préférence des vins de la région du restaurant, sans nom de domaine inventé."} Pour les plats sans alcool évident (enfants, boissons, cafés), laisse l'accord vide. Jamais de cliché ni de jargon.`,
      `<carte>${JSON.stringify(dishes.slice(0, 80))}</carte>${parsed.data.wines ? `\n<carte_des_vins>${parsed.data.wines}</carte_des_vins>` : ""}`,
      "low",
      "eco",
    );
    const names = new Set(dishes.map((d) => d.plat));
    const pairings = Object.fromEntries(out.pairings.filter((p) => names.has(p.dish) && p.pairing.trim()).map((p) => [p.dish, p.pairing.trim().slice(0, 160)]));
    const next = { ...c, pairings };
    const published = parseStoredContent(row.published_content);
    const update: Record<string, unknown> = { content: next };
    if (published) update.published_content = { ...published, pairings };
    const { error } = await supabase.from("sites").update(update).eq("id", id);
    if (error) return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
    if (row.status === "en_ligne" && row.slug) revalidatePath(publicPath(row.slug));
    return NextResponse.json({ content: next, count: Object.keys(pairings).length });
  } catch (err) {
    console.error("Accords", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu proposer les accords. Réessayez.") }, { status: 500 });
  }
}
