/** Jury 29/12 n°4 : œil de 48 px pour voir ou cacher le mot de passe. */
export function EyeButton({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-label="Afficher le mot de passe" aria-pressed={shown}
      className="absolute inset-y-0 right-1 my-auto grid h-12 w-12 place-items-center rounded-full text-ink/70 transition hover:text-ink">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
        <circle cx="12" cy="12" r="3" />
        {shown && <path d="M4 4l16 16" />}
      </svg>
    </button>
  );
}
