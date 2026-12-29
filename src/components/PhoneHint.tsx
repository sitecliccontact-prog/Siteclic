/* Numéro du commerce : petit avertissement s'il manque un chiffre (sans bloquer : un numéro étranger ou court reste possible). */
export function PhoneHint({ value }: { value: string }) {
  const d = value.replace(/\(0\)/, "").replace(/[^\d+]/g, "");
  if (!d || /^(\+|00)(?!33)/.test(d) || /^0[1-9]\d{8}$/.test(d) || /^(\+33|0033)0?[1-9]\d{8}$/.test(d)) return null;
  return <span role="status" className="mt-1.5 block text-xs text-amber-300">Vérifiez ce numéro : il faut 10 chiffres, sinon vos clients ne pourront pas vous appeler.</span>;
}
