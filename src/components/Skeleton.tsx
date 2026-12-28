import { Logo } from "@/components/Logo";

/* Silhouettes affichées pendant le chargement : la page garde sa forme, rien ne saute à l'arrivée. */

function Frame({ wide, children }: { wide?: boolean; children: React.ReactNode }) {
  const w = wide ? "max-w-5xl" : "max-w-3xl";
  return (
    <main className="min-h-dvh px-5 py-6" aria-busy="true">
      <p className="sr-only" role="status">Un instant, la page arrive.</p>
      <header className={`mx-auto flex items-center ${w}`}><Logo /></header>
      <div className={`mx-auto ${w}`} aria-hidden>{children}</div>
    </main>
  );
}

/** Mes sites. */
export function DashboardSkeleton() {
  return (
    <Frame wide>
      <div className="sk mt-16 h-4 w-36 sm:mt-24" />
      <div className="sk mt-5 h-11 w-4/5 max-w-lg sm:h-14" />
      <div className="sk mt-5 h-5 w-3/5 max-w-sm" />
      <div className="mt-14 grid gap-3 sm:grid-cols-2">
        <div className="sk h-[92px] !rounded-3xl" />
        <div className="sk h-[92px] !rounded-3xl" />
      </div>
      <div className="sk mt-8 h-40 !rounded-3xl" />
    </Frame>
  );
}

/** Réservations, commandes, inscrits : un titre, des chiffres, une liste. */
export function BoardSkeleton() {
  return (
    <Frame>
      <div className="sk mt-10 h-10 w-64" />
      <div className="sk mt-5 h-4 w-full max-w-md" />
      <div className="sk mt-2 h-4 w-3/4 max-w-sm" />
      <div className="mt-8 grid grid-cols-3 gap-3">
        <div className="sk h-24 !rounded-2xl" /><div className="sk h-24 !rounded-2xl" /><div className="sk h-24 !rounded-2xl" />
      </div>
      <div className="sk mt-10 h-36 !rounded-2xl" />
      <div className="sk mt-3 h-36 !rounded-2xl" />
    </Frame>
  );
}

/** Créer, importer, photo, mon compte : un titre et des champs. */
export function FormSkeleton() {
  return (
    <Frame>
      <div className="mx-auto max-w-xl">
        <div className="sk mt-12 h-10 w-4/5" />
        <div className="sk mt-8 h-14 !rounded-2xl" />
        <div className="sk mt-4 h-14 !rounded-2xl" />
        <div className="sk mt-4 h-32 !rounded-2xl" />
      </div>
    </Frame>
  );
}
