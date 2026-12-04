import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/server";
import { StaffBoard, StaffPlanning, type StaffSite, type StaffWeek } from "./StaffBoard";

export const metadata: Metadata = { title: "Espace employé · SiteClic" };
export const dynamic = "force-dynamic";

/** Espace employé : les sites où le patron a donné accès à cette personne. */
export default async function StaffPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?retour=/tableau-de-bord/employe");
  const { data } = await supabase.rpc("staff_sites");
  const sites = (data ?? []) as StaffSite[];
  // Planning des employés (option du 04/12 soir) : les semaines en cours et à venir.
  const { data: weeks } = await supabase.rpc("staff_schedule");
  return (
    <main className="min-h-dvh px-5 py-6">
      <header className="mx-auto flex max-w-2xl items-center justify-between">
        <Logo />
        <Link href="/tableau-de-bord" className="text-sm text-muted hover:text-ink">← Mes sites</Link>
      </header>
      <div className="mx-auto mt-10 max-w-2xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Espace employé</h1>
        <p className="mt-2 text-sm text-muted">Changez le menu du jour, l&apos;annonce ou l&apos;happy hour. C&apos;est en ligne tout de suite.</p>
        {(weeks ?? []).length > 0 && <StaffPlanning weeks={weeks as StaffWeek[]} email={user.email ?? ""} />}
        {sites.length ? <StaffBoard sites={sites} /> : (
          <p className="mt-8 rounded-2xl border border-line bg-card p-5 text-sm text-muted">
            Aucun site pour l&apos;instant. Demandez à votre patron de vous ajouter avec l&apos;e-mail de ce compte : <b className="text-ink">{user.email}</b>
          </p>
        )}
      </div>
    </main>
  );
}
