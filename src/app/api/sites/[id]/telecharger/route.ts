import { NextResponse } from "next/server";
import { canDownload, DOWNLOAD_REFUSED } from "@/lib/site/download";
import { parseStoredContent } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";

/* « Télécharger mon site » : prépare la page du site en un seul fichier HTML (styles inclus, sans programme),
   et la liste des photos et polices à mettre à côté. Le téléphone du client récupère ensuite ces fichiers
   lui-même et fabrique le .zip (pas de limite de taille côté serveur). */

const MEDIA = /\.(jpe?g|png|webp|gif|avif|svg|mp4|webm|mov|woff2?|ttf|otf)(\?|$)/i;

function folderFor(url: string) {
  return /\.(woff2?|ttf|otf)(\?|$)/i.test(url) ? "polices" : /\.(mp4|webm|mov)(\?|$)/i.test(url) ? "videos" : "photos";
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  if (!(await canDownload(user))) return NextResponse.json({ error: DOWNLOAD_REFUSED }, { status: 402 });

  const { data: site } = await supabase.from("sites").select("content, name, slug").eq("id", id).maybeSingle();
  const content = parseStoredContent(site?.content);
  if (!content) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });

  const origin = new URL(request.url).origin;
  const page = await fetch(`${origin}/telecharger/${id}`, {
    headers: { cookie: request.headers.get("cookie") ?? "" },
    cache: "no-store",
  }).catch(() => null);
  if (!page?.ok) return NextResponse.json({ error: "Préparation impossible. Réessayez dans un instant." }, { status: 502 });
  let html = await page.text();

  // Styles : recopiés dans la page, pour qu'elle s'affiche sans Internet.
  const sheets = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
  for (const tag of sheets) {
    const href = tag.match(/href="([^"]+)"/)?.[1];
    if (!href) continue;
    const abs = new URL(href.replace(/&amp;/g, "&"), origin);
    let css = await fetch(abs, { cache: "no-store" }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
    css = css.replace(/url\((['"]?)([^)'"]+)\1\)/g, (all, q, u: string) =>
      u.startsWith("data:") || u.startsWith("#") ? all : `url(${q}${new URL(u, abs).href}${q})`);
    html = html.replace(tag, `<style>${css.replace(/<\/style/gi, "<\\/style")}</style>`);
  }

  // Programmes de l'application retirés : la page téléchargée est une simple page, lisible partout.
  html = html
    .replace(/<script(?![^>]*application\/ld\+json)[\s\S]*?<\/script>/gi, "")
    .replace(/<link[^>]+rel="(?:preload|modulepreload|prefetch|preconnect|dns-prefetch)"[^>]*>/gi, "")
    .replace(/<link[^>]+as="script"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="(?:icon|apple-touch-icon|manifest)"[^>]*>/gi, "")
    .replace(/(src|href|poster)="\/(?!\/)/g, `$1="${origin}/`);

  // Photos, vidéos et polices à placer à côté de la page.
  const found = new Set<string>();
  for (const m of html.matchAll(/(?:src|poster)="([^"]+)"/g)) found.add(m[1]);
  for (const m of html.matchAll(/srcset="([^"]+)"/g)) m[1].split(",").forEach((p) => found.add(p.trim().split(/\s+/)[0]));
  for (const m of html.matchAll(/url\((?:&quot;|['"])?([^)'"&]+)(?:&quot;|['"])?\)/g)) found.add(m[1]);
  const files: { url: string; name: string }[] = [];
  const count: Record<string, number> = {};
  // Photos et vidéos d'abord, polices ensuite (si la limite est atteinte, ce sont les polices qui restent en lien Internet).
  const urls = [...new Set([...found].map((raw) => raw.replace(/&amp;/g, "&")))]
    .filter((url) => /^https?:\/\//.test(url) && MEDIA.test(url))
    .sort((a, b) => Number(folderFor(a) === "polices") - Number(folderFor(b) === "polices"));
  for (const url of urls) {
    const folder = folderFor(url);
    const ext = url.match(MEDIA)?.[1]?.toLowerCase().replace("jpeg", "jpg") ?? "bin";
    count[folder] = (count[folder] ?? 0) + 1;
    files.push({ url, name: `${folder}/${String(count[folder]).padStart(2, "0")}.${ext}` });
    if (files.length >= 200) break;
  }

  const slug = (site?.slug as string | null) || (content.brand.name || "mon-site").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mon-site";
  return NextResponse.json({ name: content.brand.name || "Mon site", slug, html, files, content }, { headers: { "Cache-Control": "no-store" } });
}
