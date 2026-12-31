import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { allow, DAY, visitorKey } from "@/lib/rate";
import { serverKey } from "@/lib/push";

/** Compte une visite sur un site en ligne (statistiques du commerçant, sans donnée personnelle). */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug : "";
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return new NextResponse(null, { status: 204 });
  if (/bot|crawl|spider|preview/i.test(request.headers.get("user-agent") ?? "")) return new NextResponse(null, { status: 204 });
  // Jury n°82 : le commerçant qui regarde son propre site (connecté sur cet appareil) n'est pas compté.
  const supabase = await createClient();
  if (/sb-[^=]*auth-token/.test(request.headers.get("cookie") ?? "")) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: mine } = await supabase.from("sites").select("id").eq("slug", slug).eq("user_id", user.id).maybeSingle();
      if (mine) return new NextResponse(null, { status: 204 });
    }
  }
  // Jury-500 n°280 : une seule visite comptée par visiteur et par jour (on ne peut plus gonfler les chiffres).
  if (!(await allow(`visite:${slug}:${visitorKey(request, true)}`, 1, DAY))) return new NextResponse(null, { status: 204 });
  // Texte SQL 33 : compteur réservé au serveur. Avant ce texte, l'ancien compteur.
  const { error } = await supabase.rpc("visit_hit_server", { p_key: serverKey(), p_slug: slug });
  if (error) await supabase.rpc("visit_hit", { p_slug: slug });
  return new NextResponse(null, { status: 204 });
}
