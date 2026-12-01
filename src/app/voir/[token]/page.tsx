import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { parseStoredContent } from "@/lib/site/schema";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

// Toujours la dernière version enregistrée (le site n'est pas publié).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Aperçu du site",
  robots: { index: false, follow: false, nocache: true },
};

/** Aperçu partagé par lien secret : visible sans compte, mais le site n'est pas en ligne. */
export default async function SharedPreview({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) notFound();
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("get_shared_preview", { p_token: token });
  const content = !error && Array.isArray(data) && data[0] ? parseStoredContent(data[0].content) : null;
  if (!content) notFound();

  return (
    <div className="min-h-dvh select-none">
      <div className="sticky top-0 z-50 flex items-center justify-center gap-2 border-b border-white/10 bg-[#0b0b0d] px-4 py-2.5 text-center text-xs text-[#f5f4f0]">
        <span className="inline-block h-2 w-2 rounded-full bg-[#ff5b1f]" />
        Aperçu privé · ce site n&apos;est pas encore en ligne
      </div>
      <div className="relative">
        <SiteRenderer content={content} />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          <div className="absolute -inset-[50%] flex rotate-[-24deg] flex-wrap content-start gap-x-24 gap-y-28 opacity-[0.07]">
            {Array.from({ length: 400 }).map((_, i) => (
              <span key={i} className="whitespace-nowrap text-2xl font-black uppercase tracking-[0.2em] text-[#808080]">
                Aperçu SiteClic
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
