import { NextResponse } from "next/server";
import { netlifyAuthorizeUrl } from "@/lib/hosting/netlify";
import { createClient } from "@/lib/supabase/server";

/** Lien du bouton « Relier mon compte Netlify » (connexion en un bouton, sans code à copier). */
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const state = new URL(request.url).searchParams.get("state") ?? "";
  if (!/^[0-9a-z-]{8,40}\.[0-9a-f-]{36}$/i.test(state)) return NextResponse.json({ error: "Lien invalide." }, { status: 400 });
  const url = netlifyAuthorizeUrl(new URL(request.url).origin, state);
  if (!url) return NextResponse.json({ error: "La connexion en un bouton n'est pas encore activée : utilisez le code à coller." }, { status: 503 });
  return NextResponse.json({ url });
}
