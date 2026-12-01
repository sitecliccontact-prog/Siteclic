import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { canDownload } from "@/lib/site/download";
import { parseStoredContent } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon site", robots: { index: false, follow: false, nocache: true } };

/** Version « à emporter » du site, utilisée par « Télécharger mon site » (réservée au propriétaire qui a payé). */
export default async function DownloadView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !(await canDownload(user))) notFound();
  const { data } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const content = parseStoredContent(data?.content);
  if (!content) notFound();
  return <SiteRenderer content={content} />;
}
