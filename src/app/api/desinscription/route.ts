import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { optoutValid } from "@/lib/optout";
import { allow, HOUR, visitorKey } from "@/lib/rate";
import { serverKey } from "@/lib/push";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

/** Certaines messageries ouvrent le lien au lieu de l'envoyer : on montre la page de désinscription. */
export async function GET(request: Request) {
  return NextResponse.redirect(new URL(`/desinscription${new URL(request.url).search}`, request.url), 303);
}

/** Jury-500 n°290 : désinscription en 1 clic des e-mails d'un commerce (anniversaire, relance, rappels). */
export async function POST(request: Request) {
  const f = await request.formData().catch(() => null);
  const q = new URL(request.url).searchParams;
  // Bouton « Se désabonner » de Gmail (jury 29/12 n°50) : tout est dans l'adresse signée, réponse simple attendue.
  const oneClick = f?.get("List-Unsubscribe") === "One-Click";
  const get = (k: string) => String((oneClick ? q.get(k) : f?.get(k)) ?? "");
  const e = get("e"), s = get("s"), t = get("t");
  if (oneClick && !optoutValid(e, s, t)) return new NextResponse(null, { status: 400 });
  const back = (ok: string) => NextResponse.redirect(new URL(`/desinscription?fait=${ok}&s=${encodeURIComponent(s)}`, request.url), 303);
  // Lien signé (e-mails automatiques) ou adresse écrite à la main (lettre d'info envoyée par le commerçant), avec une limite anti-abus.
  if (!s || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return back("lien");
  if (!optoutValid(e, s, t) && !(await allow(`desinscription:${visitorKey(request)}`, 10, HOUR))) return back("erreur");
  const db = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { error } = await db.rpc("email_optout_add", { p_key: serverKey(), p_email: e, p_slug: s });
  if (error) {
    console.error("Désinscription", error);
    return oneClick ? new NextResponse(null, { status: 503 }) : back("erreur");
  }
  if (oneClick) return new NextResponse(null, { status: 200 });
  return back("oui");
}
