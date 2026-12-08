import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { hasTrialPass, PASS_NONE } from "@/lib/site/limits";
import { getSubscription, SUBSCRIPTION_REQUIRED } from "./stripe";

/** Renvoie une réponse « abonnement requis » si le compte n'est pas abonné, sinon null.
    Avec « supabase » : un pass essai à 1 € acheté suffit aussi (création et modifications par l'IA). */
export async function requireSubscription(user: User, supabase?: SupabaseClient) {
  try {
    const sub = await getSubscription(user);
    if (sub.active) return null;
    if (supabase) {
      if (await hasTrialPass(supabase, user)) return null;
      return NextResponse.json({ error: PASS_NONE.message, needsSubscription: true, pass: true }, { status: 402 });
    }
    return NextResponse.json(SUBSCRIPTION_REQUIRED, { status: 402 });
  } catch (err) {
    console.error("Vérification de l'abonnement impossible", err);
    return NextResponse.json({ error: "Impossible de vérifier votre abonnement. Réessayez dans un instant." }, { status: 503 });
  }
}
