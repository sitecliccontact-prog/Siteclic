import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { parseStoredContent } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Héberger mon site moi-même · SiteClic", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Lien court à envoyer au client par SMS : siteclic.vercel.app/heberger → la bonne page, tout seul. */
export default async function HostingShortcut() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const sites = user ? (await supabase.from("sites").select("id, name, content").order("created_at", { ascending: false })).data ?? [] : [];
  if (user && sites.length === 1) redirect(`/tableau-de-bord/sites/${sites[0].id}/heberger`);

  return (
    <main className="grid min-h-dvh place-items-center bg-[#0b0b0d] px-5 py-10 text-[#f5f4f0]">
      <div className="w-full max-w-md text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">Héberger mon site moi-même</h1>
        {!user ? (
          <>
            <p className="mt-3 text-white/65">Connectez-vous d&apos;abord à votre compte SiteClic, puis rouvrez ce lien.</p>
            <Link href="/connexion" className="mt-6 inline-block w-full rounded-full bg-[#ff5b1f] px-6 py-4 font-semibold text-onclic">Me connecter</Link>
          </>
        ) : !sites.length ? (
          <>
            <p className="mt-3 text-white/65">Vous n&apos;avez pas encore de site. Créez-le d&apos;abord, puis revenez ici.</p>
            <Link href="/tableau-de-bord" className="mt-6 inline-block w-full rounded-full bg-[#ff5b1f] px-6 py-4 font-semibold text-onclic">Mes sites</Link>
          </>
        ) : (
          <>
            <p className="mt-3 text-white/65">Quel site voulez-vous héberger ?</p>
            <ul className="mt-6 space-y-2 text-left">
              {sites.map((s) => (
                <li key={s.id}>
                  <Link href={`/tableau-de-bord/sites/${s.id}/heberger`} className="block rounded-2xl border border-white/15 px-5 py-4 font-medium hover:border-[#ff5b1f]">
                    {parseStoredContent(s.content)?.brand.name || s.name} →
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}
