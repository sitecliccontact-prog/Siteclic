"use client";

import { useRouter } from "next/navigation";
import { TrialPassButton } from "@/components/BillingButtons";
import { friendlyError, NeedsOffer } from "@/lib/errors";
import { useEffect, useRef, useState } from "react";
import { THEMES } from "@/components/site/themes";
import { PhoneHint } from "@/components/PhoneHint";
import { MOODS } from "@/lib/site/moods";
import { formatPhone } from "@/lib/site/phone-format";
import { uploadVideo } from "@/lib/site/videos";
import { uploadPhoto } from "@/lib/site/photos";

const TRADES = [
  "Restaurant", "Boulangerie", "Pâtisserie", "Café", "Coiffeur", "Barbier",
  "Institut de beauté", "Fleuriste", "Boutique", "Artisan", "Bar", "Autre",
];


const SERVICES = [
  "Sur place", "À emporter", "Livraison", "Terrasse", "Click & collect", "Sur réservation",
  "Accès handicapé", "Parking proche", "Wi-Fi", "Animaux acceptés", "Groupes et privatisation", "Traiteur et événements",
];
const PAYMENTS = ["Carte bancaire", "Sans contact", "Espèces", "Titres-restaurant", "Chèques"];

type Brief = {
  trade: string; name: string; city: string; address: string; phone: string; email: string;
  offer: string; hours: string; story: string; mood: string;
  specialties: string; services: string; payments: string; audience: string; since: string;
  languages: string; instagram: string; facebook: string;
  video: "non" | "auto" | "perso"; videoUrl: string; videoClips: string[]; photos: string[];
};
type TextKey = Exclude<keyof Brief, "video" | "videoClips" | "photos">;

const EMPTY: Brief = {
  trade: "", name: "", city: "", address: "", phone: "", email: "", offer: "", hours: "", story: "", mood: "",
  specialties: "", services: "", payments: "", audience: "", since: "", languages: "", instagram: "", facebook: "",
  video: "auto", videoUrl: "", videoClips: [], photos: [],
};

const DRAFT_KEY = "sc_brief_draft";

const STEPS = ["Votre métier", "Votre commerce", "Ce que vous proposez", "Plus de détails", "Horaires et contact", "Vos photos", "Vidéo", "L'ambiance"];

const LOADING = [
  "Nous lisons vos réponses…",
  "Nous écrivons vos textes…",
  "Nous mettons en valeur vos produits…",
  "Nous choisissons les couleurs et la typographie…",
  "Nous mettons la dernière main à votre site…",
];

const CREATING_KEY = "sc_creation_en_cours";

