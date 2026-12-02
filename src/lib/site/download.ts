import "server-only";
import type { User } from "@supabase/supabase-js";
import { billingEnabled, getSubscription } from "@/lib/billing/stripe";
import { isTeam } from "@/lib/team";

/** « Télécharger mon site » : pour tout client qui a payé, même si son hébergement est arrêté
    (promesse des CGV : le client peut récupérer son site à tout moment).
    L'aperçu gratuit, lui, n'est pas téléchargeable. */
export async function canDownload(user: User) {
  if (isTeam(user)) return true;
  if (!billingEnabled()) return false;
  const sub = await getSubscription(user).catch(() => null);
  return Boolean(sub?.status); // a déjà payé au moins une fois (actif, arrêté ou en retard)
}

export const DOWNLOAD_REFUSED = "Le téléchargement est disponible une fois votre site payé. L'aperçu gratuit ne se télécharge pas.";
