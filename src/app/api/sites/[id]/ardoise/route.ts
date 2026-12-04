import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { smallAiBlocked } from "@/lib/site/small-ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/* Ardoise en photo : le commerçant photographie son ardoise (ou sa feuille du jour), l'IA recopie le menu du jour.
   Inclus (Sonnet, ≈ 1 centime). Le commerçant relit avant de mettre en ligne. */

const Body = z.object({ image: z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).max(6_000_000) });
const Out = z.object({
  readable: z.boolean().describe("false si la photo ne montre pas un menu lisible"),
  title: z.string().describe("Titre court, ex. « Menu du jour », « Suggestions de l'ardoise », « Formule midi 19 € »"),
  lines: z.array(z.string()).describe("Chaque plat ou ligne de l'ardoise, dans l'ordre, avec son prix s'il est écrit (ex. « Daube provençale, polenta crémeuse · 18 € »). Orthographe corrigée, pas de plat inventé."),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Photo illisible. Reprenez la photo." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const blocked = await smallAiBlocked(supabase, user, "ardoise");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });

  const [, type, data] = /^data:(image\/\w+);base64,(.+)$/.exec(parsed.data.image)!;
  try {
    const out = await ask(
      Out,
      `Tu recopies l'ardoise ou la feuille du jour de « ${c.brand.name} » (${c.hero.eyebrow}) pour son site internet. Écriture à la main, à la craie ou imprimée : déchiffre avec soin. Recopie fidèlement, corrige seulement l'orthographe et les majuscules, garde les prix. N'ajoute aucun plat. Si une ligne est vraiment illisible, laisse-la de côté.`,
      [
        { type: "image", source: { type: "base64", media_type: type as "image/jpeg" | "image/png" | "image/webp", data } },
        { type: "text", text: "Voici la photo de l'ardoise du jour." },
      ],
      "low",
      "eco",
    );
    if (!out.readable || !out.lines.length) return NextResponse.json({ error: "Je n'arrive pas à lire l'ardoise. Reprenez la photo de plus près, bien en face, sans reflet." }, { status: 422 });
    return NextResponse.json({ title: out.title.slice(0, 80) || "Menu du jour", text: out.lines.join("\n").slice(0, 1200) });
  } catch (err) {
    console.error("Ardoise", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu lire la photo. Réessayez.") }, { status: 500 });
  }
}
