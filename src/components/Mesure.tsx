"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isAndroidApp } from "@/components/AppMode";
import { cleanEvent, isMeasured } from "@/lib/mesure";

/*
 * Mesure de fréquentation des pages publiques de SiteClic (PostHog, serveurs dans l'Union européenne).
 * Sans cookie, sans profil, sans enregistrement d'écran. Jamais sur les sites des commerçants, ni dans le tableau de bord,
 * ni dans l'appli Android. Sans la variable NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN, rien n'est chargé.
 */
const TOKEN = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";
let started = false;

export function Mesure() {
  const path = usePathname();
  useEffect(() => {
    if (started || !TOKEN || isAndroidApp() || !isMeasured(window.location.hostname, path)) return;
    started = true;
    import("posthog-js")
      .then(({ default: posthog }) =>
        posthog.init(TOKEN, {
          api_host: HOST,
          defaults: "2026-08-30",
          cookieless_mode: "always",
          person_profiles: "never",
          mask_personal_data_properties: true,
          disable_session_recording: true,
          disable_surveys: true,
          capture_heatmaps: false,
          capture_exceptions: false,
          advanced_disable_flags: true,
          disable_external_dependency_loading: true,
          before_send: (event) => (event && isMeasured(window.location.hostname, window.location.pathname) ? cleanEvent(event) : null),
        }),
      )
      .catch(() => {
        started = false; // bloqueur de publicité ou réseau coupé : le site marche sans la mesure
      });
  }, [path]);
  return null;
}
