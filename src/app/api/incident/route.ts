import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { allow, HOUR, visitorKey } from "@/lib/rate";
import { logIncident } from "@/lib/incidents";

/* Écran d'erreur affiché à un commerçant ou à un visiteur : on le note dans le journal (texte SQL 29).
   Pas d'alerte e-mail pour les visiteurs non connectés (pour éviter qu'on puisse inonder la boîte de faux messages). */

export const dynamic = "force-dynamic";

const Body = z.object({ message: z.string().max(400), path: z.string().max(200).default(""), digest: z.string().max(60).default("") });

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  // Jury 29/12 n°10 : quelques messages par heure et par visiteur, pas plus.
  if (!(await allow(`incident:${visitorKey(request)}`, 10, HOUR))) return NextResponse.json({ ok: true });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  await logIncident({
    source: "ecran",
    message: parsed.data.message || "Écran d'erreur",
    path: parsed.data.path.replace(/\/voir\/[^/?#]+/, "/voir/…"),
    detail: `${parsed.data.digest ? `code ${parsed.data.digest} · ` : ""}${user ? "commerçant connecté" : "visiteur"} · ${request.headers.get("user-agent")?.slice(0, 160) ?? ""}`,
  }, { alert: Boolean(user) });
  return NextResponse.json({ ok: true });
}
