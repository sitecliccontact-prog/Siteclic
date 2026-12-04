"use client";

import { useEffect, useState } from "react";

/* Retour de Netlify après « Authorize » : le code arrive dans l'adresse (après #). On le garde le temps
   de revenir sur la page « Héberger mon site moi-même », qui termine l'envoi du site. */
export default function NetlifyReturn() {
  const [msg, setMsg] = useState("Connexion à votre compte Netlify…");
  useEffect(() => {
    const p = new URLSearchParams(window.location.hash.slice(1));
    const token = p.get("access_token") ?? "";
    const state = p.get("state") ?? "";
    let expected = "";
    try { expected = localStorage.getItem("netlify:state") ?? ""; localStorage.removeItem("netlify:state"); } catch {}
    history.replaceState(null, "", window.location.pathname);
    const site = state.split(".")[0];
    if (!token || !state || state !== expected || !site) {
      setMsg("La connexion n'a pas abouti. Revenez sur SiteClic et réessayez, ou utilisez le code à coller.");
      return;
    }
    try { sessionStorage.setItem(`netlify:${site}`, token); } catch {}
    window.location.replace(`/tableau-de-bord/sites/${site}/heberger`);
  }, []);
  return (
    <main className="grid min-h-dvh place-items-center bg-[#0b0b0d] px-6 text-center text-[#f5f4f0]">
      <p className="max-w-sm text-white/70">{msg}</p>
    </main>
  );
}