export function Wizard({ defaultName, defaultEmail = "" }: { defaultName: string; defaultEmail?: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [b, setB] = useState<Brief>({ ...EMPTY, name: defaultName, email: defaultEmail });
  // Page fermée pendant une création : le site se termine quand même, on le dit au retour.
  const [maybeReady, setMaybeReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsOffer, setNeedsOffer] = useState(false);
  const [offerPass, setOfferPass] = useState(false);
  // Brouillon gardé sur le téléphone : si la page se ferme, les réponses sont toujours là au retour.
  const restored = useRef(false);
  useEffect(() => {
    try {
      setMaybeReady(Date.now() - Number(localStorage.getItem(CREATING_KEY) ?? 0) < 15 * 60_000);
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      if (saved?.b && typeof saved.step === "number") {
        const d = saved.b;
        const txt = (v: unknown) => (Array.isArray(v) ? v.join("\n") : typeof v === "string" ? v : "");
        setB({ ...EMPTY, ...d, services: txt(d.services), payments: txt(d.payments) });
        setStep(Math.min(Math.max(0, saved.step), STEPS.length - 1));
      }
      // Métier touché sur la page d'accueil (« Restaurants », « Coiffeurs »…) : déjà choisi ici.
      const picked = localStorage.getItem("sc_metier");
      localStorage.removeItem("sc_metier");
      if (picked && TRADES.includes(picked) && !saved?.b?.trade) setB((p) => ({ ...p, trade: picked }));
    } catch {}
    restored.current = true;
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ b, step })); } catch {}
  }, [b, step]);
  const [other, setOther] = useState(false);
  const otherTrade = other || b.trade === "Autre" || (b.trade !== "" && !TRADES.includes(b.trade));
  const set = (k: TextKey) => (v: string) => setB((p) => ({ ...p, [k]: v }));
  // Une suggestion touchée s'ajoute à la case (sur une nouvelle ligne) ; on peut aussi tout écrire ou coller soi-même.
  const addTo = (k: "services" | "payments", v: string) =>
    setB((p) => {
      const cur = p[k].trim();
      if (cur.toLowerCase().split(/\n|,/).map((x) => x.trim()).includes(v.toLowerCase())) return p;
      return { ...p, [k]: cur ? `${cur}\n${v}` : v };
    });

  const canNext = [
    b.trade.trim().length > 0 && b.trade !== "Autre",
    b.name.trim().length > 0,
    b.offer.trim().length > 10,
    true,
    true,
    true,
    true,
    b.mood.length > 0,
  ][step];

  async function submit() {
    setLoading(true);
    setError(null);
    setMaybeReady(false);
    try { localStorage.setItem(CREATING_KEY, String(Date.now())); } catch {}
    let answered = false;
    try {
      const res = await fetch("/api/sites/generer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(b),
      });
      answered = true;
      try { localStorage.removeItem(CREATING_KEY); } catch {}
      const data = await res.json().catch(() => ({}));
      if (!res.ok && data.needsSubscription) { setOfferPass(Boolean(data.pass)); throw new NeedsOffer(data.error); }
      if (!res.ok) throw new Error(data.error || "Ça n'a pas marché. Réessayez dans 1 minute.");
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      router.push(`/apercu/${data.id}?nouveau=1`);
    } catch (e) {
      setNeedsOffer(e instanceof NeedsOffer);
      if (!answered) setMaybeReady(true);
      setError(answered ? friendlyError(e, "La création a échoué.") : "La connexion a été coupée. Votre site continue peut-être de se créer : regardez d'abord dans « Mes sites » dans 2 minutes.");
      setLoading(false);
    }
  }

  // Nouvelle étape : on remonte au titre (sur téléphone, on restait en bas, au niveau du bouton « Continuer »).
  const top = useRef<HTMLDivElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    if (top.current && top.current.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  if (loading) return <Generating mood={b.mood} />;

  return (
    <div ref={top} className="mx-auto max-w-xl">
      {maybeReady && (
        <div role="status" className="mb-6 rounded-2xl border border-clic/40 bg-clic/10 px-4 py-3 text-sm">
          Une création a été lancée il y a quelques minutes. Votre site est peut-être déjà prêt : <a href="/tableau-de-bord" className="font-medium text-clic underline underline-offset-4">voir Mes sites</a>
        </div>
      )}
      {/* Progression */}
      <div className="mb-10 flex gap-1.5" aria-hidden>
        {STEPS.map((s, i) => (
          <div key={s} className="relative h-1 flex-1 overflow-hidden rounded-full bg-line">
            <div className={`wiz-fill absolute inset-0 origin-left rounded-full bg-clic ${i < step ? "is-done" : i === step ? "is-now" : ""}`} />
          </div>
        ))}
      </div>
      <p className="flex min-w-0 items-baseline gap-2 text-sm font-medium uppercase tracking-[0.16em] text-clic">
        <span key={step} className="wiz-count whitespace-nowrap">Étape {step + 1}</span>
        <span className="truncate text-muted">sur {STEPS.length} · {STEPS[step]}</span>
      </p>

      <div key={step} className="wiz-step">
        {step === 0 && (
          <Section title="Quel est votre métier ?">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TRADES.map((t) => (
                <Choice key={t} active={t === "Autre" ? otherTrade : !otherTrade && b.trade === t} onClick={() => { setOther(t === "Autre"); set("trade")(t); }}>{t}</Choice>
              ))}
            </div>
            {/* Jury n°16 : « Autre » laisse écrire son métier. */}
            {otherTrade && (
              <Input label="Lequel ?" value={b.trade === "Autre" ? "" : b.trade} onChange={(v) => { setOther(true); set("trade")(v || "Autre"); }} placeholder="Ex. Karting, photographe, toiletteur…" max={60} />
            )}
          </Section>
        )}

        {step === 1 && (
          <Section title="Parlez-nous de votre commerce">
            <Input label="Nom du commerce" value={b.name} onChange={set("name")} placeholder="Ex. Le Petit Provençal" auto="organization" max={80} />
            <Input label="Ville" value={b.city} onChange={set("city")} placeholder="Ex. Bandol" auto="address-level2" max={80} />
            <Area
              label="Votre histoire, ce qui vous rend différent"
              optional
              value={b.story}
              onChange={set("story")}
              placeholder="Ex. Restaurant familial depuis 1998, cuisine provençale faite maison avec les produits du marché…"
            />
          </Section>
        )}

        {step === 2 && (
          <Section title="Que proposez-vous ?" subtitle="Écrivez comme vous parlez. Ajoutez les prix si vous voulez qu'ils apparaissent.">
            <Area
              label="Vos produits ou services"
              rows={8}
              max={3000}
              value={b.offer}
              onChange={set("offer")}
              placeholder={"Ex.\nMenu du midi 18 €\nDaube provençale 22 €\nTian de légumes 16 €\nTarte au citron 8 €\nVins de la région"}
            />
          </Section>
        )}

        {step === 3 && (
          <Section title="Quelques détails en plus" subtitle="Facultatif, mais plus vous en dites, plus votre site sera précis et convaincant. Vous pouvez aussi passer.">
            <Area label="Vos spécialités ou produits phares" optional rows={3} value={b.specialties} onChange={set("specialties")}
              placeholder="Ex. Notre fougasse aux olives, la tarte tropézienne maison, le pain au levain cuit au feu de bois…" />
            <Area label="Vos services" optional rows={4} value={b.services} onChange={set("services")}
              placeholder={"Écrivez ou collez vos services, un par ligne. Ex.\nTerrasse\nÀ emporter\nLivraison"} />
            <Suggest list={SERVICES} onPick={(v) => addTo("services", v)} />
            <Area label="Paiements acceptés" optional rows={3} value={b.payments} onChange={set("payments")}
              placeholder={"Ex.\nCarte bancaire\nEspèces\nTitres-restaurant"} />
            <Suggest list={PAYMENTS} onPick={(v) => addTo("payments", v)} />
            <Area label="Ouvert depuis" optional rows={2} value={b.since} onChange={set("since")} placeholder="Ex. 1998, ou : ouvert en 2015 par la famille Martin" />
            <Area label="Langues parlées" optional rows={2} value={b.languages} onChange={set("languages")} placeholder="Ex. français, anglais, italien, kabyle" />
            <Area label="Vos clients" optional rows={2} value={b.audience} onChange={set("audience")} placeholder="Ex. familles du quartier, touristes l'été, travailleurs le midi" />
          </Section>
        )}

        {step === 4 && (
          <Section title="Horaires et contact" subtitle="Tout est facultatif. Ce que vous laissez vide n'apparaîtra pas.">
            <HoursByDay value={b.hours} onChange={set("hours")} />
            <Input label="Adresse" optional value={b.address} onChange={set("address")} placeholder="Ex. 12 rue du Port, 83150 Bandol" auto="street-address" max={160} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div onBlur={() => set("phone")(formatPhone(b.phone))}>
                <Input label="Téléphone" optional value={b.phone} onChange={set("phone")} placeholder="Ex. 04 00 00 00 00" type="tel" auto="tel" max={40} />
                <PhoneHint value={b.phone} />
              </div>
              <Input label="E-mail" optional value={b.email} onChange={set("email")} placeholder="contact@exemple.fr" type="email" auto="email" max={120} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Instagram" optional value={b.instagram} onChange={set("instagram")} placeholder="@moncommerce" />
              <Input label="Facebook" optional value={b.facebook} onChange={set("facebook")} placeholder="Nom de la page ou lien" />
            </div>
          </Section>
        )}

        {step === 5 && (
          <Section title="Ajoutez vos photos" subtitle="Facultatif. 3 belles photos suffisent : le lieu, un produit, l'équipe. La première s'affiche en grand en haut de votre site.">
            <PhotoPick photos={b.photos} onChange={(fn) => setB((p) => ({ ...p, photos: fn(p.photos) }))} />
          </Section>
        )}

        {step === 6 && (
          <Section title="Une vidéo de présentation ?" subtitle="Elle se lance toute seule en haut de votre site, sans le son. Les sites avec une vidéo donnent bien plus envie de venir.">
            <VideoChoice b={b} setB={setB} />
          </Section>
        )}

        {step === 7 && (
          <Section title="Quelle ambiance pour votre site ?" subtitle="Touchez celle qui vous ressemble. Vous pourrez en changer plus tard.">
            <div className="grid grid-cols-2 gap-3">
              {MOODS.map((m, k) => (
                <MoodCard key={m.id} mood={m} index={k} active={b.mood === m.id} onClick={() => set("mood")(m.id)} />
              ))}
            </div>
          </Section>
        )}
      </div>

      {error && <p role="alert" className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
      {error && needsOffer && offerPass && <div className="mt-3"><TrialPassButton retour="/tableau-de-bord/creer" /></div>}
      {error && needsOffer && (
        <a href="/abonnement?retour=/tableau-de-bord/creer" className="mt-3 block rounded-full bg-clic px-5 py-3 text-center font-medium text-onclic">Voir les tarifs</a>
      )}

      {/* Jury-500 n°80 : on dit pourquoi « Continuer » est grisé. */}
      {!canNext && (
        <p className="mt-8 text-right text-sm text-muted">
          {step === 0 ? (otherTrade ? "Écrivez votre métier pour continuer." : "Choisissez votre métier pour continuer.") : step === 1 ? "Écrivez le nom de votre commerce pour continuer." : step === 2 ? "Écrivez au moins une ligne pour continuer." : step === STEPS.length - 1 ? "Choisissez une ambiance pour continuer." : ""}
        </p>
      )}
      <div className={`${canNext ? "mt-10" : "mt-3"} flex items-center justify-between gap-3`}>
        <button
          onClick={() => (step === 0 ? router.push("/tableau-de-bord") : setStep(step - 1))}
          className="rounded-full px-5 py-3 text-sm font-medium text-muted transition hover:text-ink"
        >
          ← {step === 0 ? "Annuler" : "Retour"}
        </button>
        {step < STEPS.length - 1 ? (
          <button disabled={!canNext} onClick={() => setStep(step + 1)}
            className="rounded-full bg-ink px-7 py-3.5 font-medium text-cream transition disabled:opacity-30">
            {step === 3 && !b.specialties && !b.services.trim() && !b.payments.trim() && !b.since && !b.languages && !b.audience || step === 5 && !b.photos.length ? "Passer" : "Continuer"}
          </button>
        ) : (
          <button disabled={!canNext} onClick={submit}
            className="rounded-full bg-clic px-7 py-3.5 font-medium text-onclic shadow-[0_10px_30px_-10px_rgba(255,91,31,.6)] transition hover:bg-clic-dark disabled:opacity-30">
            Créer mon site
          </button>
        )}
      </div>
    </div>
  );
}

