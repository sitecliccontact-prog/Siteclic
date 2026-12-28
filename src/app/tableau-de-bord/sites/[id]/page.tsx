import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SAMPLE_SITES } from "@/lib/site/samples";
import { parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { publishState } from "@/lib/site/publish-state";
import { publicPathForSite } from "@/lib/site/public-slug";
import { createClient } from "@/lib/supabase/server";
import { Editor } from "./Editor";

export const metadata: Metadata = { title: "Modifier mon site · SiteClic" };

export default async function EditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ onglet?: string }> }) {
  const { id } = await params;
  const onglet = (await searchParams).onglet;
  const tab = onglet === "main" || onglet === "packs" ? onglet : undefined;
  // Exemples de démonstration, uniquement en développement.
  if (id.startsWith("exemple-") && process.env.NODE_ENV !== "production") {
    const sample: SiteContent | undefined = SAMPLE_SITES[id.replace("exemple-", "")];
    if (!sample) notFound();
    return <Editor id={id} initial={sample} publish={publishState(null)} tab={tab} />;
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect((await publicPathForSite(id)) ?? "/connexion");
  const { data, error } = await supabase.from("sites").select("*").eq("id", id).maybeSingle();
  // Base injoignable : écran « Réessayer » (22P02 = adresse mal copiée, là c'est bien « page introuvable »).
  if (error && error.code !== "22P02") throw new Error(`Lecture du site impossible (${error.code})`);
  const content = parseStoredContent(data?.content);
  if (!content) {
    // Lien de l'éditeur ouvert par quelqu'un d'autre (lien partagé par erreur) : on montre le vrai site en ligne.
    const pub = await publicPathForSite(id);
    if (pub) redirect(pub);
    notFound();
  }
  return <Editor id={id} initial={content} publish={publishState(data)} tab={tab} />;
}
