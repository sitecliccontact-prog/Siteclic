import { NextResponse } from "next/server";
import { canDownload, DOWNLOAD_REFUSED } from "@/lib/site/download";
import { parseStoredContent } from "@/lib/site/schema";
import { buildStaticPage } from "@/lib/site/static-export";
import { createClient } from "@/lib/supabase/server";

/* « Télécharger mon site » : prépare la page du site en un seul fichier HTML (styles inclus, sans programme),
   et la liste des photos et polices à mettre à côté. Le téléphone du client récupère ensuite ces fichiers
   lui-même et fabrique le .zip (pas de limite de taille côté serveur). */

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
  const built = await buildStaticPage(origin, `/telecharger/${id}`, request.headers.get("cookie") ?? "");
  if (!built) return NextResponse.json({ error: "Préparation impossible. Réessayez dans un instant." }, { status: 502 });
  const { html, files } = built;

  const slug = (site?.slug as string | null) || (content.brand.name || "mon-site").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mon-site";
  return NextResponse.json({ name: content.brand.name || "Mon site", slug, html, files, content }, { headers: { "Cache-Control": "no-store" } });
}
