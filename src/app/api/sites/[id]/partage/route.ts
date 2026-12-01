import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** « Partager l'aperçu » : donne (ou crée) le lien secret qui montre le site sans le mettre en ligne. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });

  const { data: site, error } = await supabase.from("sites").select("id, share_token").eq("id", id).maybeSingle();
  if (error) return NextResponse.json({ error: "Le partage n'est pas encore activé (SQL n°20 à lancer dans Supabase)." }, { status: 500 });
  if (!site) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });

  let token: string | null = site.share_token ?? null;
  if (!token) {
    token = randomBytes(18).toString("base64url");
    const { error: upd } = await supabase.from("sites").update({ share_token: token }).eq("id", id);
    if (upd) return NextResponse.json({ error: "Impossible de créer le lien. Réessayez." }, { status: 500 });
  }
  const origin = new URL(request.url).origin;
  return NextResponse.json({ url: `${origin}/voir/${token}` });
}
