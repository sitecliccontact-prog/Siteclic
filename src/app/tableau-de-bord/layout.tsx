import { LEGAL } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";
import { AcceptTerms } from "./AcceptTerms";
import { OfflineBanner } from "./OfflineBanner";

/* Tout l'espace commerçant : si le compte n'a pas encore accepté la version actuelle des conditions,
   l'écran « J'accepte » passe devant (une seule fois). */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const needs = !!user && user.user_metadata?.conditions_version !== LEGAL.cgvVersion;
  return (
    <>
      <OfflineBanner />
      {children}
      {needs && <AcceptTerms version={LEGAL.cgvVersion} />}
    </>
  );
}