export function Generating({ steps = LOADING, mood = "" }: { steps?: string[]; mood?: string }) {
  const [i, setI] = useState(0);
  const [pct, setPct] = useState(3);
  const [palette, setPalette] = useState(0);
  // L'écran ne s'éteint pas pendant la création (si le téléphone le permet).
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    let gone = false;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const l = await navigator.wakeLock?.request("screen");
        if (gone) await l?.release(); else lock = l ?? null;
      } catch { /* refusé (batterie faible) : rien de grave */ }
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => { gone = true; document.removeEventListener("visibilitychange", ask); void lock?.release().catch(() => null); };
  }, []);
  useEffect(() => {
    const a = setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), 9000);
    // Progression qui ralentit en approchant de la fin (la création prend environ une minute).
    const b = setInterval(() => setPct((p) => Math.min(96, p + Math.max(0.25, (96 - p) / 28))), 600);
    const c = setInterval(() => setPalette((n) => n + 1), 2600);
    return () => { clearInterval(a); clearInterval(b); clearInterval(c); };
  }, [steps.length]);
  // Le téléphone essaie des couleurs, puis se pose sur l'ambiance choisie.
  const chosen = MOODS.find((m) => m.id === mood)?.theme;
  const order = chosen ? [chosen] : MOODS.map((m) => m.theme);
  const t = THEMES[order[palette % order.length]];
  const c = t.colors;
  const block = (delay: number, style: React.CSSProperties, shim = false) => (
    <span className={`gen-b ${shim ? "gen-shim" : ""}`} style={{ animationDelay: `${delay}s`, ...style }} />
  );
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center" role="status" aria-live="polite">
      <div className="gen-phone">
        <div className="gen-screen" style={{ background: c.bg }}>
          <div className="flex items-center justify-between px-3.5 pt-4">
            {block(0.2, { width: 54, height: 6, background: c.ink, opacity: 0.7 })}
            {block(0.4, { width: 34, height: 12, background: c.accent, borderRadius: 99 })}
          </div>
          <div className="px-3.5 pt-8">
            {block(1, { width: 60, height: 5, background: c.accent })}
            <div className="mt-3 space-y-2">
              {block(2, { width: "92%", height: 16, background: c.ink }, true)}
              {block(3, { width: "70%", height: 16, background: c.ink }, true)}
            </div>
            <div className="mt-4 space-y-1.5">
              {block(4.5, { width: "88%", height: 5, background: c.muted, opacity: 0.6 })}
              {block(5, { width: "64%", height: 5, background: c.muted, opacity: 0.6 })}
            </div>
            {block(6.5, { width: 92, height: 24, marginTop: 16, background: c.accent, borderRadius: 99 })}
          </div>
          <div className="absolute inset-x-0 bottom-0 px-3.5 pb-4">
            <div className="grid grid-cols-2 gap-2">
              {block(8, { height: 70, background: c.surface, borderRadius: 10 }, true)}
              {block(9, { height: 70, background: c.surface, borderRadius: 10 }, true)}
            </div>
            {block(10.5, { height: 18, marginTop: 8, background: c.band, borderRadius: 6 })}
          </div>
          <span className="gen-cursor" aria-hidden />
        </div>
      </div>

      <h2 className="mt-10 font-display text-3xl font-extrabold tracking-tight">Votre site prend forme</h2>
      <div className="mt-4 w-full max-w-xs">
        <div className="h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-clic transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-right text-xs tabular-nums text-muted">{Math.round(pct)} %</p>
      </div>
      <ul className="mt-4 w-full max-w-xs space-y-2 text-left text-sm">
        {steps.map((st, k) => (
          <li key={st} className={`gen-step flex items-center gap-2.5 ${k < i ? "text-ink" : k === i ? "text-ink" : "text-muted/50"}`}>
            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] ${k < i ? "bg-clic text-onclic" : k === i ? "border-2 border-clic border-t-transparent animate-spin" : "border border-line"}`}>
              {k < i ? "✓" : ""}
            </span>
            {st.replace(/…$/, "")}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-muted/70">1 à 2 minutes. Votre écran reste allumé tout seul. Si la page se ferme, retrouvez votre site dans « Mes sites ».</p>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      <div className="mt-8 space-y-5">{children}</div>
    </div>
  );
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`wiz-choice rounded-2xl border px-4 py-4 text-left transition active:scale-[.97] ${active ? "is-on border-clic bg-clic/10 text-ink" : "border-line bg-card text-ink/85 hover:-translate-y-0.5 hover:border-ink/30"}`}>
      {children}
    </button>
  );
}

const fieldCls =
  "w-full rounded-2xl border border-line bg-card px-4 py-3.5 text-base outline-none transition placeholder:text-muted/50 focus:border-ink/60 focus:ring-4 focus:ring-ink/5";

const MAX_START_PHOTOS = 6;

/** Jury n°13 : des photos dès la création, pour que le site n'arrive pas vide. */
function PhotoPick({ photos, onChange }: { photos: string[]; onChange: (fn: (p: string[]) => string[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  async function add(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, MAX_START_PHOTOS - photos.length);
    if (!list.length) return;
    setSending(true);
    let sent = 0;
    let failed = "";
    for (const [k, f] of list.entries()) {
      setStatus(`Envoi de la photo ${k + 1} sur ${list.length}…`);
      try {
        const url = await uploadPhoto(f, "creation");
        onChange((p) => [...p, url].slice(0, MAX_START_PHOTOS));
        sent++;
      } catch (e) {
        failed = friendlyError(e, "Une photo n'est pas passée.");
      }
    }
    setStatus(failed || (sent > 1 ? "Photos reçues ✓" : "Photo reçue ✓"));
    setSending(false);
  }
  return (
    <div>
      <div className="grid grid-cols-3 gap-2.5">
        {photos.map((src, k) => (
          <div key={src} className="relative aspect-square overflow-hidden rounded-2xl bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Photo ${k + 1}`} className="h-full w-full object-cover" />
            {k === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-clic px-2 py-0.5 text-[10px] font-medium text-onclic">En grand</span>}
            <button type="button" aria-label={`Retirer la photo ${k + 1}`} onClick={() => onChange((p) => p.filter((u) => u !== src))}
              className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-sm text-white">✕</button>
          </div>
        ))}
        {photos.length < MAX_START_PHOTOS && (
          <button type="button" disabled={sending} onClick={() => ref.current?.click()} aria-label="Ajouter des photos"
            className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-clic/50 text-3xl text-clic disabled:opacity-40">{sending ? <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clic" /> : "+"}</button>
        )}
      </div>
      {status && <p className="mt-3 text-sm text-muted" role="status">{status}</p>}
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

