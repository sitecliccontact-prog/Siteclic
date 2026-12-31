import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { emailEnabled } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";
import { Backdrop } from "../Backdrop";
import { SignOutButton } from "../SignOutButton";
import { AccountPanel } from "./AccountPanel";

export const metadata: Metadata = { title: "Mon compte · SiteClic" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const { data: prefs } = await supabase.rpc("my_prefs").then((r) => r, () => ({ data: null }));
  const emailNotify = (prefs as { email_notify?: boolean } | null)?.email_notify ?? true;
  const since = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(user.created_at));

  return (
    <main className="relative isolate min-h-dvh overflow-x-clip px-5 py-6">
      <Backdrop />
      <header className="mx-auto flex max-w-3xl items-center justify-between">
        <Logo />
        <SignOutButton />
      </header>
      <section className="mx-auto mt-14 max-w-3xl">
        <Link href="/tableau-de-bord" className="text-sm text-muted underline-offset-4 hover:underline">← Mes sites</Link>
        <h1 className="rise mt-4 font-display text-[2.6rem] font-semibold leading-[1.02] tracking-tight sm:text-6xl">Mon compte</h1>
        <p className="rise rise-2 mt-3 text-muted">
          {user.email} · client depuis {since}
        </p>
        <AccountPanel email={user.email ?? ""} shopName={(user.user_metadata?.shop_name as string) || ""} emailNotify={emailNotify} emailReady={emailEnabled()} />
      </section>
    </main>
  );
}
