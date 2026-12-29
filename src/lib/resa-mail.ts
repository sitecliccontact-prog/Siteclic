import "server-only";
import { APP_URL, sendEmail } from "@/lib/email";
import { ownerReplyTo } from "@/lib/push";
import { resaLink } from "@/lib/resa-links";
import { euros, refundText } from "@/lib/site/pay-rule";
import { formatPhone } from "@/lib/site/phone-format";

/* E-mail envoyé au client quand le commerçant confirme ou refuse sa demande (jury n°6, 289, 291).
   Ajouts du 18/12 (jury-500) : n°123 lien « Annuler ma réservation », n°293 « Ajouter à mon agenda » et « Itinéraire »,
   n°295 petit mot du commerçant en cas de refus. */

export type CustomerResa = {
  id: string; name: string; email: string; day: string; time: string; people: number;
  kind?: string | null; service?: string | null; table_label?: string | null; duration?: number | null;
  pay_mode?: string | null; pay_amount?: number | null; pay_refund_hours?: number | null; pay_refunded?: number | null;
  slug?: string | null; siteName?: string | null;
  content?: { brand?: { name?: string }; contact?: { phone?: string; address?: string; email?: string } } | null;
};

const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** Lien Google Agenda (marche aussi sur iPhone dans le navigateur). Heure de Paris. */
function calendarUrl(title: string, day: string, time: string, minutes: number, place: string) {
  const start = `${day.replace(/-/g, "")}T${time.replace(":", "")}00`;
  const [h, m] = time.split(":").map(Number);
  const endMin = h * 60 + (m || 0) + minutes;
  const endDay = new Date(`${day}T12:00:00Z`);
  endDay.setUTCDate(endDay.getUTCDate() + Math.floor(endMin / 1440));
  const end = `${endDay.toISOString().slice(0, 10).replace(/-/g, "")}T${String(Math.floor((endMin % 1440) / 60)).padStart(2, "0")}${String(endMin % 60).padStart(2, "0")}00`;
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${start}/${end}`, ctz: "Europe/Paris", ...(place ? { location: place } : {}) });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export async function mailCustomer(r: CustomerResa, ok: boolean, note = ""): Promise<boolean> {
  const email = String(r.email ?? "");
  if (!email.includes("@")) return false;
  const brand = r.content?.brand?.name || r.siteName || "La maison";
  const phone = formatPhone(r.content?.contact?.phone ?? "");
  const address = r.content?.contact?.address ?? "";
  const d = new Date(`${r.day}T12:00:00Z`);
  const when = `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} à ${String(r.time).replace(":", "h")}`;
  const replyTo = await ownerReplyTo(r.slug ?? undefined, r.content?.contact?.email);
  const people = `${r.people} personne${r.people > 1 ? "s" : ""}`;
  // Jury n°289 : un rendez-vous (coiffeuse, institut…) n'est pas « une table pour 1 personne ».
  const rdv = r.kind === "rdv";
  const what = rdv
    ? `votre rendez-vous${r.service ? ` (${r.service})` : ""}, ${when}${r.table_label ? ` avec ${r.table_label}` : ""}`
    : `votre table pour ${people}, ${when}${r.table_label ? ` (table ${r.table_label})` : ""}`;
  const noun = rdv ? "rendez-vous" : "réservation";
  const first = String(r.name).split(" ")[0];
  const word = note.trim().slice(0, 300);
  if (ok) {
    const title = rdv ? `${r.service || "Rendez-vous"} chez ${brand}` : `Table chez ${brand} (${people})`;
    return sendEmail({
      to: email, replyTo, fromName: brand,
      subject: `Votre ${noun} chez ${brand} est confirmé${rdv ? "" : "e"}`,
      kicker: brand,
      title: `Votre ${noun} est confirmé${rdv ? "" : "e"}`,
      lines: [
        `Bonjour ${first},`,
        `${brand} confirme ${what}.`,
        r.pay_mode === "acompte" && r.pay_amount ? `Déjà payé : ${euros(r.pay_amount)}, à déduire de votre addition. ${refundText(r.pay_refund_hours ?? 24)}` : "",
        address ? `Adresse : ${address}` : "",
        phone ? `Un empêchement ? Annulez avec le bouton ci-dessous, ou prévenez ${brand} au ${phone}.` : `Un empêchement ? Annulez avec le bouton ci-dessous : la place pourra profiter à quelqu'un d'autre.`,
      ].filter(Boolean),
      links: [
        { label: "📅 Ajouter à mon agenda", url: calendarUrl(title, r.day, String(r.time), r.duration || (rdv ? 60 : 120), address) },
        ...(address ? [{ label: "📍 Itinéraire", url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` }] : []),
        { label: `Annuler mon ${noun}`, url: resaLink(r.id, "annulee") },
      ],
      footer: `Vous recevez cet e-mail car vous avez ${rdv ? "pris rendez-vous" : "réservé"} sur le site de ${brand}.`,
    });
  }
  return sendEmail({
    to: email, replyTo, fromName: brand,
    subject: `Votre demande de ${noun} chez ${brand}`,
    kicker: brand,
    title: "Désolé, ce n'est pas possible",
    lines: [
      `Bonjour ${first},`,
      rdv ? `${brand} ne peut pas vous recevoir ${when}.` : `${brand} ne peut pas vous accueillir ${when} pour ${people}.`,
      r.pay_refunded ? `Vous êtes remboursé en entier : ${euros(r.pay_refunded)} reviennent sur votre carte sous 5 à 10 jours.` : "",
      word ? `Le petit mot de ${brand} : « ${word} »` : "",
      phone ? `Pour trouver un autre moment, appelez le ${phone}, ou refaites une demande sur le site.` : "Refaites une demande pour un autre moment sur le site.",
    ].filter(Boolean),
    // Jury-500 n°294 (bonus) : un bouton pour redemander une autre date.
    ...(r.slug ? { cta: { label: "Choisir une autre date", url: `${APP_URL}/s/${r.slug}#${rdv ? "rendez-vous" : "reserver"}` } } : {}),
    footer: `Vous recevez cet e-mail car vous avez fait une demande sur le site de ${brand}.`,
  });
}
