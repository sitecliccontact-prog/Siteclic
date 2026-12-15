import { NextResponse } from "next/server";
import { lookupCompany } from "@/lib/site/company-lookup";
import { createClient } from "@/lib/supabase/server";

/** Trouve l'entreprise du commerçant dans l'annuaire officiel (pour ses mentions légales). Gratuit, sans IA. */
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const q = new URL(request.url).searchParams.get("q") ?? "";
  try {
    return NextResponse.json({ results: await lookupCompany(q) });
  } catch (e) {
    console.error("Annuaire des entreprises indisponible", e);
    return NextResponse.json({ error: "L'annuaire des entreprises ne répond pas. Réessayez dans un instant." }, { status: 502 });
  }
}
