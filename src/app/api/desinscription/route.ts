import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { optoutValid } from "@/lib/optout";
import { serverKey } from "@/lib/push";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

/** Jury-500 n°290 : désinscription en 1 clic des e-mails d'un commerce (anniversaire, relance, rappels). */
export async function POST(request: Request) {
  const f = await request.formData().catch(() => null);
  const e = String(f?.get("e") ?? ""), s = String(f?.get("s") ?? ""), t = String(f?.get("t") ?? "");
  const back = (ok: string) => NextResponse.redirect(new URL(`/desinscription?fait=${ok}&s=${encodeURIComponent(s)}`, request.url), 303);
  if (!optoutValid(e, s, t)) return back("lien");
  const db = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { error } = await db.rpc("email_optout_add", { p_key: serverKey(), p_email: e, p_slug: s });
  if (error) {
    console.error("Désinscription", error);
    return back("erreur");
  }
  return back("oui");
}
