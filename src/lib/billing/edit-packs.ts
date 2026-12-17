import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { billingEnabled, getOrCreateCustomer, stripe } from "@/lib/billing/stripe";
import { EDIT_PACKS, VIDEO_PACKS } from "@/lib/pricing";

/* Packs de modifications par l'IA (08/12). Rien à stocker chez nous : les achats sont relus chez Stripe
   (paiements réussis avec metadata.kind = "pack_modifs"), donc impossibles à falsifier. Pas de texte SQL à exécuter. */

/** Nombre total de modifications par l'IA achetées en packs (0 tant que Stripe n'est pas branché). */
export async function boughtEdits(supabase: SupabaseClient, user: User): Promise<number> {
  return bought(supabase, user, "pack_modifs", (id) => EDIT_PACKS.find((p) => p.id === id)?.edits ?? 0);
}

/** Crédits de vidéos IA (Mode cinéma) achetés en packs. */
export async function boughtVideoCredits(supabase: SupabaseClient, user: User): Promise<number> {
  return bought(supabase, user, "pack_videos", (id) => VIDEO_PACKS.find((p) => p.id === id)?.credits ?? 0);
}

async function bought(supabase: SupabaseClient, user: User, kind: string, amount: (pack: string | undefined) => number): Promise<number> {
  if (!billingEnabled()) return 0;
  const customer = await getOrCreateCustomer(supabase, user);
  let total = 0;
  let starting_after: string | undefined;
  for (let page = 0; page < 10; page++) {
    const list = await stripe().checkout.sessions.list({ customer, limit: 100, starting_after });
    for (const s of list.data) {
      if (s.metadata?.kind !== kind || s.payment_status !== "paid") continue;
      // Grand pack pris en plusieurs tranches (qty), sinon 1.
      total += amount(s.metadata?.pack) * Math.max(1, Math.floor(Number(s.metadata?.qty) || 1));
    }
    if (!list.has_more || !list.data.length) break;
    starting_after = list.data[list.data.length - 1].id;
  }
  return total;
}
