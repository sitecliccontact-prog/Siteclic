import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { THEMES } from "@/components/site/themes";
import { applyLook } from "@/lib/site/colors";
import { SAMPLE_SITES } from "@/lib/site/samples";
import { parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { createClient } from "@/lib/supabase/server";

/** Site du commerçant pour les pages à imprimer (affiche, codes des tables, facture) : contenu, couleurs, adresse publique. */
export async function printSite(id: string) {
  let content: SiteContent;
  let slug: string | null = null;
  let online = false;
  if (id.startsWith("exemple-") && process.env.NODE_ENV !== "production") {
    const sample = SAMPLE_SITES[id.replace("exemple-", "")];
    if (!sample) notFound();
    content = sample;
    slug = id;
    online = true;
  } else {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");
    const { data } = await supabase.from("sites").select("content, slug, status").eq("id", id).maybeSingle();
    const parsed = parseStoredContent(data?.content);
    if (!data || !parsed) notFound();
    content = parsed;
    slug = data.slug;
    online = data.status === "en_ligne";
  }
  const theme = THEMES[content.theme] ?? THEMES.bistrot;
  const colors = applyLook(theme.colors, content.look);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "siteclic.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = online && slug ? `${proto}://${host}${publicPath(slug)}` : "";
  return { content, slug, online, theme, colors, base };
}
