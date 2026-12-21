/* Garde en mémoire (dans l'onglet) la dernière erreur vue par le commerçant,
   pour la joindre automatiquement à « Signaler un problème ». */

const KEY = "siteclic-last-error";

export function rememberError(message: string) {
  if (typeof window === "undefined" || !message) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ message: message.slice(0, 400), page: location.pathname, at: new Date().toISOString() }));
  } catch {
    /* stockage plein ou bloqué */
  }
}

export function lastError(): string {
  if (typeof window === "undefined") return "";
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || "null") as { message: string; page: string; at: string } | null;
    if (!v) return "";
    const time = new Date(v.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return `${v.message} (page ${v.page}, à ${time})`;
  } catch {
    return "";
  }
}
