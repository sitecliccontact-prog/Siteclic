import type { Metadata } from "next";
import { isTeam } from "@/lib/team";
import Link from "next/link";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { ManageButton } from "@/components/BillingButtons";
import { Logo } from "@/components/Logo";
import { LoadFailed } from "@/components/RetryButton";
import { billingEnabled, getSubscription } from "@/lib/billing/stripe";
import { createClient } from "@/lib/supabase/server";
import { Backdrop } from "./Backdrop";
import { greeting, todayLabel } from "./greeting";
import { SignOutButton } from "./SignOutButton";
import { NotifyCard, ReferralCard } from "./Extras";
import { ResaActions } from "./ResaActions";
import { WeekCard, type WeekRow } from "./WeekCard";
import { MomentsCard } from "./MomentsCard";
import { ContactTeamCard } from "@/components/ContactTeam";
import { ReportProblemCard } from "@/components/ReportProblem";
import { serverKeyHash } from "@/lib/push";
import { APP_URL, emailEnabled, sendEmail } from "@/lib/email";
import { publicPath } from "@/lib/site/slug";

export const metadata: Metadata = { title: "Mes sites · SiteClic" };
export const dynamic = "force-dynamic";

type Reservation = { id: string; site_id: string; name: string; phone: string; day: string; time: string; people: number; message: string; created_at: string; status?: string; kind?: string; service?: string };

type SiteRow = { id: string; name: string; trade: string | null; status: string; created_at: string; photos?: unknown; theme?: unknown; slug?: string | null; updated_at?: string | null; published_at?: string | null } & Partial<Record<OptionFlag, unknown>>;

/** Options lues pour ne montrer que les boutons utiles (jury 29/12 n°41). */
const BOOKING_FLAGS = ["booking", "appointments", "cakes", "groups", "stay", "quote", "plans", "business", "phoneAi"] as const;
const ORDER_FLAGS = ["order", "shop", "gift", "pizza", "compose"] as const;
const CLIENT_FLAGS = ["newsletter", "jobs", "birthday"] as const;
type OptionFlag = (typeof BOOKING_FLAGS | typeof ORDER_FLAGS | typeof CLIENT_FLAGS)[number] | "sessions" | "events";
const FLAGS_SELECT = [...BOOKING_FLAGS, ...ORDER_FLAGS, ...CLIENT_FLAGS].map((f) => `${f}:content->${f}->enabled`).join(", ");

