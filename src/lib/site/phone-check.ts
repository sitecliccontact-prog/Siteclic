/* Jury 29/12 n°7 : un vrai numéro de téléphone, pas seulement 6 caractères.
   Français : 10 chiffres commençant par 0 (ou +33 et 9 chiffres). Étranger : « + » ou « 00 », 8 à 15 chiffres. */
export function realPhone(raw: string): boolean {
  const p = raw.trim();
  if (/[a-z]/i.test(p)) return false;
  const d = p.replace(/\(0\)/, "").replace(/[^\d+]/g, "");
  if (/^(?:\+33|0033)/.test(d)) return /^(?:\+33|0033)0?[1-9]\d{8}$/.test(d);
  if (/^(?:\+|00)/.test(d)) return /^(?:\+|00)\d{8,15}$/.test(d);
  if (d.startsWith("0")) return /^0[1-9]\d{8}$/.test(d);
  return /^\d{8,15}$/.test(d); // numéro étranger écrit sans indicatif
}
