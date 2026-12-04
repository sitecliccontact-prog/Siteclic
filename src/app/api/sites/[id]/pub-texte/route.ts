import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { smallAiBlocked } from "@/lib/site/small-ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/* Pub Instagram du quartier : l'IA écrit 3 textes de pub courts. Le commerçant choisit, puis demande le lancement. */

const Body = z.object({ goal: z.string().trim().min(2).max(200) });
const Out = z.object({ texts: z.array(z.string()).describe("3 textes de pub différents, 125 caractères maximum chacun, sans hashtag") });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dites ce que vous voulez mettre en avant." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const blocked = await smallAiBlocked(supabase, user, "pub");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });
  try {
    const out = await ask(
      Out,
      `Tu écris des pubs Instagram locales pour « ${c.brand.name} » (${c.hero.eyebrow}, ${c.contact.address}). Ton élégant et concret, qui parle aux gens du coin, jamais racoleur, pas de majuscules partout, un emoji au maximum. Chaque texte donne une raison précise de venir et finit par une invitation simple. N'invente ni prix ni promo absents des infos.`,
      `<infos>${JSON.stringify({ accroche: c.hero.title, points_forts: c.highlights, carte: c.offer.categories.map((k) => k.name) })}</infos>\n<objectif>${parsed.data.goal}</objectif>`,
      "low",
      "eco",
    );
    return NextResponse.json({ texts: out.texts.slice(0, 3).map((t) => t.trim().slice(0, 220)).filter(Boolean) });
  } catch (err) {
    console.error("Texte pub", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu écrire la pub. Réessayez.") }, { status: 500 });
  }
}
