import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { parseStoredContent } from "@/lib/site/schema";
import { smallAiBlocked } from "@/lib/site/small-ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/* Demande de devis reçue : l'IA prépare un brouillon de devis (lignes + réponse au client) que l'artisan corrige.
   Inclus dans l'option Devis (Sonnet, ≈ 1 centime). Les prix viennent de la carte de l'artisan s'il en a, sinon « à chiffrer ». */

const Body = z.object({ reservation: z.string().uuid() });
const Out = z.object({
  lines: z.array(z.object({ label: z.string(), qty: z.string(), price: z.string().describe("Prix tiré de la carte de l'artisan, sinon « à chiffrer »") })),
  message: z.string().describe("Message court et professionnel au client, qui accompagne le devis et propose de passer voir"),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Demande introuvable." }, { status: 400 });
  const [{ data: row }, { data: req }] = await Promise.all([
    supabase.from("sites").select("content").eq("id", id).maybeSingle(),
    supabase.from("reservations").select("name, service, message, kind").eq("id", parsed.data.reservation).eq("site_id", id).maybeSingle(),
  ]);
  const c = parseStoredContent(row?.content);
  if (!c || !req || req.kind !== "devis") return NextResponse.json({ error: "Demande introuvable." }, { status: 404 });
  const blocked = await smallAiBlocked(supabase, user, "devis");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });
  try {
    const out = await ask(
      Out,
      `Tu aides « ${c.brand.name} » (${c.hero.eyebrow}) à préparer un devis. Lignes claires et réalistes pour ce type de travaux. N'invente jamais de prix : utilise uniquement ceux de la carte de l'artisan, sinon écris « à chiffrer ». Message au client : vouvoiement, 3 phrases maximum, signé ${c.brand.name}.`,
      `<carte_et_prix>${JSON.stringify(c.offer.categories)}</carte_et_prix>\n<demande client="${String(req.name).replace(/"/g, "")}" type="${String(req.service).replace(/"/g, "")}">${req.message}</demande>`,
      "low",
      "eco",
    );
    return NextResponse.json(out);
  } catch (err) {
    console.error("Devis IA", err);
    return NextResponse.json({ error: explainError(err, "L'IA n'a pas pu préparer le devis. Réessayez.") }, { status: 500 });
  }
}
