import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { Logo } from "@/components/Logo";
import { LoadFailed } from "@/components/RetryButton";
import { clearPending } from "@/lib/site/paid-booking";
import { createClient } from "@/lib/supabase/server";
import { headers } from "next/headers";
import { AgendaCard } from "./AgendaCard";
import { Board, type Resa } from "./Board";

export const metadata: Metadata = { title: "Réservations · SiteClic" };
export const dynamic = "force-dynamic";

export default async function ReservationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  // Un client qui a payé puis fermé la page trop vite : sa réservation apparaît quand même.
  after(() => clearPending(null).catch(() => false));
  // Jury 01/01 n°1 : une demande sans réponse (devis, gâteau…) reste visible 90 jours, même si sa date est passée.
  const old = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const [{ data: sites }, { data, error }] = await Promise.all([
    supabase.from("sites").select("id, name, content"),
    supabase.from("reservations").select("*").neq("status", "a_payer").or(`day.gte.${since},and(day.gte.${old},status.eq.nouvelle,kind.in.(devis,gateau,groupe,sejour,abonnement,entreprise))`).order("day").order("time").limit(300),
  ]);
  // Liens d'agenda (colonne ajoutée par le texte SQL 09 ; sans elle, la carte ne s'affiche pas).
  const { data: tokens } = await supabase.from("sites").select("id, name, agenda_token");
  const agenda = ((tokens ?? []) as { id: string; name: string; agenda_token: string | null }[])
    .filter((s) => s.agenda_token).map((s) => ({ id: s.id, name: s.name, token: s.agenda_token! }));
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "siteclic.vercel.app"}`;
  const names = Object.fromEntries((sites ?? []).map((s) => [s.id, s.name as string]));
  // Lien « Laisser un avis Google » de chaque site (pour demander un avis après la visite).
  const reviewUrls = Object.fromEntries((sites ?? []).map((s) => {
    const u = (s.content as { reviews?: { googleUrl?: string } } | null)?.reviews?.googleUrl ?? "";
    return [s.id, /^https:\/\/\S+$/.test(u) ? u : ""];
  }));
  const list: Resa[] = (data ?? []).map((r) => ({ ...r, status: r.status ?? "nouvelle", site: names[r.site_id] ?? "", review: reviewUrls[r.site_id] || undefined }));

  return (
    <main className="min-h-dvh px-5 py-6">
      <header className="mx-auto flex max-w-3xl items-center justify-between">
        <Logo />
        <Link href="/tableau-de-bord" className="text-sm text-muted hover:text-ink">← Mes sites</Link>
      </header>
      <section className="rise mx-auto mt-10 max-w-3xl pb-20">
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Réservations</h1>
          <a href="/api/export?quoi=reservations" download className="rounded-full border border-line px-4 py-2 text-sm text-muted hover:border-ink/60 hover:text-ink">⬇ Exporter en Excel</a>
        </div>
        <p className="mt-3 text-muted">Les demandes de vos clients, depuis votre site ou votre assistant IA. Confirmez, prévenez le client par SMS, envoyez le rappel la veille et demandez un avis après sa venue, en un geste.</p>
        {error ? (
          <LoadFailed title="Les réservations ne se sont pas affichées" text="Rien n'est perdu : les demandes de vos clients sont bien enregistrées. Vérifiez votre connexion, puis réessayez." />
        ) : (
          <Board initial={list} multiSite={(sites ?? []).length > 1} sites={(sites ?? []).map((s) => ({ id: s.id as string, name: s.name as string }))} />
        )}
        <AgendaCard sites={agenda} origin={origin} />
      </section>
    </main>
  );
}
