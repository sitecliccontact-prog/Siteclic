import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { smallAiBlocked } from "@/lib/site/small-ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/* Messages Instagram et Facebook : le commerçant colle le message reçu, l'IA écrit la réponse
   avec les vraies infos du site (horaires, carte, réservation). Option « Réponses Instagram et Facebook ». */

const Body = z.object({ message: z.string().trim().min(2).max(2000) });
const Out = z.object({ replies: z.array(z.string()).describe("2 réponses différentes, courtes, prêtes à envoyer") });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Collez le message reçu." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content, slug, status").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const blocked = await smallAiBlocked(supabase, user, "messages");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });
  const url = row?.status === "en_ligne" && row.slug ? `${new URL(request.url).origin}/s/${row.slug}` : "";
  try {
    const out = await ask(
      Out,
      `Tu réponds aux messages privés Instagram et Facebook de « ${c.brand.name} » (${c.hero.eyebrow}), au nom de l'équipe. Style d'un vrai commerçant sur son téléphone : naturel, chaleureux, court (1 à 3 phrases), vouvoiement, un emoji au maximum. Utilise seulement les informations fournies ; si une info manque, propose d'appeler${c.contact.phone ? ` au ${c.contact.phone}` : ""}. Pour réserver ou commander, donne le lien du site s'il existe. Réponds dans la langue du message.`,
      `<infos>${JSON.stringify({ horaires: c.hours, horaires_exceptionnels: c.specialHours, carte: c.offer.categories, contact: c.contact, menu_du_jour: c.special, site: url || undefined, a_savoir: c.assistant?.notes || undefined, faq: c.faq })}</infos>\n<message>${parsed.data.message}</message>`,
      "low",
      "eco",
    );
    return NextResponse.json({ replies: out.replies.slice(0, 2).map((r) => r.trim()).filter(Boolean) });
  } catch (err) {
    console.error("Réponse message", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu écrire la réponse. Réessayez.") }, { status: 500 });
  }
}