/** Couleurs de fond / d'accent de chaque style, pour la vignette quand le site n'a pas de photo. */
const SWATCH: Record<string, [string, string, string]> = {
  bistrot: ["#10201a", "#c8a45e", "#efe7d4"],
  atelier: ["#ffffff", "#e63312", "#0d0d0d"],
  terracotta: ["#f5ece0", "#bf5b2c", "#3b2416"],
  minuit: ["#0b0f1a", "#c6a66b", "#ebe4d2"],
  jardin: ["#eef0e7", "#5f7f63", "#1e2a21"],
  riviera: ["#f7f4ee", "#1d5f8c", "#0f2539"],
  galerie: ["#fafaf7", "#121212", "#121212"],
  retro: ["#f3e9d7", "#8c1c1f", "#2b1a13"],
};

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const shopName = (user.user_metadata?.shop_name as string) || "";

  const { data, error } = await supabase
    .from("sites")
    .select(`id, name, trade, status, created_at, slug, updated_at, published_at, photos:content->photos, theme:content->theme, sessions:content->sessions->enabled, events:content->events, ${FLAGS_SELECT}`)
    .order("created_at", { ascending: false });
  if (error) console.error("Lecture des sites impossible", error);
  // Jury 29/12 n°10 : les sites en ligne d'abord, puis ceux en préparation (l'ordre de date est gardé dans chaque groupe).
  const rows = (data ?? []) as unknown as SiteRow[];
  const live = rows.filter((s) => s.status === "en_ligne");
  const drafts = rows.filter((s) => s.status !== "en_ligne");
  const sites = [...live, ...drafts];
  const mixed = live.length > 0 && drafts.length > 0;
  const has = (flags: readonly OptionFlag[]) => sites.some((s) => flags.some((f) => s[f] === true));
  // Accès employé : sites d'autres commerçants où cette personne peut changer le menu du jour (texte SQL 23).
  const { data: staff } = await supabase.rpc("staff_sites");
  const staffCount = Array.isArray(staff) ? staff.length : 0;
  const sub = billingEnabled() ? await getSubscription(user).catch(() => null) : null;
  const hello = greeting(shopName);
  // Demandes de réservation (si le texte SQL 06 a été lancé ; sinon rien ne s'affiche).
  const { data: resa } = await supabase
    .from("reservations")
    .select("id, site_id, name, phone, day, time, people, message, created_at, status, kind, service")
    .gte("day", new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date()))
    .in("status", ["nouvelle", "confirmee"])
    .order("day", { ascending: true })
    .order("time", { ascending: true })
    .limit(30);
  const reservations = (resa ?? []) as Reservation[];
  const siteName = new Map(sites.map((s) => [s.id, s.name]));
  // Jury-500 n°50 : petit chiffre orange sur « Réservations » et « Commandes ».
  const newBookings = reservations.filter((r) => (r.status ?? "nouvelle") === "nouvelle").length;
  const { count: newOrders } = sites.length > 0
    ? await supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "nouvelle")
      .gte("created_at", new Date(Date.now() - 3 * 86_400_000).toISOString())
      .then((r) => r, () => ({ count: 0 }))
    : { count: 0 };
  // Compte propriétaire : enregistre l'empreinte de la clé du serveur (pour les notifications et le rapport du lundi).
  if (isTeam(user)) await supabase.rpc("server_key_set", { p_hash: serverKeyHash() }).then(() => null, () => null);
  // Premier passage sur « Mes sites » : petit e-mail de bienvenue (une seule fois par compte).
  if (emailEnabled() && user.email && user.email_confirmed_at) {
    const { data: first } = await supabase.rpc("welcome_once").then((r) => r, () => ({ data: false }));
    if (first === true) {
      after(() => sendEmail({
        to: user.email!,
        subject: "Bienvenue sur SiteClic",
        title: shopName ? `Bienvenue, ${shopName}.` : "Bienvenue sur SiteClic.",
        lines: [
          "Votre compte est prêt. Créez votre site en répondant à quelques questions, ou collez l'adresse de votre site actuel : l'IA s'occupe du reste.",
          "Ensuite, modifiez-le quand vous voulez en écrivant ou en parlant à l'IA, comme à un assistant.",
          "Une question ? Répondez simplement à cet e-mail.",
        ],
        cta: { label: "Créer mon site", url: `${APP_URL}/tableau-de-bord/creer` },
      }).then(() => null));
    }
  }
  const { data: weekData } = sites.some((s) => s.status === "en_ligne") ? await supabase.rpc("my_week") : { data: null };
  // Seulement les pages utiles ; les autres (option éteinte) restent dans « Autres pages », on n'y perd rien.
  const tools = [
    { href: "/tableau-de-bord/reservations", label: "Réservations", n: newBookings, on: reservations.length > 0 || has([...BOOKING_FLAGS, "sessions"]) || sites.some((s) => Array.isArray(s.events) && s.events.length > 0) },
    { href: "/tableau-de-bord/commandes", label: "Commandes et cartes cadeaux", n: newOrders ?? 0, on: (newOrders ?? 0) > 0 || has(ORDER_FLAGS) },
    { href: "/tableau-de-bord/clients", label: "Inscrits et candidatures", n: 0, on: has(CLIENT_FLAGS) },
  ];
  const week = (Array.isArray(weekData) ? weekData : []) as WeekRow[];

  return (
    <main className="relative isolate min-h-dvh overflow-x-clip px-5 py-6">
      <Backdrop />
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <Link href="/tableau-de-bord/compte" className="whitespace-nowrap rounded-full border border-line px-4 py-2 text-sm font-medium text-ink/90 transition hover:border-ink hover:text-ink sm:border-transparent">Mon compte</Link>
          {/* Sur téléphone, « Se déconnecter » est dans « Mon compte » : la barre reste nette sur une ligne. */}
          <span className="hidden sm:contents"><SignOutButton /></span>
        </div>
      </header>

      <section className="mx-auto mt-9 max-w-5xl sm:mt-24">
        <p className="rise flex items-center gap-2 text-sm font-medium text-ink/70">
          <span className="h-1.5 w-1.5 rounded-full bg-clic" />
          {todayLabel()}
        </p>
        <h1 className="rise rise-2 mt-4 max-w-3xl text-balance font-display text-[2.6rem] font-semibold leading-[1.02] tracking-tight sm:text-6xl">
          {hello.title}
        </h1>
        <p className="rise rise-3 mt-4 max-w-xl text-lg leading-relaxed text-ink/70">{hello.line}</p>
        <p className="rise rise-3 mt-3 text-xs text-muted/70">Connecté avec {user.email}</p>
        {error && (
          <LoadFailed title="Vos sites ne se sont pas affichés" text="Ils sont bien enregistrés, et ceux qui sont en ligne le restent. Vérifiez votre connexion, puis réessayez." />
        )}

        {billingEnabled() && sub && (
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-card/80 px-5 py-4 text-sm backdrop-blur">
            {sub?.active ? (
              <>
                <span className="flex items-center gap-2 font-medium"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Hébergement actif</span>
                <ManageButton className="ml-auto text-muted underline underline-offset-4 hover:text-ink" />
              </>
            ) : (
              <>
                <span className="text-muted">{sites.some((s) => s.status === "en_ligne") ? "Votre formule est arrêtée : vos clients ne voient plus votre site." : "Aperçu gratuit. Mettez votre site en ligne à partir de 20 €."}</span>
                <Link href="/abonnement" className="ml-auto rounded-full bg-clic px-4 py-2 font-medium text-onclic">{sites.some((s) => s.status === "en_ligne") ? "Reprendre ma formule" : "Voir les tarifs"}</Link>
              </>
            )}
          </div>
        )}

        {sites.length > 0 && (
          <div className="mt-10">
            <h2 className="font-display text-2xl font-semibold">{sites.length > 1 ? "Vos sites" : "Votre site"}</h2>
            {(mixed ? [{ title: "En ligne", list: live }, { title: "En préparation", list: drafts }] : [{ title: "", list: sites }]).map((g) => (
              <div key={g.title} className="mt-4 [&+&]:mt-7">
                {g.title && <h3 className="mb-3 text-sm font-medium text-muted">{g.title}</h3>}
                <ul className="grid gap-3 sm:grid-cols-2">
                  {g.list.map((s) => <SiteCard key={s.id} site={s} />)}
                </ul>
              </div>
            ))}
          </div>
        )}

        {sites.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2 text-sm">
            {tools.filter((t) => t.on).map((t) => <ToolLink key={t.href} href={t.href} label={t.label} n={t.n} />)}
            {staffCount > 0 && <Link href="/tableau-de-bord/employe" className="rounded-full border border-clic/60 bg-clic/10 px-4 py-2 text-ink">👩‍🍳 Mon espace employé</Link>}
            {isTeam(user) && <Link href="/tableau-de-bord/statistiques" className="rounded-full border border-clic/60 bg-clic/10 px-4 py-2 text-ink">📊 Mes statistiques</Link>}
            {tools.some((t) => !t.on) && (
              <details className="basis-full">
                <summary className="inline-flex w-fit cursor-pointer list-none items-center gap-2 rounded-full border border-dashed border-ink/40 px-4 py-2 font-medium text-ink/90 hover:border-ink [&::-webkit-details-marker]:hidden"><span aria-hidden className="text-clic">+</span>Autres pages</summary>
                <div className="mt-2 flex flex-wrap gap-2">
                  {tools.filter((t) => !t.on).map((t) => <ToolLink key={t.href} href={t.href} label={t.label} n={t.n} />)}
                </div>
              </details>
            )}
          </div>
        )}

        {reservations.length > 0 && (
          <div className="mt-14">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold">Réservations à venir</h2>
              <Link href="/tableau-de-bord/reservations" className="shrink-0 text-sm font-medium text-clic">Tout voir</Link>
            </div>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {reservations.slice(0, 4).map((r) => <ReservationCard key={r.id} r={r} site={sites.length > 1 ? siteName.get(r.site_id) : undefined} />)}
            </ul>
          </div>
        )}

        {sites.length === 0 && staffCount > 0 && (
          <Link href="/tableau-de-bord/employe" className="mt-10 block rounded-2xl border border-clic/60 bg-clic/10 p-4 text-ink">
            👩‍🍳 <b>Mon espace employé</b> : changer le menu du jour, l&apos;annonce et l&apos;happy hour →
          </Link>
        )}

        {week.length > 0 && <WeekCard week={week} />}

        {sites.length > 0 && <MomentsCard sites={sites.map((s) => ({ id: s.id, name: s.name }))} />}

        {sites.length > 0 && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <NotifyCard />
            <ReferralCard />
          </div>
        )}

        {/* Sites illisibles : on ne propose pas « Créer mon site » à quelqu'un qui en a peut-être déjà un. */}
        {!error && (
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            <ActionCard
              href="/tableau-de-bord/creer"
              title={sites.length ? "Créer un autre site" : "Créer mon site"}
              text="Répondez à quelques questions, l'IA crée un site élégant pour votre commerce."
              icon="spark"
              primary
            />
            <ActionCard
              href="/tableau-de-bord/photo"
              title="Créer avec une photo"
              text="Photographiez votre vitrine ou votre carte : l'IA lit tout et crée votre site en 1 à 2 minutes."
              icon="camera"
            />
            <ActionCard
              href="/tableau-de-bord/importer"
              title="Importer mon site actuel"
              text="Collez l'adresse de votre site, l'IA en fait une version plus belle et plus moderne."
              icon="import"
            />
          </div>
        )}

        <div className="mt-10 grid gap-3">
          <ReportProblemCard />
          <ContactTeamCard />
        </div>

        <p className="mt-12 text-sm text-muted">
          <Link href="/" className="underline underline-offset-4">Retour à l&apos;accueil</Link>
        </p>
      </section>
    </main>
  );
}

