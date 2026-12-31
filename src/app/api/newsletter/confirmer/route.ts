import { NextResponse } from "next/server";
import { newsletterConfirmValid } from "@/lib/newsletter-confirm";
import { createClient } from "@/lib/supabase/server";

/** Bouton « Je confirme » : c'est seulement ici que l'e-mail est enregistré (les robots des messageries ouvrent les liens, mais n'envoient pas le formulaire). */
export async function POST(request: Request) {
  const f = await request.formData().catch(() => null);
  const get = (k: string) => String(f?.get(k) ?? "");
  const e = get("e"), s = get("s");
  const back = (fait: string) => NextResponse.redirect(new URL(`/confirmer-inscription?${new URLSearchParams({ fait, s })}`, request.url), 303);
  if (!newsletterConfirmValid(e, s, get("x"), get("t"))) return back("lien");
  const supabase = await createClient();
  const { error } = await supabase.rpc("subscribe", { p_slug: s, p_contact: e });
  if (!error) return back("oui");
  if (error.message?.includes("newsletter_fermee")) return back("ferme");
  console.error("Confirmation newsletter", error);
  return back("erreur");
}
