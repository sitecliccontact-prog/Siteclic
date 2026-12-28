"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb); };
}

/** Plus d'Internet : on prévient tout de suite, avant que le commerçant touche un bouton qui ne marchera pas. */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex justify-center px-4">
      {!online && (
        <p className="rise rounded-2xl border border-amber-400/40 bg-[#241c0c] px-4 py-3 text-center text-sm text-amber-100 shadow-2xl">
          <b className="font-semibold">Pas d&apos;Internet.</b> Vos changements ne partiront pas tant que la connexion n&apos;est pas revenue.
        </p>
      )}
    </div>
  );
}
