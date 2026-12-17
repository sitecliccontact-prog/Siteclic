import { NextResponse } from "next/server";
import { z } from "zod";
import { ask, explainError } from "@/lib/site/generate";
import { supabaseUrl } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { isTeam } from "@/lib/team";
import { checkEmail } from "@/lib/email";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Petit diagnostic : dit seulement si les réglages sont présents (jamais leur valeur).
 *  Avec ?test=ia (connecté), fait un tout petit essai avec l'IA. */
export async function GET(request: Request) {
  const base = {
    environnement: process.env.VERCEL_ENV ?? "local",
    branche: process.env.VERCEL_GIT_COMMIT_REF ?? null,
    cleIA: Boolean(process.env.ANTHROPIC_API_KEY),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    voixNaturelle: Boolean(process.env.OPENAI_API_KEY),
    // Clé serveur Supabase (anti-abus, jury n°5) : doit être true AVANT de lancer le SQL 30.
    cleServeur: Boolean(process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY),
    limitesIA: await limitsReady(),
    videosEtAide: await videosReady(),
    antiAbus: await antiAbusReady(),
    emailsSiteClic: await checkEmail(),
  };
  if (new URL(request.url).searchParams.get("test") !== "ia") return NextResponse.json(base);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ...base, testIA: "Connectez-vous d'abord à SiteClic." });
  // Chaque essai coûte un peu de crédit IA : réservé au compte propriétaire.
  if (!isTeam(user)) return NextResponse.json({ ...base, testIA: "Réservé au compte SiteClic." });
  const start = Date.now();
  try {
    const r = await ask(z.object({ ok: z.boolean() }), "Réponds simplement.", "Réponds ok = true.");
    return NextResponse.json({ ...base, testIA: r.ok ? "OK" : "réponse inattendue", secondes: Math.round((Date.now() - start) / 1000) });
  } catch (err) {
    console.error("Test IA échoué", err);
    return NextResponse.json({ ...base, testIA: explainError(err, "Échec"), secondes: Math.round((Date.now() - start) / 1000) });
  }
}

/** Le texte SQL des limites IA (supabase/05-limites-ia.sql) a-t-il été lancé ? */
async function limitsReady() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("ai_use_counts", { p_kind: "creation" });
    // Sans être connecté, la fonction existe mais refuse l'accès (42501) : c'est bon signe.
    if (!error || error.code === "42501") return "OK";
    if (error.code === "PGRST202" || error.code === "42883") return "PAS ENCORE FAIT";
    return `inconnu (${error.code})`;
  } catch {
    return "inconnu";
  }
}

/** Le texte SQL 08 (vidéos + limites) a-t-il été lancé ? On regarde si le dossier « videos » existe. */
async function videosReady() {
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/public/videos/verification.mp4`, { cache: "no-store" });
    const text = await res.text();
    if (/bucket not found/i.test(text)) return "PAS ENCORE FAIT";
    return "OK";
  } catch {
    return "inconnu";
  }
}

/** Le texte SQL 14 (anti-abus + statistiques) a-t-il été lancé ? */
async function antiAbusReady() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("app_settings_get");
    return error ? "PAS ENCORE FAIT" : "OK";
  } catch {
    return "inconnu";
  }
}
