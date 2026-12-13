"use client";
import { useEffect } from "react";

/*
 * Appli Android (Google Play).
 * Google Play interdit de vendre des services numériques dans une appli sans passer par son propre paiement.
 * Dans l'appli, les achats SiteClic (formules, pass essai, packs, reliefs) sont donc coupés : ils restent possibles
 * sur le site internet, dans le navigateur. Les paiements des CLIENTS des commerçants (réservations, commandes,
 * cartes cadeaux) et le branchement Stripe du commerçant pour recevoir son argent ne sont pas concernés.
 *
 * L'appli s'ouvre sur …?app=android (voir android/app/build.gradle). Le repère est gardé dans sessionStorage :
 * il ne vaut que pour l'onglet de l'appli, jamais pour le Chrome normal du téléphone.
 */
const BLOCKED = ["/api/abonnement/paiement", "/api/abonnement/gerer", "/api/pass-essai", "/api/pack-modifs", "/api/pack-videos", "/api/relief/acheter"];
export const APP_PURCHASE_MESSAGE = "Cet achat n'est pas disponible dans l'appli.";

export function isAndroidApp() {
  try {
    return sessionStorage.getItem("sc_app") === "android";
  } catch {
    return false;
  }
}

export function AppMode() {
  useEffect(() => {
    try {
      const fromApp =
        new URLSearchParams(window.location.search).get("app") === "android" ||
        document.referrer.startsWith("android-app://fr.siteclic.app");
      if (fromApp) sessionStorage.setItem("sc_app", "android");
    } catch {}
    if (!isAndroidApp()) return;
    document.documentElement.dataset.app = "android";
    const w = window as Window & { __scFetch?: typeof fetch };
    if (w.__scFetch) return;
    const original = window.fetch.bind(window);
    w.__scFetch = original;
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
      const path = new URL(url, window.location.href).pathname;
      if (method === "POST" && BLOCKED.includes(path)) {
        return Promise.resolve(
          new Response(JSON.stringify({ error: APP_PURCHASE_MESSAGE }), { status: 403, headers: { "Content-Type": "application/json" } }),
        );
      }
      return original(input, init);
    };
  }, []);
  return null;
}
