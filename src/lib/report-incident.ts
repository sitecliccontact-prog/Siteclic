/** Envoie un détail technique dans le journal des erreurs de SiteClic (jamais montré au client). */
export function reportIncident(message: string) {
  try {
    void fetch("/api/incident", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: message.slice(0, 400), path: window.location.pathname.slice(0, 200) }),
    }).catch(() => null);
  } catch {
    /* rien */
  }
}
