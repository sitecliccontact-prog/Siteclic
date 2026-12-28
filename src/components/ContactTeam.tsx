/* « Écrire à l'équipe » : une vraie adresse e-mail, pour rassurer les commerçants qui ne veulent pas seulement une aide IA. */

export const CONTACT_EMAIL = "siteclic.contact@gmail.com";

export function contactHref(subject = "Besoin d'aide avec SiteClic") {
  const body = "Bonjour,\n\nVoici mon souci :\n\n\n(Le nom de mon site / de mon commerce : )\n";
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Carte « Une question ? Écrivez-nous » (espace commerçant, thème clair/sombre selon la page). */
export function ContactTeamCard({ dark = false }: { dark?: boolean }) {
  return (
    <a href={contactHref()}
      className={`group flex items-center gap-4 rounded-3xl border p-5 transition hover:-translate-y-0.5 ${dark ? "border-white/10 bg-white/[.04] text-[#f5f4f0]" : "border-line bg-card/80 backdrop-blur"}`}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-clic text-onclic" style={{ backgroundColor: "#ff5b1f" }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Un problème ? Envoyez-nous un message</span>
        <span className={`mt-0.5 block text-sm ${dark ? "text-white/60" : "text-muted"}`}>
          Nous répondrons le plus rapidement possible. <span className="inline-block max-w-full break-words underline underline-offset-4">{CONTACT_EMAIL}</span>
        </span>
      </span>
      <span className="text-clic transition group-hover:translate-x-0.5" style={{ color: "#ff5b1f" }} aria-hidden>→</span>
    </a>
  );
}
