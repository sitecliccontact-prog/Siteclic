/** Connexion lente : une attente douce plutôt qu'une page blanche (jury 29/12 n°47). N'apparaît qu'après un court instant. */
export default function Loading() {
  return (
    <div role="status" aria-label="Chargement…" className="grid min-h-dvh place-items-center bg-[#0b0b0d]">
      <style>{"@keyframes sl-in{to{opacity:1}}"}</style>
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-white/80" style={{ opacity: 0, animation: "sl-in .3s .35s forwards, spin 1s linear infinite" }} />
    </div>
  );
}
