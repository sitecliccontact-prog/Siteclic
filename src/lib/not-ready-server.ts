import "server-only";
import { NextResponse } from "next/server";
import { logIncident } from "@/lib/incidents";
import { NOT_READY } from "@/lib/not-ready";

/** Option pas encore activée côté base : message simple au commerçant, et l'équipe est prévenue (journal des erreurs). */
export async function notReadyResponse(what: string, status = 503) {
  await logIncident({ source: "serveur", message: `Option pas encore activée : ${what}` });
  return NextResponse.json({ error: NOT_READY }, { status });
}