function VideoChoice({ b, setB }: { b: Brief; setB: React.Dispatch<React.SetStateAction<Brief>> }) {
  const ref = useRef<HTMLInputElement>(null);
  const clipRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  async function addClips(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, 5 - b.videoClips.length);
    if (!list.length) return;
    try {
      for (const [k, f] of list.entries()) {
        setStatus(`Envoi du clip ${k + 1} sur ${list.length}… (gardez l'appli ouverte)`);
        const url = await uploadVideo(f, "creation");
        setB((p) => ({ ...p, video: "auto", videoClips: [...p.videoClips, url] }));
      }
      setStatus("Clips reçus ✓ Nous en ferons un film.");
    } catch (e) {
      setStatus(friendlyError(e, "Envoi impossible."));
    }
  }
  async function pick(file: File | undefined) {
    if (!file) return;
    setStatus("Envoi de la vidéo… (gardez l'appli ouverte)");
    try {
      const url = await uploadVideo(file, "creation");
      setB((p) => ({ ...p, video: "perso", videoUrl: url }));
      setStatus("Vidéo reçue ✓");
    } catch (e) {
      setStatus(friendlyError(e, "Envoi impossible."));
    }
  }
  return (
    <div>
      <div className="grid gap-2.5">
        <Choice active={b.video === "auto"} onClick={() => setB((p) => ({ ...p, video: "auto" }))}>
          <span className="flex items-center gap-2 font-semibold">Oui, faites-la pour moi <span className="rounded-full bg-clic px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-onclic">Conseillé</span></span>
          <span className="mt-0.5 block text-sm opacity-60">Nous montons un film avec vos petits clips ou vos photos, vos textes et votre nom. Gratuit.</span>
        </Choice>
        <Choice active={b.video === "perso"} onClick={() => (b.videoUrl ? setB((p) => ({ ...p, video: "perso" })) : ref.current?.click())}>
          <span className="block font-semibold">{b.videoUrl ? "Ma vidéo ✓" : "J'ai déjà ma vidéo"}</span>
          <span className="mt-0.5 block text-sm opacity-60">Choisissez-la dans votre galerie (30 secondes suffisent).</span>
        </Choice>
        <Choice active={b.video === "non"} onClick={() => setB((p) => ({ ...p, video: "non" }))}>
          <span className="block font-semibold">Pas de vidéo</span>
          <span className="mt-0.5 block text-sm opacity-60">Vous pourrez en ajouter une plus tard.</span>
        </Choice>
      </div>
      {b.video === "auto" && (
        <div className="mt-3 rounded-xl border border-line p-3">
          <p className="text-xs leading-relaxed text-muted">
            Encore mieux : filmez 3 à 5 petits moments de 5 secondes (la salle, un plat, l&apos;équipe…). Nous les montons en film avec vos textes. Sinon, le film sera fait avec vos photos.
          </p>
          {b.videoClips.length < 5 && (
            <button type="button" onClick={() => clipRef.current?.click()} className="mt-2 rounded-full border border-line px-4 py-2 text-sm hover:border-ink/60">
              {b.videoClips.length ? `+ Ajouter un clip (${b.videoClips.length}/5)` : "+ Ajouter mes petits clips"}
            </button>
          )}
          <input ref={clipRef} type="file" accept="video/*" multiple hidden onChange={(e) => { void addClips(e.target.files); e.target.value = ""; }} />
        </div>
      )}
      {b.video === "perso" && b.videoUrl && (
        <button type="button" onClick={() => ref.current?.click()} className="mt-2 text-sm text-muted underline underline-offset-4">Changer de vidéo</button>
      )}
      {status && <p className="mt-2 text-xs text-muted" role="status">{status}</p>}
      <input ref={ref} type="file" accept="video/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}

export function MoodCard({ mood, index, active, onClick }: { mood: (typeof MOODS)[number]; index: number; active: boolean; onClick: () => void }) {
  const t = THEMES[mood.theme];
  const c = t.colors;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} style={{ animationDelay: `${index * 60}ms` }}
      className={`wiz-mood group rounded-2xl border p-2 text-left transition active:scale-[.97] ${active ? "is-on border-clic bg-clic/10" : "border-line bg-card hover:-translate-y-0.5 hover:border-ink/30"}`}>
      {/* Petite vignette : à quoi ressemblera le site */}
      <span className={`${t.fontClasses} block overflow-hidden border border-black/10`} style={{ background: c.bg, borderRadius: `min(${t.radius}, 12px)` }} aria-hidden>
        <span className="flex items-center justify-between px-2.5 pt-2">
          <span className="h-1 w-8 rounded-full" style={{ background: c.ink, opacity: 0.55 }} />
          <span className="h-2.5 w-7" style={{ background: c.accent, borderRadius: t.btnRadius === "999px" ? 99 : 1 }} />
        </span>
        <span className="block px-2.5 pb-1 pt-3 text-[26px] leading-none transition-transform duration-500 group-hover:scale-105"
          style={{ color: c.ink, fontFamily: `${t.display}, serif`, fontWeight: t.displayWeight, letterSpacing: t.displayTracking }}>
          Aa
        </span>
        <span className="mx-2.5 mb-2.5 mt-1.5 block h-1 w-14 rounded-full" style={{ background: c.muted, opacity: 0.5 }} />
        <span className="block h-3" style={{ background: c.band }} />
      </span>
      <span className="block px-1.5 pb-1 pt-2.5 font-semibold">{active && "✓ "}{mood.label}</span>
      <span className="block px-1.5 pb-1 text-sm opacity-60">{mood.hint}</span>
    </button>
  );
}

