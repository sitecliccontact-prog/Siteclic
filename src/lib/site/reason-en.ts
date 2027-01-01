/* Jury 01/01 n°20 et 21 : la vraie raison d'un refus, en anglais, pour les visiteurs étrangers.
   Nos réponses sont en français : on reconnaît la phrase et on la traduit. Inconnue → phrase de secours. */

const RULES: [RegExp, string | ((m: RegExpExecArray) => string)][] = [
  [/Il ne reste que (\d+) place/i, (m) => `Only ${m[1]} place${m[1] === "1" ? "" : "s"} left.`],
  [/table vient d'être réservée/i, "That table has just been booked. Please choose another one."],
  [/créneau vient d'être pris|créneau n'est plus disponible/i, "That time has just been taken. Please choose another one."],
  [/groupes de plus de (\d+)/i, (m) => `For groups of more than ${m[1]}, please call us.`],
  [/complet|plus de place|plus que \d+ place/i, "We're fully booked at that time. Please choose another time or day."],
  [/trop tard : la dernière réservation de ce service est à ([\dh]+)/i, (m) => `That's too late: last booking is at ${m[1].replace(/^(\d+)h(\d*)$/, (_, h, mm) => `${h}:${mm || "00"}`)}.`],
  [/fermés? (à cette heure|ce |le )|fermés ce|nous sommes ouverts/i, "We're closed at that time. Please choose another time or day."],
  [/pas de (rendez-vous|commande|réservation) ce jour-là/i, "We're closed that day. Please choose another day."],
  [/carte a changé|ont changé/i, "The menu has just changed. Please reload the page."],
  [/adresse de livraison/i, "Please enter your full delivery address."],
  [/événement est déjà passé|n'est plus proposé/i, "This event is no longer available."],
  [/Trop d'essais/i, "Too many attempts. Please try again in an hour, or call us."],
  [/Vérifiez la date/i, "Please check the date, the time and your phone number."],
  [/Vérifiez votre|Indiquez votre/i, "Please check your name and phone number."],
];

export function reasonEn(fr: unknown, fallback: string) {
  const text = typeof fr === "string" ? fr : "";
  for (const [re, en] of RULES) {
    const m = re.exec(text);
    if (m) return typeof en === "string" ? en : en(m);
  }
  return fallback;
}
