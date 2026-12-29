import { useEffect, useRef, useState } from "react";

/* Jury 29/12 (2e passe) n°34 : 5 secondes pour revenir en arrière avant l'envoi.
   Si on quitte la page avant la fin, l'action part quand même tout de suite (elle n'est jamais perdue). */
export function useUndoable(ms = 5000) {
  const [waiting, setWaiting] = useState(false);
  const run = useRef<(() => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fire = useRef(() => {
    if (timer.current) clearTimeout(timer.current);
    const f = run.current;
    run.current = null;
    if (!f) return;
    setWaiting(false);
    f();
  }).current;

  useEffect(() => {
    const hidden = () => { if (document.visibilityState === "hidden") fire(); };
    window.addEventListener("pagehide", fire);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", fire);
      document.removeEventListener("visibilitychange", hidden);
      fire();
    };
  }, [fire]);

  return {
    waiting,
    start(f: () => void) { run.current = f; setWaiting(true); timer.current = setTimeout(fire, ms); },
    cancel() { if (timer.current) clearTimeout(timer.current); run.current = null; setWaiting(false); },
  };
}