function Suggest({ list, onPick }: { list: readonly string[]; onPick: (v: string) => void }) {
  return (
    <div className="-mt-2">
      <p className="mb-1.5 text-xs text-muted">Idées à ajouter d&apos;un toucher :</p>
      <div className="flex flex-wrap gap-1.5">
        {list.map((v) => (
          <button key={v} type="button" onClick={() => onPick(v)}
            className="rounded-full border border-line px-2.5 py-1 text-xs text-muted transition hover:text-ink">+ {v}</button>
        ))}
      </div>
    </div>
  );
}

function Label({ label, optional }: { label: string; optional?: boolean }) {
  return (
    <span className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
      {label}
      {optional && <span className="text-xs font-normal text-muted">facultatif</span>}
    </span>
  );
}

function Input({ label, optional, value, onChange, placeholder, type = "text", auto, max }: {
  label: string; optional?: boolean; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; auto?: string; max?: number;
}) {
  return (
    <label className="block">
      <Label label={label} optional={optional} />
      <input type={type} autoComplete={auto} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={fieldCls} />
    </label>
  );
}

function Area({ label, optional, value, onChange, placeholder, rows = 4, max }: {
  label: string; optional?: boolean; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; max?: number;
}) {
  return (
    <label className="block">
      <Label label={label} optional={optional} />
      <textarea rows={rows} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${fieldCls} resize-none leading-relaxed`} />
      {max && <span className={`mt-1 block text-right text-xs ${value.length > max * 0.9 ? "text-amber-300" : "text-muted"}`}>{value.length.toLocaleString("fr-FR")} / {max.toLocaleString("fr-FR")} lettres{value.length >= max ? " · le reste pourra être ajouté ensuite dans l'éditeur" : ""}</span>}
    </label>
  );
}

const WEEK_DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

/** Horaires jour par jour, à écrire (jury 29/12 n°24) : des horaires clairs, que les réservations savent lire.
    Gardés en texte (« Mardi : 12h-14h et 19h-22h »), comme avant. */
function HoursByDay({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const lines = value.split("\n");
  const of = (d: string) => lines.find((l) => l.startsWith(`${d} : `))?.slice(d.length + 3) ?? "";
  const rest = lines.filter((l) => !WEEK_DAYS.some((d) => l.startsWith(`${d} : `))).join("\n");
  const write = (days: string[], more: string) => onChange([...WEEK_DAYS.flatMap((d, i) => (days[i] ? [`${d} : ${days[i]}`] : [])), ...(more ? [more] : [])].join("\n").slice(0, 600));
  const days = WEEK_DAYS.map(of);
  const first = days.findIndex((d) => d.trim());
  return (
    <div>
      <Label label="Horaires" optional />
      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {WEEK_DAYS.map((d, i) => (
          <label key={d} className="flex items-center border-b border-line last:border-0 focus-within:bg-ink/5">
            <span className="w-28 shrink-0 pl-4 text-sm">{d}</span>
            <input value={days[i]} maxLength={50} onChange={(e) => write(days.map((v, k) => (k === i ? e.target.value : v)), rest)}
              placeholder={i === 0 ? "Fermé" : "12h-14h et 19h-22h"} className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none placeholder:text-muted/40" />
          </label>
        ))}
      </div>
      {first >= 0 && days.some((d, i) => i > first && !d.trim()) && (
        <button type="button" onClick={() => write(days.map((v, k) => (k > first && !v.trim() ? days[first] : v)), rest)}
          className="mt-2 rounded-full border border-line px-3.5 py-2 text-sm text-muted hover:border-ink/40 hover:text-ink">
          Recopier « {days[first]} » sur les jours vides en dessous
        </button>
      )}
      <textarea rows={2} value={rest} maxLength={200} onChange={(e) => write(days, e.target.value)} aria-label="Précision sur les horaires"
        placeholder="Une précision ? Ex. fermé en janvier" className={`${fieldCls} mt-2 resize-none leading-relaxed`} />
    </div>
  );
}
