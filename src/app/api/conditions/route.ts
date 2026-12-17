import { NextResponse } from "next/server";
import { LEGAL } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";

/* Bouton « J'accepte » : enregistre dans le compte la version des conditions acceptée, la date et l'appareil.
   Sans SQL (rangé dans les infos du compte). C'est la preuve en cas de désaccord. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const { error } = await supabase.auth.updateUser({
    data: {
      conditions_version: LEGAL.cgvVersion,
      conditions_acceptees_le: new Date().toISOString(),
      conditions_appareil: (request.headers.get("user-agent") ?? "").slice(0, 200),
    },
  });
  if (error) {
    console.error("Acceptation des conditions impossible", error);
    return NextResponse.json({ error: "enregistrement" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, version: LEGAL.cgvVersion });
}
