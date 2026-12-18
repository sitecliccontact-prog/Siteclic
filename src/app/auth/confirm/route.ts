import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Jury-500 n°28 : lien à usage unique (token_hash) : marche sur n'importe quel appareil, contrairement au lien « code ».
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "recovery") as EmailOtpType;
  const nextParam = searchParams.get("next") ?? "";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/tableau-de-bord";
  if (!token_hash) return NextResponse.redirect(`${origin}/connexion`);
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash, type });
  if (error) {
    return NextResponse.redirect(type === "recovery" ? `${origin}/mot-de-passe-oublie?lien=expire` : `${origin}/connexion?raison=lien-expire`);
  }
  await supabase.rpc("claim_session").then(() => null, () => null);
  return NextResponse.redirect(`${origin}${next}`);
}
