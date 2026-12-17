import { logIncident } from "./lib/incidents";

/** Partie « serveur Node » de instrumentation.ts (jamais chargée dans le runtime edge). */
export async function logServerError(err: unknown, request: { path: string; method: string }, context: { routePath?: string }) {
  try {
    const e = err as { message?: string; stack?: string; digest?: string } | null;
    await logIncident({
      source: "serveur",
      message: String(e?.message ?? err).slice(0, 300) || "Erreur inconnue",
      path: `${request.method} ${context.routePath ?? request.path}`,
      detail: `${e?.digest ? `code ${e.digest}\n` : ""}${String(e?.stack ?? "").slice(0, 1800)}`,
    });
  } catch {
    /* rien */
  }
}
