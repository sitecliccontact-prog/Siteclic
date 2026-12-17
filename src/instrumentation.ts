/* Toute erreur imprévue du serveur (page ou API qui plante) est notée dans le journal des erreurs
   (texte SQL 29), avec une alerte e-mail au propriétaire si elle se répète. */

export async function register() {}

export async function onRequestError(
  err: unknown,
  request: { path: string; method: string },
  context: { routePath?: string; routeType?: string },
) {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { logServerError } = await import("./instrumentation-node");
    await logServerError(err, request, context);
  }
}
