/* Jury-500 n°161 : le numéro s'affiche toujours bien, quelle que soit la façon dont il a été tapé
   (« 0494123456 » ou « 04.94.12.34.56 » → « 04 94 12 34 56 »). Un numéro non reconnu reste tel quel. */
export function formatPhone(raw: string | undefined | null): string {
  const p = (raw ?? "").trim();
  if (!p) return "";
  const digits = p.replace(/[^\d+]/g, "");
  const pairs = (s: string) => s.replace(/(\d{2})(?=\d)/g, "$1 ");
  if (/^0\d{9}$/.test(digits)) return pairs(digits);
  const fr = digits.match(/^(?:\+33|0033)(\d{9})$/);
  if (fr) return `+33 ${fr[1][0]} ${pairs(fr[1].slice(1))}`;
  return p;
}
