/* Une seule façon de nommer une demande (table, rendez-vous, gâteau, séjour, devis…) : e-mails, SMS tout prêts et tableau.
   Jury 01/01 n°1 à 4 : un gâteau ou un devis n'est pas « une table pour 1 personne ». */

export type ResaLike = {
  kind?: string | null; service?: string | null; day: string; time: string; people: number;
  day_end?: string | null; created_at?: string | null; table_label?: string | null;
};

const NOUN: Record<string, { noun: string; my: string; fem: boolean }> = {
  rdv: { noun: "rendez-vous", my: "mon rendez-vous", fem: false },
  gateau: { noun: "commande de gâteau", my: "ma commande", fem: true },
  groupe: { noun: "demande de groupe", my: "ma demande", fem: true },
  sejour: { noun: "séjour", my: "mon séjour", fem: false },
  devis: { noun: "demande de devis", my: "ma demande", fem: true },
  abonnement: { noun: "abonnement", my: "mon abonnement", fem: false },
  entreprise: { noun: "commande d'entreprise", my: "ma commande", fem: true },
};
export const resaNoun = (kind?: string | null) => NOUN[kind ?? ""] ?? { noun: "réservation", my: "ma réservation", fem: true };

/** Demande envoyée par un formulaire particulier (gâteau, groupe, séjour, devis, abonnement, entreprise). */
export const isRequest = (kind?: string | null) => Boolean(kind && kind !== "rdv" && NOUN[kind]);
/** Aucune heure choisie : la base écrit « 00:00 ». */
export const noTime = (r: Pick<ResaLike, "kind" | "time">) => isRequest(r.kind) && r.time.startsWith("00:00");
/** Devis sans date souhaitée : la base écrit le jour de l'envoi. */
export const noDay = (r: ResaLike) => r.kind === "devis" && noTime(r) && Boolean(r.created_at) && r.day === String(r.created_at).slice(0, 10);

const longDay = (d: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

/** « votre commande de gâteau (8 parts · chocolat) pour le samedi 3 janvier à 11h00 ». */
export function resaWhat(r: ResaLike) {
  const at = noTime(r) ? "" : ` à ${r.time.slice(0, 5).replace(":", "h")}`;
  const day = longDay(r.day);
  const who = `pour ${r.people} personne${r.people > 1 ? "s" : ""}`;
  const svc = r.service ? ` (${r.service})` : "";
  switch (r.kind) {
    case "rdv": return `votre rendez-vous${svc} du ${day}${at}${r.table_label ? ` avec ${r.table_label}` : ""}`;
    case "sejour": return `votre séjour${svc} du ${day}${r.day_end ? ` au ${longDay(r.day_end)}` : ""} ${who}`;
    case "groupe": return `votre demande de groupe${svc} du ${day}${at} ${who}`;
    case "devis": return `votre demande de devis${svc}${noDay(r) ? "" : ` pour le ${day}${at}`}`;
    case "abonnement": return `votre abonnement${svc} à partir du ${day}`;
    case "gateau": case "entreprise": return `votre ${NOUN[r.kind].noun}${svc} pour le ${day}${at}`;
    case "session": case "evenement": return `votre réservation${r.service ? ` « ${r.service} »` : ""} du ${day}${at} ${who}`;
    default: return `votre réservation du ${day}${at} ${who}${r.table_label ? ` (table ${r.table_label})` : ""}`;
  }
}
