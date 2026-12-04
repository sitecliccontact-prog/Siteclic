import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { isTeam } from "@/lib/team";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 300;

/* Surveiller les concurrents : une fois par mois, l'IA cherche sur internet les commerces du même métier
   autour du commerçant (notes Google, prix, nouveautés) et écrit un résumé simple avec 3 idées.
   Option 5 €/mois (Sonnet + recherche web, ≈ 10 centimes le rapport). */

const GET_LIMIT = 6;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("site_reports").select("id, body, created_at").eq("site_id", id).eq("kind", "concurrents").order("created_at", { ascending: false }).limit(GET_LIMIT);
  return NextResponse.json({ reports: data ?? [] });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { data: row } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "La clé de l'IA n'est pas encore configurée." }, { status: 503 });

  // Un rapport par mois (sauf équipe SiteClic).
  const { data: last } = await supabase.from("site_reports").select("created_at").eq("site_id", id).eq("kind", "concurrents").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (last && !isTeam(user) && Date.now() - Date.parse(last.created_at) < 25 * 86400000) {
    return NextResponse.json({ error: "Vous avez déjà votre rapport du mois. Le prochain sera disponible dans quelques jours." }, { status: 429 });
  }

  const city = c.seoLocal?.city || c.contact.address.split(",").at(-1)?.replace(/\d{5}/, "").trim() || "";
  const client = new Anthropic();
  const system = `Tu aides « ${c.brand.name} » (${c.hero.eyebrow}${city ? `, ${city}` : ""}) à surveiller ses concurrents proches. Cherche sur internet 3 à 5 commerces du même métier dans un rayon de 10 km (pas lui-même). Pour chacun : nom, ville, note Google et nombre d'avis si tu les trouves, fourchette de prix ou prix d'un produit phare, et ce qu'ils font de remarquable en ce moment (nouveauté, offre, réseaux sociaux). N'invente RIEN : si une info n'est pas trouvée, écris « non trouvé ».
Puis termine par « 3 idées pour vous » : 3 actions simples et concrètes que ${c.brand.name} peut faire ce mois-ci pour se démarquer.
Format : texte simple en français, sans tableau, sans markdown (pas de #, pas de **). Une ligne vide entre chaque concurrent. Phrases courtes, compréhensibles par un commerçant pressé.`;
  const messages: Anthropic.MessageParam[] = [{
    role: "user",
    content: `Commerce : ${JSON.stringify({ nom: c.brand.name, metier: c.hero.eyebrow, adresse: c.contact.address, carte: c.offer.categories.map((k) => ({ categorie: k.name, exemples: k.items.slice(0, 3).map((i) => `${i.name} ${i.price}`) })) })}`,
  }];
  try {
    let text = "";
    // La recherche web peut demander plusieurs tours (pause_turn) : on relance au plus 3 fois.
    for (let turn = 0; turn < 3; turn++) {
      const res = await client.messages.create({
        model: "claude-sonnet-5-5",
        max_tokens: 6000,
        system,
        messages,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 6, user_location: { type: "approximate", country: "FR", city: city || undefined, timezone: "Europe/Paris" } }],
      });
      text += res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      if (res.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: res.content });
    }
    const body = text.replace(/\*\*|^#+\s*/gm, "").trim().slice(0, 12000);
    if (body.length < 40) return NextResponse.json({ error: "L'IA n'a rien trouvé cette fois. Réessayez plus tard." }, { status: 502 });
    const { data: saved, error } = await supabase.from("site_reports").insert({ site_id: id, kind: "concurrents", body }).select("id, body, created_at").single();
    if (error) {
      console.error("Rapport concurrents", error);
      return NextResponse.json({ report: { id: "tmp", body, created_at: new Date().toISOString() } });
    }
    return NextResponse.json({ report: saved });
  } catch (err) {
    console.error("Concurrents", err);
    return NextResponse.json({ error: explainError(err, "La recherche n'a pas abouti. Réessayez dans un moment.") }, { status: 500 });
  }
}