function ReservationCard({ r, site }: { r: Reservation; site?: string }) {
  const day = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${r.day}T12:00:00Z`));
  const isNew = Date.now() - Date.parse(r.created_at) < 24 * 3600 * 1000;
  const confirmed = r.status === "confirmee";
  return (
    <li className="min-w-0 rounded-3xl border border-line bg-card/80 p-5 backdrop-blur">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold first-letter:uppercase">{day} · {r.time.replace(":", "h")}</p>
          <p className="mt-0.5 text-sm text-muted">{r.kind === "rdv" ? r.service || "Rendez-vous" : `${r.people} ${r.people > 1 ? "personnes" : "personne"}`} · {r.name}{site ? ` · ${site}` : ""}</p>
        </div>
        {confirmed
          ? <span className="shrink-0 rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-300">Confirmée</span>
          : isNew && <span className="shrink-0 rounded-full bg-clic/15 px-2.5 py-1 text-xs font-medium text-clic">Nouveau</span>}
      </div>
      {r.message && <p className="mt-3 rounded-2xl bg-white/5 px-3 py-2 text-sm text-ink/80">{r.message}</p>}
      <ResaActions id={r.id} phone={r.phone} status={r.status ?? "nouvelle"} />
    </li>
  );
}

function NewCount({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-clic px-1.5 text-xs font-semibold text-onclic" aria-label={`${n} nouvelle${n > 1 ? "s" : ""}`}>
      {n > 9 ? "9+" : n}
    </span>
  );
}

function ToolLink({ href, label, n }: { href: string; label: string; n: number }) {
  return <Link href={href} className="inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-4 py-2 hover:border-ink/50">{label}<NewCount n={n} /></Link>;
}

/** Jury 29/12 n°8 : « Modifié il y a 2 jours » (jours du calendrier, heure de Paris). */
function editedAgo(iso: string) {
  const day = (d: Date) => Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d));
  const n = Math.round((day(new Date()) - day(new Date(iso))) / 86_400_000);
  if (n <= 0) return "Modifié aujourd'hui";
  if (n === 1) return "Modifié hier";
  if (n < 30) return `Modifié il y a ${n} jours`;
  return `Modifié le ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(iso))}`;
}

function SiteCard({ site: s }: { site: SiteRow }) {
  const photo = Array.isArray(s.photos) && typeof s.photos[0] === "string" ? s.photos[0] : null;
  const [bg, accent, ink] = SWATCH[typeof s.theme === "string" ? s.theme : ""] ?? SWATCH.minuit;
  const online = s.status === "en_ligne";
  // Jury-500 n°119 : modifications faites mais pas encore mises en ligne.
  const pending = Boolean(online && s.published_at && s.updated_at && new Date(s.updated_at) > new Date(s.published_at));
  return (
    <li className="min-w-0">
      <Link href={`/tableau-de-bord/sites/${s.id}`}
        className="group flex items-center gap-4 rounded-3xl border border-line bg-card/80 p-3 pr-5 backdrop-blur transition hover:border-ink/30">
        <span className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl" style={{ background: bg }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <>
              <span className="font-display text-3xl font-semibold" style={{ color: ink }}>{s.name.trim().charAt(0).toUpperCase()}</span>
              <span className="absolute bottom-3 left-1/2 h-px w-6 -translate-x-1/2" style={{ background: accent }} />
            </>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block font-display text-lg font-semibold leading-tight">{s.name}</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${online ? "bg-emerald-400/10 text-emerald-300" : "bg-white/5 text-muted"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${online ? "bg-emerald-400" : "bg-muted/60"}`} />
              {online ? "En ligne" : "Aperçu"}
            </span>
            {pending && <span className="whitespace-nowrap rounded-full bg-clic/15 px-2 py-0.5 text-xs text-clic">Modifications pas encore publiées</span>}
            {s.trade && <span>{s.trade}</span>}
          </span>
          {s.updated_at && <span className="mt-1 block text-xs text-muted">{editedAgo(s.updated_at)}</span>}
        </span>
        <span className="text-clic transition group-hover:translate-x-0.5" aria-hidden>→</span>
      </Link>
      {/* Jury-500 n°45 : voir le site en ligne sans passer par l'éditeur. */}
      {online && s.slug && (
        <a href={publicPath(s.slug)} target="_blank" rel="noopener"
          className="ml-4 mt-1.5 inline-block text-sm font-medium text-clic underline-offset-4 hover:underline">
          Voir en ligne ↗
        </a>
      )}
    </li>
  );
}

