/* Vérifie qu'un numéro de téléphone a une forme possible (France ou étranger).
   On ne peut pas savoir s'il est vraiment attribué, mais on refuse ceux qui ont trop ou pas assez de chiffres. */

export type PhoneCheck = { ok: true; phone: string } | { ok: false; why: string };

export function checkPhone(raw: string): PhoneCheck {
  const plus = raw.trim().startsWith("+");
  let d = raw.replace(/\D/g, "");
  if (!plus && d.startsWith("00")) d = d.slice(2);
  const intl = plus || raw.trim().startsWith("00");
  // France : 0X XX XX XX XX (10 chiffres) ou +33 X XX XX XX XX.
  if (!intl) {
    if (!d.startsWith("0")) return { ok: false, why: "Un numéro français commence par 0 et a 10 chiffres." };
    if (d.length !== 10) return { ok: false, why: `Ce numéro a ${d.length} chiffres au lieu de 10 : il n'existe pas.` };
    if (d[1] === "0") return { ok: false, why: "Ce numéro n'existe pas (il ne peut pas commencer par 00)." };
    if (/^0(\d)\1{8}$/.test(d)) return { ok: false, why: "Ce numéro n'a pas l'air réel (tous les chiffres pareils)." };
    return { ok: true, phone: d.replace(/(\d{2})(?=\d)/g, "$1 ").trim() };
  }
  if (d.startsWith("33")) {
    const rest = d.slice(2).replace(/^0/, "");
    if (rest.length !== 9) return { ok: false, why: "Un numéro français en +33 a 9 chiffres après le 33 : celui-ci n'existe pas." };
    return { ok: true, phone: `+33 ${rest}` };
  }
  if (d.length < 8 || d.length > 15) return { ok: false, why: "Ce numéro étranger n'a pas le bon nombre de chiffres." };
  return { ok: true, phone: `+${d}` };
}
