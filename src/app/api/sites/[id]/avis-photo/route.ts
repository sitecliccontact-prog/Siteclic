import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { smallAiBlocked } from "@/lib/site/small-ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/* Avis en capture d'écran : le commerçant fait une capture de ses avis Google (ou Facebook, TripAdvisor…),
   l'IA recopie chaque avis mot pour mot. Aucune clé Google ni carte bancaire : Sonnet ≈ 1 centime,
   compté dans les petits usages de l'IA (20/jour). Le commerçant choisit ensuite ses avis. */

const Img = z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).max(4_000_000);
const Body = z.object({ images: z.array(Img).min(1).max(3) });
const Out = z.object({
  readable: z.boolean().describe("false si les images ne montrent pas d'avis clients lisibles"),
  rating: z.number().describe("Note moyenne affichée (ex. 4.8), 0 si absente"),
  count: z.number().describe("Nombre total d'avis affiché (ex. 127), 0 si absent"),
  reviews: z.array(z.object({
    name: z.string().describe("Nom de l'auteur tel qu'affiché"),
    stars: z.number().describe("Nombre d'étoiles de 1 à 5 (5 si non visible)"),
    text: z.string().describe("Texte de l'avis recopié mot pour mot, sans « Plus », sans la réponse du propriétaire"),
    when: z.string().describe("Date affichée, ex. « il y a 2 semaines », sinon vide"),
  })).describe("Chaque avis lisible, dans l'ordre. Ignore les avis sans texte."),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Image illisible. Refaites la capture." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("id").eq("id", id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const blocked = await smallAiBlocked(supabase, user, "avis-photo");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });

  try {
    const out = await ask(
      Out,
      "Tu recopies les avis clients visibles sur des captures d'écran (Google, Facebook, TripAdvisor…) pour le site internet du commerce. Recopie chaque avis et chaque nom mot pour mot. N'invente rien. Ignore les réponses du propriétaire, les boutons et les publicités.",
      [
        ...parsed.data.images.map((img) => {
          const [, type, data] = /^data:(image\/\w+);base64,(.+)$/.exec(img)!;
          return { type: "image" as const, source: { type: "base64" as const, media_type: type as "image/jpeg" | "image/png" | "image/webp", data } };
        }),
        { type: "text" as const, text: "Voici les captures d'écran de mes avis." },
      ],
      "low",
      "eco",
    );
    const reviews = out.reviews
      .map((v) => ({
        name: v.name.trim().slice(0, 60),
        text: v.text.replace(/\s+/g, " ").trim().replace(/^[«"“\s]+|[»"”\s]+$/g, "").slice(0, 400),
        stars: Math.min(5, Math.max(1, Math.round(v.stars) || 5)),
        when: v.when.trim().slice(0, 40),
      }))
      .filter((v) => v.name && v.text)
      .slice(0, 12);
    if (!out.readable || !reviews.length) return NextResponse.json({ error: "Je ne vois pas d'avis sur cette image. Ouvrez vos avis Google, faites une capture d'écran et réessayez." }, { status: 422 });
    return NextResponse.json({ reviews, rating: Math.min(5, Math.max(0, Math.round(out.rating * 10) / 10)), count: Math.max(0, Math.round(out.count)) });
  } catch (err) {
    console.error("Avis photo", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu lire la capture. Réessayez.") }, { status: 500 });
  }
}
