"use client";

import { useEffect } from "react";

/* Jury-500 n°120 : sur Android, le bouton « Retour » fermait tout le site quand une fenêtre était ouverte
   (réservation, rendez-vous, commande, carte cadeau, assistant…). Ici, dès qu'une fenêtre s'ouvre, on ajoute
   une étape dans l'historique : « Retour » ferme d'abord la fenêtre, et le visiteur reste sur le site.
   Marche pour toutes les fenêtres du site sans toucher à chacune (elles ont role="dialog" et un bouton « Fermer »). */

const CLOSE = /^(Fermer|Close|Cerrar|Schließen|Chiudi)$/i;
const openDialogs = () => [...document.querySelectorAll<HTMLElement>('.site [role="dialog"]')].filter((d) => d.offsetParent !== null || d.getClientRects().length);

function closeTop() {
  const list = openDialogs();
  const top = list[list.length - 1];
  if (!top) return;
  const btn = [...top.querySelectorAll<HTMLButtonElement>("button[aria-label]")].find((b) => CLOSE.test(b.getAttribute("aria-label") ?? ""));
  if (btn) btn.click();
  else window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
}

export function BackCloses() {
  useEffect(() => {
    let pushed = false;
    let fromBack = false;
    const check = () => {
      const n = openDialogs().length;
      if (n > 0 && !pushed) {
        window.history.pushState({ ...(window.history.state ?? {}), siteclicDialog: true }, "", window.location.href);
        pushed = true;
      } else if (n === 0 && pushed) {
        pushed = false;
        // Fermée avec la croix : on retire l'étape ajoutée, sans quitter la page.
        if (!fromBack && window.history.state?.siteclicDialog) window.history.back();
        fromBack = false;
      }
    };
    const onPop = () => {
      if (!pushed) return;
      fromBack = true;
      closeTop();
      // Une autre fenêtre encore ouverte (ex. assistant sous une réservation) : on garde une étape pour elle.
      window.setTimeout(() => {
        if (openDialogs().length) { pushed = false; fromBack = false; check(); }
      }, 50);
    };
    // Jury-500 n°314 : sur ordinateur, Échap ferme toutes les fenêtres, et Tab reste à l'intérieur de la fenêtre ouverte.
    const onKey = (e: KeyboardEvent) => {
      if (!e.isTrusted) return;
      const list = openDialogs();
      const top = list[list.length - 1];
      if (!top) return;
      if (e.key === "Escape") {
        const btn = [...top.querySelectorAll<HTMLButtonElement>("button[aria-label]")].find((b) => CLOSE.test(b.getAttribute("aria-label") ?? ""));
        if (btn) { e.stopPropagation(); btn.click(); }
        return;
      }
      if (e.key !== "Tab") return;
      const items = [...top.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
        .filter((el) => el.offsetParent !== null || el.getClientRects().length);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = top.contains(document.activeElement);
      if (!inside || (e.shiftKey && document.activeElement === first)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const mo = new MutationObserver(check);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey, true);
    return () => { mo.disconnect(); window.removeEventListener("popstate", onPop); window.removeEventListener("keydown", onKey, true); };
  }, []);
  return null;
}
