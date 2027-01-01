import { rememberError } from "@/lib/last-error";

/** Message d'erreur lisible pour le commerçant (jamais « Failed to fetch » en anglais). */
export function friendlyError(e: unknown, fallback: string, en = false) {
  const msg = e instanceof Error ? e.message : "";
  rememberError(msg || fallback);
  if (!msg) return fallback;
  if (/failed to fetch|load failed|networkerror|network request failed/i.test(msg)) {
    if (en) return "Your internet connection dropped. Please check it, then try again.";
    return "La connexion Internet a coupé. Vérifiez votre réseau (Wi-Fi ou 4G), puis réessayez.";
  }
  // Jury-500 n°100 et 211 : les codes techniques (« code 504 », « code BDD-… ») restent dans le journal, jamais à l'écran.
  return msg.replace(/\s*\((?:code|texte SQL|SQL)[^)]*\)/gi, "").trim() || fallback;
}

/** Erreur qui propose de voir les tarifs (limite de l'essai gratuit atteinte). */
export class NeedsOffer extends Error {}