const ICONS = {
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />,
  import: <><path d="M12 4v11M7 10l5 5 5-5" /><path d="M5 19h14" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
};

function ActionCard({ title, text, badge, primary, href, icon }: { title: string; text: string; badge?: string; primary?: boolean; href?: string; icon?: keyof typeof ICONS }) {
  const body = (
    <div className={`relative h-full rounded-3xl border p-7 transition ${primary ? "border-ink bg-ink text-cream" : "border-line bg-card/80 backdrop-blur"} ${href ? "hover:-translate-y-0.5" : ""}`}>
      {badge && (
        <span className={`mb-5 inline-block rounded-full px-3 py-1 text-xs font-medium ${primary ? "bg-cream/10 text-cream" : "bg-sand text-muted"}`}>
          {badge}
        </span>
      )}
      {icon && (
        <span className={`mb-6 grid h-11 w-11 place-items-center rounded-full ${primary ? "bg-clic text-onclic" : "border border-line text-clic"}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONS[icon]}</svg>
        </span>
      )}
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <p className={`mt-2 text-[15px] leading-relaxed ${primary ? "text-cream/70" : "text-muted"}`}>{text}</p>
      {href && <p className={`mt-5 font-medium ${primary ? "text-[#b8360a]" : "text-clic"}`}>Commencer</p>}
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}
