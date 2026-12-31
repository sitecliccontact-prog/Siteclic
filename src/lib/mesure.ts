/** Pages publiques de SiteClic dont la fréquentation est mesurée. Toutes les autres sont ignorées. */
const PUBLIC_PAGES = /^\/(?:|connexion|inscription|mot-de-passe-oublie|abonnement|heberger|guide\/hebergement|exemples\/[^/]+|cgv|confidentialite|mentions-legales)\/?$/;

/** Vrai seulement sur l'adresse de SiteClic (jamais sur le nom de domaine d'un commerçant) et sur une page publique. */
export function isMeasured(hostname: string, path: string) {
  return (hostname === "localhost" || hostname.includes("siteclic")) && PUBLIC_PAGES.test(path);
}

/** Enlève d'une adresse tout ce qui suit « ? » ou « # », sauf la provenance des campagnes (utm_…). */
export function cleanUrl(value: string) {
  try {
    const url = new URL(value);
    const kept = new URLSearchParams([...url.searchParams].filter(([name]) => name.startsWith("utm_")));
    return `${url.origin}${url.pathname}${kept.size ? `?${kept}` : ""}`;
  } catch {
    return value;
  }
}

/** Nettoie un événement avant l'envoi : adresses sans paramètres, et aucune trace des pages privées. */
export function cleanEvent<T extends { properties?: Record<string, unknown> }>(event: T): T {
  const properties: Record<string, unknown> = {};
  const previous = event.properties?.$prev_pageview_pathname;
  const hidePrevious = typeof previous === "string" && !PUBLIC_PAGES.test(previous);
  for (const [name, value] of Object.entries(event.properties ?? {})) {
    if (hidePrevious && name.startsWith("$prev_pageview")) continue;
    properties[name] = typeof value === "string" && /^https?:\/\//.test(value) ? cleanUrl(value) : value;
  }
  return { ...event, properties };
}
