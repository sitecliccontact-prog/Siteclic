import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SAMPLE_SITES } from "@/lib/site/samples";
import { parseStoredContent } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";
import { HostingWizard } from "./HostingWizard";

export const metadata: Metadata = { title: "Héberger mon site moi-même · SiteClic" };

/** « Héberger mon site moi-même » : le site sur le compte Netlify gratuit du commerçant, guidé pas à pas. */
export default async function HostingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ demo?: string }> }) {
  const { id } = await params;
  if (id.startsWith("exemple-") && process.env.NODE_ENV !== "production") {
    const sample = SAMPLE_SITES[id.replace("exemple-", "")];
    if (!sample) notFound();
    const demo = (await searchParams).demo;
    return <HostingWizard id={id} name={sample.brand.name} demo={demo === "fini" ? "done" : demo === "code" ? "token" : "start"} />;
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const { data } = await supabase.from("sites").select("content").eq("id", id).maybeSingle();
  const content = parseStoredContent(data?.content);
  if (!content) notFound();
  return <HostingWizard id={id} name={content.brand.name} />;
}
