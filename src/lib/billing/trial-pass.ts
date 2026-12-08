import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { billingEnabled, getOrCreateCustomer, stripe } from "@/lib/billing/stripe";

/* Pass essai à 1 € (1 site + 3 modifications par l'IA).
   Il remplace l'essai gratuit dès que le paiement Stripe est ouvert (clé STRIPE_SECRET_KEY dans Vercel).
   Tant que Stripe n'est pas branché, rien ne change : l'essai gratuit actuel continue. */

/** Vrai quand l'essai se fait avec le pass à 1 € (et plus gratuitement). */
export function trialPassMode() {
  return billingEnabled();
}

export type TrialPass = { passes: number; since: string | null };

/** Passes achetés, relus chez Stripe (impossible à falsifier). « since » = date du premier achat :
    seules les utilisations de l'IA faites après comptent sur le pass. */
export async function trialPass(supabase: SupabaseClient, user: User): Promise<TrialPass> {
  if (!trialPassMode()) return { passes: 0, since: null };
  const customer = await getOrCreateCustomer(supabase, user);
  const sessions = await stripe().checkout.sessions.list({ customer, limit: 100 });
  const paid = sessions.data.filter((s) => s.metadata?.kind === "pass_essai" && s.payment_status === "paid");
  if (!paid.length) return { passes: 0, since: null };
  const first = Math.min(...paid.map((s) => s.created));
  return { passes: paid.length, since: new Date(first * 1000).toISOString() };
}
