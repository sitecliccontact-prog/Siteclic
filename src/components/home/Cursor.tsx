/** Le curseur du logo SiteClic, avec son point orange. */
export function Cursor({ className = "", dot = true }: { className?: string; dot?: boolean }) {
  return (
    <svg viewBox="0 0 34 34" className={className} aria-hidden="true">
      <path d="M4 5 L4 31 L11 24.5 L16 35 L21 32.6 L16 22.2 L25 21.6 Z" fill="#f5f4f0" stroke="#0b0b0d" strokeWidth="1.6" strokeLinejoin="round" transform="scale(.92)" />
      {dot && <circle cx="26" cy="6" r="5" fill="#ff5b1f" />}
    </svg>
  );
}
