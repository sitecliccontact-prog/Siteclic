import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { LoadFailed } from "@/components/RetryButton";
import { createClient } from "@/lib/supabase/server";
import { ClientsBoard, type Application, type Subscriber } from "./ClientsBoard";

export const metadata: Metadata = { title: "Inscrits et candidatures · SiteClic" };
export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const [{ data: sites }, apps, subs] = await Promise.all([
    supabase.from("sites").select("id, name"),
    supabase.from("job_applications").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("subscribers").select("id, site_id, contact, kind, created_at").order("created_at", { ascending: false }).limit(2000),
  ]);
  const names = Object.fromEntries((sites ?? []).map((s) => [s.id, s.name as string]));
  const applications: Application[] = (apps.data ?? []).map((a) => ({ id: a.id, site: names[a.site_id] ?? "", job: a.job, name: a.name, phone: a.phone, email: a.email, message: a.message, cv: a.cv, seen: a.seen, created_at: a.created_at }));
  const subscribers: Subscriber[] = (subs.data ?? []).map((s) => ({ id: s.id, site: names[s.site_id] ?? "", contact: s.contact, kind: s.kind, created_at: s.created_at }));

  return (
    <main className="min-h-dvh px-5 py-6">
      <header className="mx-auto flex max-w-3xl items-center justify-between">
        <Logo />
        <Link href="/tableau-de-bord" className="text-sm text-muted hover:text-ink">← Mes sites</Link>
      </header>
      <section className="rise mx-auto mt-10 max-w-3xl pb-20">
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Inscrits et candidatures</h1>
          <a href="/api/export?quoi=inscrits" download className="rounded-full border border-line px-4 py-2 text-sm text-muted hover:border-ink/60 hover:text-ink">⬇ Exporter les inscrits</a>
        </div>
        <p className="mt-3 text-muted">Les candidatures reçues sur vos annonces, et les clients inscrits à vos nouvelles (e-mail ou SMS).</p>
        {(apps.error || subs.error) ? (
          <LoadFailed title="La liste ne s'est pas affichée" text="Rien n'est perdu : les candidatures et les inscrits sont bien enregistrés. Vérifiez votre connexion, puis réessayez." />
        ) : (
          <ClientsBoard applications={applications} subscribers={subscribers} multiSite={(sites ?? []).length > 1} />
        )}
      </section>
    </main>
  );
}
