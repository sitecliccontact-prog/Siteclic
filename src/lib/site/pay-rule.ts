import type { SiteContent } from "./schema";

/* Règle « Faire payer la réservation » d'un commerce (affichage et serveur). */

/** Annulation remboursée jusqu'à … heures avant, si le commerçant n'a rien réglé. */
export const REFUND_HOURS = 24;
/** Valeur de refundHours : l'argent n'est jamais rendu quand c'est le client qui annule. */
export const NO_REFUND = -1;

export type PayRule = { mode: "empreinte" | "acompte"; perPerson: number; refundHours: number };

/** La règle active, ou null. preview : dans l'éditeur, on la montre même si le compte bancaire n'est pas encore relié. */
export function payRule(c: SiteContent, preview = false): PayRule | null {
  const p = c.booking?.pay;
  if (!p || p.mode === "aucun" || p.perPerson <= 0 || (!p.account && !preview)) return null;
  return { mode: p.mode, perPerson: p.perPerson, refundHours: p.refundHours ?? REFUND_HOURS };
}

/** Le client peut-il encore annuler et être remboursé ? (jour et heure de la réservation, heure de Paris) */
export function refundable(day: string, time: string, hours: number, now = new Date()) {
  if (hours < 0) return false;
  const paris = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" }).format(now);
  const wall = (s: string) => Date.parse(`${s.replace(" ", "T")}:00Z`);
  return wall(`${day} ${time}`) - wall(paris) >= hours * 3_600_000;
}

export const euros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;

/** Phrase claire sur l'annulation (site, page de paiement, e-mails). */
export function refundText(hours: number) {
  if (hours < 0) return "Cette somme n'est pas remboursée si vous annulez.";
  if (hours === 0) return "Remboursé si vous annulez avant l'heure de la réservation.";
  return `Remboursé si vous annulez au moins ${hours} h avant.`;
}
