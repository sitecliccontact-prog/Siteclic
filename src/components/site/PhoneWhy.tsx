import { tr, type Lang } from "@/lib/site/i18n";

/** Sous la case « Téléphone » : pourquoi on le demande (jury 29/12, 2e passe). */
export function PhoneWhy({ lang }: { lang?: string }) {
  return <small style={{ display: "block", marginTop: 6, fontSize: 12, lineHeight: 1.35, color: "var(--muted)" }}>{tr(lang as Lang | undefined, "Pour vous joindre si besoin")}</small>;
}
