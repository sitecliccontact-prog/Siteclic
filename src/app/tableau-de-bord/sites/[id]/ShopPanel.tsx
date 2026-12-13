"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { priceCents, type SiteContent } from "@/lib/site/schema";
import { BASE_INFO, PIZZA_BASES, PIZZA_TOPPINGS, TOPPING_INFO, defaultPizza, euroText, type PizzaSettings } from "@/lib/site/pizza";
import { PizzaArt } from "@/components/site/PizzaArt";
import { ComposeCard } from "./ComposePanel";

/* Statistiques, QR code, avis Google, commande à emporter, cartes cadeaux, site en anglais. */

type Save = (body: object, ok: string) => Promise<void>;
type Stats = { ready: boolean; days?: { day: string; visits: number }[]; reservations?: number; orders?: number };

export function ShopPanel({ id, content, busy, save, onTranslated }: {
  id: string; content: SiteContent; busy: boolean; save: Save; onTranslated: (c: SiteContent) => void;
}) {
  const [stripeReady, setStripeReady] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/paiements").then((r) => r.json()).then((s) => setStripeReady(Boolean(s?.enabled && s?.ready))).catch(() => setStripeReady(false));
  }, []);

  return (
    <>
      <StatsCard id={id} />
      <QrCard id={id} />
      <PrintMenuCard id={id} />
      {/* key : la carte se remet à jour quand l'IA ajoute des avis. */}
      <ReviewsCard key={JSON.stringify(content.reviews ?? null)} id={id} content={content} busy={busy} save={save} />
      <OrderCard content={content} busy={busy} save={save} stripeReady={stripeReady} />
      <ComposeCard id={id} content={content} busy={busy} save={save}
        pizzaCard={<PizzaCard key={JSON.stringify(content.pizza ?? null)} content={content} busy={busy} save={save} />} />
      <GiftCard content={content} busy={busy} save={save} stripeReady={stripeReady} />
      <EnglishCard id={id} content={content} busy={busy} onTranslated={onTranslated} />
    </>
  );
}

function Card({ title, text, children, right }: { title: string; text?: string; children?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{title}</p>
          {text && <p className="mt-1 text-xs leading-relaxed text-muted">{text}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, label, disabled, onClick }: { on: boolean; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-clic" : "bg-white/15"}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
    </button>
  );
}

function StatsCard({ id }: { id: string }) {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    fetch(`/api/sites/${id}/stats`).then((r) => r.json()).then(setS).catch(() => setS({ ready: false }));
  }, [id]);
  const days = s?.days ?? [];
  const total = days.reduce((a, d) => a + d.visits, 0);
  const week = days.slice(-7).reduce((a, d) => a + d.visits, 0);
  const max = Math.max(1, ...days.map((d) => d.visits));
  return (
    <Card title="Statistiques" text="Les visites de votre site sur les 30 derniers jours.">
      {!s ? <p className="mt-3 text-xs text-muted">Chargement…</p> : !s.ready ? (
        <p className="mt-3 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Les statistiques démarrent dès que le code SQL n°13 est ajouté dans Supabase.</p>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[[total, "visites (30 j)"], [week, "cette semaine"], [s.reservations ?? 0, "réservations"]].map(([n, l]) => (
              <div key={l as string} className="rounded-xl bg-cream px-2 py-3">
                <p className="text-2xl font-semibold tabular-nums">{n}</p>
                <p className="mt-0.5 text-[11px] text-muted">{l}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex h-24 items-end gap-[3px]" role="img" aria-label={`${total} visites en 30 jours`}>
            {days.map((d) => (
              <div key={d.day} title={`${d.day.slice(8, 10)}/${d.day.slice(5, 7)} : ${d.visits}`}
                className="flex-1 rounded-t-sm bg-clic/80" style={{ height: `${Math.max(3, (d.visits / max) * 100)}%`, opacity: d.visits ? 1 : 0.25 }} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-muted"><span>il y a 30 jours</span><span>aujourd&apos;hui</span></div>
          {(s.orders ?? 0) > 0 && <p className="mt-2 text-xs text-muted">{s.orders} commande{s.orders! > 1 ? "s" : ""} à emporter ce mois-ci.</p>}
        </>
      )}
    </Card>
  );
}

function PrintMenuCard({ id }: { id: string }) {
  return (
    <Card title="Carte à imprimer" text="Votre carte et vos prix mis en page comme chez un imprimeur, aux couleurs de votre site. Imprimez-la ou enregistrez-la en PDF : elle est toujours à jour.">
      <Link href={`/tableau-de-bord/sites/${id}/carte`} className="mt-3 block w-full rounded-full border border-clic/60 py-2.5 text-center text-sm font-medium text-ink">
        Voir ma carte à imprimer
      </Link>
    </Card>
  );
}

function QrCard({ id }: { id: string }) {
  return (
    <Card title="QR code de la carte" text="À imprimer et poser sur les tables ou en vitrine : on scanne et on voit votre carte et le menu du jour, toujours à jour.">
      <Link href={`/tableau-de-bord/sites/${id}/qr`} className="mt-3 block w-full rounded-full bg-clic py-2.5 text-center text-sm font-medium text-white">
        Voir et imprimer mon QR code
      </Link>
    </Card>
  );
}

type GPlace = { id: string; name: string; address: string };
type GReview = { name: string; text: string; stars: number; when: string };
type GInfo = NonNullable<NonNullable<SiteContent["reviews"]>["google"]>;
type GFetched = { google: GInfo; googleUrl: string; reviews: GReview[] };

async function askGoogle(id: string, body: object): Promise<{ places?: GPlace[] } & Partial<GFetched> & { error?: string }> {
  const r = await fetch(`/api/sites/${id}/avis-google`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json().catch(() => ({ error: "Google n'a pas répondu. Réessayez." }));
}

/** Réduit une capture (max 1800 px, JPEG) avant de l'envoyer à l'IA. */
async function shrinkShot(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1800 / Math.max(img.width, img.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.width * k);
  cv.height = Math.round(img.height * k);
  cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.85);
}

/** Avis Google sans rien recopier : une capture d'écran que l'IA lit, ou (clé Google active) la fiche Google reliée. */
function GoogleLink({ id, content, busy, save }: { id: string; content: SiteContent; busy: boolean; save: Save }) {
  const r = content.reviews ?? { googleUrl: "", items: [] };
  const linked = r.google?.placeId ? r.google : undefined;
  const [searchOn, setSearchOn] = useState(false);
  const [q, setQ] = useState([content.brand.name, content.contact.address].filter(Boolean).join(" ").slice(0, 200));
  const [places, setPlaces] = useState<GPlace[] | null>(null);
  const [got, setGot] = useState<(GFetched & { photo?: boolean }) | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [wait, setWait] = useState<"" | "photo" | "google">("");
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch(`/api/sites/${id}/avis-google`).then((x) => x.json()).then((j) => setSearchOn(Boolean(j?.on))).catch(() => {});
  }, [id]);

  const load = async (placeId: string) => {
    setWait("google"); setErr("");
    const j = await askGoogle(id, { placeId });
    setWait("");
    if (!j.google || !j.reviews) return setErr(j.error ?? "Google n'a pas répondu. Réessayez.");
    setPlaces(null);
    setGot({ google: j.google, googleUrl: j.googleUrl ?? "", reviews: j.reviews });
    // Déjà affichés → cochés ; sinon on coche les 4-5 étoiles.
    const shown = new Set(r.items.filter((it) => it.google).map((it) => it.name));
    setPicked(new Set(j.reviews.map((v, k) => (shown.size ? shown.has(v.name) : v.stars >= 4) ? k : -1).filter((k) => k >= 0)));
  };

  const search = async () => {
    setWait("google"); setErr(""); setGot(null);
    const j = await askGoogle(id, { query: q });
    setWait("");
    if (!j.places) return setErr(j.error ?? "Google ne trouve pas ce commerce.");
    if (j.places.length === 1) return load(j.places[0].id);
    setPlaces(j.places);
  };

  const fromPhoto = async (files: FileList | null) => {
    if (!files?.length) return;
    setWait("photo"); setErr(""); setGot(null);
    try {
      const images = await Promise.all([...files].slice(0, 3).map(shrinkShot));
      const res = await fetch(`/api/sites/${id}/avis-photo`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.reviews) return setErr(j.error ?? "L'IA n'a pas pu lire la capture. Réessayez.");
      const g: GInfo = { placeId: r.google?.placeId ?? "", name: r.google?.name || content.brand.name, rating: j.rating || r.google?.rating || 0, count: j.count || r.google?.count || 0, at: new Date().toISOString() };
      setGot({ google: g, googleUrl: "", reviews: j.reviews, photo: true });
      setPicked(new Set((j.reviews as GReview[]).map((v, k) => (v.stars >= 4 ? k : -1)).filter((k) => k >= 0)));
    } catch {
      setErr("Cette image ne s'ouvre pas. Essayez une autre capture.");
    } finally {
      setWait("");
    }
  };

  const apply = (g: GFetched & { photo?: boolean }, keep: Set<number>, msg: string) => {
    const chosen = g.reviews.filter((_, k) => keep.has(k)).map((v) => ({ name: v.name, text: v.text, stars: v.stars, google: true }));
    const same = (a: { name: string; text: string }, b: { name: string; text: string }) => a.name === b.name && a.text.slice(0, 40) === b.text.slice(0, 40);
    // Capture : on ajoute aux avis déjà affichés. Fiche reliée : la sélection Google remplace l'ancienne.
    const others = g.photo ? r.items.filter((it) => !chosen.some((c) => same(c, it))) : r.items.filter((it) => !it.google);
    const googleUrl = g.googleUrl && (!r.googleUrl || /writereview\?placeid=/.test(r.googleUrl)) ? g.googleUrl : r.googleUrl;
    const google = g.google.count > 0 || g.google.placeId ? g.google : r.google;
    return save({ reviews: { title: r.title, googleUrl, items: [...chosen, ...others].slice(0, 12), ...(google ? { google } : {}) } }, msg);
  };

  // Google demande de relire ses avis au moins tous les 30 jours : relecture silencieuse à l'ouverture.
  useEffect(() => {
    if (!linked || Date.now() - Date.parse(linked.at) < 25 * 86400000) return;
    let off = false;
    askGoogle(id, { placeId: linked.placeId }).then((j) => {
      if (off || !j.google || !j.reviews) return;
      const shown = new Set(r.items.filter((it) => it.google).map((it) => it.name));
      void apply({ google: j.google, googleUrl: j.googleUrl ?? "", reviews: j.reviews }, new Set(j.reviews.map((v, k) => (shown.has(v.name) ? k : -1)).filter((k) => k >= 0)), "Avis Google à jour ✓");
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (got) {
    return (
      <div className="mt-3 rounded-xl border border-clic/40 bg-clic/5 p-3">
        <p className="text-sm font-medium">{got.photo ? `${got.reviews.length} avis trouvés sur votre capture` : got.google.name}</p>
        {got.google.count > 0 && <p className="text-xs text-muted">{got.google.rating.toLocaleString("fr-FR")} ★ sur Google · {got.google.count} avis</p>}
        {got.reviews.length === 0 && <p className="mt-2 text-xs text-muted">Google n&apos;a encore aucun avis à montrer pour cette fiche.</p>}
        {got.reviews.length > 0 && <p className="mt-2 text-xs text-muted">Touchez les avis à afficher sur votre site :</p>}
        <ul className="mt-2 space-y-2">
          {got.reviews.map((v, k) => {
            const on = picked.has(k);
            return (
              <li key={k}>
                <button type="button" aria-pressed={on} onClick={() => { const n = new Set(picked); if (on) n.delete(k); else n.add(k); setPicked(n); }}
                  className={`flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${on ? "bg-cream ring-1 ring-clic" : "bg-cream/40 opacity-60"}`}>
                  <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs ${on ? "bg-clic text-white" : "border border-line"}`}>{on ? "✓" : ""}</span>
                  <span className="flex-1">
                    <span className="block text-clic">{"★".repeat(v.stars)}<span className="text-white/20">{"★".repeat(5 - v.stars)}</span></span>
                    <span className="mt-0.5 block leading-snug">« {v.text.length > 220 ? `${v.text.slice(0, 220)}…` : v.text} »</span>
                    <span className="mt-0.5 block text-xs text-muted">{v.name}{v.when ? ` · ${v.when}` : ""}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!got.photo && <p className="mt-2 text-[11px] leading-relaxed text-muted">Google ne partage que les 5 avis qu&apos;il met en avant. Le bouton « Laisser un avis Google » est réglé tout seul.</p>}
        <button type="button" disabled={busy || (got.photo && !picked.size)}
          onClick={() => { void apply(got, picked, picked.size ? "Avis en ligne ✓" : "Fiche Google reliée ✓"); }}
          className="mt-3 w-full rounded-full bg-clic py-2.5 text-sm font-medium text-white disabled:opacity-40">
          {picked.size ? `Mettre ${picked.size > 1 ? `ces ${picked.size} avis` : "cet avis"} sur mon site` : got.photo ? "Choisissez au moins un avis" : "Relier sans afficher d'avis"}
        </button>
        <button type="button" onClick={() => setGot(null)} className="mt-2 w-full text-xs text-muted underline">Annuler</button>
      </div>
    );
  }

  const photoButton = (main: boolean) => (
    <label className={`mt-3 block w-full cursor-pointer rounded-full py-2.5 text-center text-sm font-medium ${main ? "bg-clic text-white" : "border border-clic/60 text-ink"} ${wait ? "pointer-events-none opacity-40" : ""}`}>
      {wait === "photo" ? "L'IA lit vos avis…" : "📸 Envoyer une capture de mes avis"}
      <input type="file" accept="image/*" multiple className="sr-only" disabled={Boolean(wait) || busy} onChange={(e) => { void fromPhoto(e.target.files); e.target.value = ""; }} />
    </label>
  );

  if (linked && !places) {
    return (
      <>
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-cream px-3 py-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-[#4285F4]">G</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{linked.name}</p>
            <p className="text-xs text-muted">{linked.rating.toLocaleString("fr-FR")} ★ · {linked.count} avis · fiche reliée</p>
          </div>
          <button type="button" disabled={Boolean(wait) || busy} onClick={() => load(linked.placeId)} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs disabled:opacity-40">
            {wait === "google" ? "…" : "Choisir mes avis"}
          </button>
        </div>
        {photoButton(false)}
        {err && <p className="mt-2 text-xs text-red-400">{err}</p>}
      </>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-clic/40 bg-clic/5 p-3">
      <p className="text-sm font-medium">Mes avis Google, sans rien recopier</p>
      <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-xs leading-relaxed text-muted">
        <li>Ouvrez Google Maps, cherchez votre commerce, touchez « Avis ».</li>
        <li>Faites une capture d&apos;écran (jusqu&apos;à 3).</li>
        <li>Envoyez-la ici : l&apos;IA recopie vos avis, vous choisissez les plus beaux.</li>
      </ol>
      {photoButton(true)}
      {searchOn && (
        <>
          <p className="mt-4 text-xs text-muted">Ou reliez directement votre fiche Google : nom de votre commerce et ville (ou lien Google Maps)</p>
          <input aria-label="Nom de votre commerce et ville" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Boulangerie Avy Sanary"
            className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60" />
          {places && (
            <ul className="mt-2 space-y-1.5">
              <li className="text-xs text-muted">C&apos;est laquelle ?</li>
              {places.map((p) => (
                <li key={p.id}>
                  <button type="button" disabled={Boolean(wait)} onClick={() => load(p.id)} className="w-full rounded-xl bg-cream px-3 py-2 text-left text-sm disabled:opacity-40">
                    <span className="block font-medium">{p.name}</span>
                    <span className="block text-xs text-muted">{p.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" disabled={Boolean(wait) || busy || q.trim().length < 2} onClick={search}
            className="mt-2 w-full rounded-full border border-clic/60 py-2.5 text-sm font-medium text-ink disabled:opacity-40">
            {wait === "google" ? "Je cherche sur Google…" : "Trouver ma fiche Google"}
          </button>
        </>
      )}
      {err && <p className="mt-2 text-xs text-red-400">{err}</p>}
    </div>
  );
}

function ReviewsCard({ id, content, busy, save }: { id: string; content: SiteContent; busy: boolean; save: Save }) {
  const r = content.reviews ?? { googleUrl: "", items: [] };
  const [url, setUrl] = useState(r.googleUrl);
  const [items, setItems] = useState(r.items);
  const [draft, setDraft] = useState({ name: "", text: "", stars: 5 });
  const dirty = url !== r.googleUrl || JSON.stringify(items) !== JSON.stringify(r.items);
  const urlOk = !url || /^https:\/\/\S+$/.test(url);
  return (
    <Card title="Avis clients" text="Affichez vos plus beaux avis sur votre site, avec un bouton « Laisser un avis Google ». Depuis vos réservations, demandez un avis à vos clients en un geste.">
      <GoogleLink id={id} content={content} busy={busy} save={save} />
      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-muted">Ajouter un avis à la main ou changer le lien</summary>
      <label className="mt-3 block text-xs text-muted" htmlFor="g-url">Lien pour laisser un avis (Google Business → « Demander des avis » → copier le lien)</label>
      <input id="g-url" value={url} onChange={(e) => setUrl(e.target.value.trim())} placeholder="https://g.page/r/…/review"
        className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60" />
      {!urlOk && <p className="mt-1 text-xs text-red-400">Le lien doit commencer par https://</p>}
      {items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((it, k) => (
            <li key={k} className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2 text-sm">
              <div className="flex-1">
                <p className="text-clic">{"★".repeat(it.stars)}<span className="text-white/20">{"★".repeat(5 - it.stars)}</span></p>
                <p className="mt-0.5 leading-snug">« {it.text} »</p>
                <p className="mt-0.5 text-xs text-muted">{it.name}</p>
              </div>
              <button type="button" aria-label="Retirer cet avis" onClick={() => setItems(items.filter((_, j) => j !== k))} className="text-muted">✕</button>
            </li>
          ))}
        </ul>
      )}
      {items.length < 12 && (
        <div className="mt-3 space-y-2 rounded-xl border border-dashed border-line p-3">
          <p className="text-xs text-muted">Recopiez un avis reçu sur Google :</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Étoiles">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={draft.stars === n} aria-label={`${n} étoiles`}
                onClick={() => setDraft({ ...draft, stars: n })} className={`text-2xl leading-none ${n <= draft.stars ? "text-clic" : "text-white/20"}`}>★</button>
            ))}
          </div>
          <textarea value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} rows={2} maxLength={400} placeholder="Texte de l'avis"
            className="w-full resize-y rounded-xl border border-line bg-cream px-3 py-2 text-[15px] outline-none focus:border-ink/60" />
          <div className="flex gap-2">
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={60} placeholder="Prénom (ex. Julie M.)"
              className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-2 text-[15px] outline-none focus:border-ink/60" />
            <button type="button" disabled={!draft.text.trim() || !draft.name.trim()}
              onClick={() => { setItems([...items, { name: draft.name.trim(), text: draft.text.trim(), stars: draft.stars }]); setDraft({ name: "", text: "", stars: 5 }); }}
              className="rounded-full border border-line px-4 text-sm disabled:opacity-40">Ajouter</button>
          </div>
        </div>
      )}
      <button type="button" disabled={busy || !dirty || !urlOk}
        onClick={() => save({ reviews: { title: r.title, googleUrl: url, items } }, "Avis en ligne ✓")}
        className="mt-3 w-full rounded-full bg-clic py-2.5 text-sm font-medium text-white disabled:opacity-40">Enregistrer les avis</button>
      </details>
      {items.length > 0 && <p className="mt-2 text-xs text-muted">{items.length} avis affiché{items.length > 1 ? "s" : ""} sur votre site.</p>}
    </Card>
  );
}

function StripeNote({ ready }: { ready: boolean | null }) {
  if (ready !== false) return null;
  return (
    <p className="mt-3 rounded-lg bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
      Le paiement en ligne s&apos;active dès que votre compte de paiement est prêt (carte « Garantir les réservations », bouton « Activer les paiements »).
    </p>
  );
}

function OrderCard({ content, busy, save, stripeReady }: { content: SiteContent; busy: boolean; save: Save; stripeReady: boolean | null }) {
  const o = content.order ?? { enabled: false, online: false };
  const priced = content.offer.categories.reduce((n, c) => n + c.items.filter((i) => priceCents(i.price)).length, 0);
  return (
    <Card title="Commande à emporter" text="Un bouton « Commander à emporter » sur votre site : le client choisit ses plats et son heure de retrait. Les commandes arrivent dans « Commandes ». 2 % seulement si le client paie en ligne."
      right={<Toggle on={o.enabled} label="Commande à emporter" disabled={busy}
        onClick={() => save({ order: { enabled: !o.enabled, online: o.online } }, o.enabled ? "Commande à emporter retirée." : "Commande à emporter activée ✓")} />}>
      {o.enabled && (
        <>
          {priced === 0 && <p className="mt-3 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Ajoutez des prix à votre carte (ex. « 12 € ») pour que vos plats puissent être commandés.</p>}
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-full border border-line p-1 text-xs">
            {([[false, "Payé sur place"], [true, "Payé en ligne"]] as const).map(([v, label]) => (
              <button key={label} type="button" disabled={busy} onClick={() => v !== o.online && save({ order: { enabled: true, online: v } }, v ? "Paiement en ligne choisi ✓" : "Paiement sur place choisi ✓")}
                className={`rounded-full py-2 ${o.online === v ? "bg-clic text-white" : "text-muted"}`}>{label}</button>
            ))}
          </div>
          {o.online && <StripeNote ready={stripeReady} />}
          <Link href="/tableau-de-bord/commandes" className="mt-3 inline-block text-sm text-clic underline underline-offset-4">Voir mes commandes →</Link>
        </>
      )}
    </Card>
  );
}

/** Option « Compose ta pizza » : le visiteur compose sa pizza dans la boîte, puis la commande. */
function PizzaCard({ content, busy, save }: { content: SiteContent; busy: boolean; save: Save }) {
  const saved = content.pizza;
  const [p, setP] = useState<PizzaSettings>(saved ?? { ...defaultPizza(), enabled: false });
  const on = Boolean(saved?.enabled);
  const has = new Map(p.toppings.map((t) => [t.id, t.price]));
  const set = (patch: Partial<PizzaSettings>) => setP((x) => ({ ...x, ...patch }));
  const flip = (id: (typeof PIZZA_TOPPINGS)[number]) => set({
    toppings: has.has(id) ? p.toppings.filter((t) => t.id !== id) : [...p.toppings, { id, price: euroText(TOPPING_INFO[id].price) }],
  });
  const demo = p.toppings.map((t) => t.id).filter((t) => ["mozzarella", "champignons", "olives", "basilic", "tomates-cerises", "jambon"].includes(t)).slice(0, 5);
  const input = "w-20 rounded-full border border-line bg-cream px-3 py-1.5 text-right text-sm outline-none focus:border-ink/60";
  return (
    <Card title="Compose ta pizza 🍕" text="Pour les pizzerias : sur votre site, le client choisit sa base, pose ses ingrédients sur la pizza, ferme la boîte et commande. Les commandes arrivent dans « Commandes ». Le paiement suit votre réglage « Commande à emporter »."
      right={<Toggle on={on} label="Compose ta pizza" disabled={busy}
        onClick={() => save({ pizza: { ...p, enabled: !on } }, on ? "Compose ta pizza retiré." : "Compose ta pizza activé ✓")} />}>
      {on && (
        <div className="mt-3 space-y-4">
          <div className="mx-auto w-40"><PizzaArt base={p.bases[0] ?? "tomate"} toppings={demo} /></div>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>Prix de la pizza de base<br /><span className="text-xs text-muted">pâte + sauce, avant les ingrédients</span></span>
            <input value={p.price} onChange={(e) => set({ price: e.target.value })} maxLength={20} className={input} />
          </label>
          <div>
            <p className="text-sm">Bases proposées</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PIZZA_BASES.map((b) => {
                const sel = p.bases.includes(b);
                return (
                  <button key={b} type="button" onClick={() => set({ bases: sel ? (p.bases.length > 1 ? p.bases.filter((x) => x !== b) : p.bases) : [...p.bases, b] })}
                    className={`rounded-full border px-3 py-1.5 text-sm ${sel ? "border-clic bg-clic/15" : "border-line text-muted"}`}>{sel ? "✓ " : ""}{BASE_INFO[b].label}</button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="text-sm">Ingrédients et prix <span className="text-xs text-muted">({p.toppings.length} choisis)</span></p>
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
              {PIZZA_TOPPINGS.map((id) => {
                const sel = has.has(id);
                return (
                  <li key={id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <button type="button" onClick={() => flip(id)} className={`flex flex-1 items-center gap-2 text-left text-sm ${sel ? "" : "text-muted"}`}>
                      <span className={`grid h-5 w-5 place-items-center rounded-md border text-[11px] ${sel ? "border-clic bg-clic text-white" : "border-line"}`}>{sel ? "✓" : ""}</span>
                      {TOPPING_INFO[id].label}
                    </button>
                    {sel && <input aria-label={`Prix ${TOPPING_INFO[id].label}`} value={has.get(id) ?? ""} maxLength={20} className={input}
                      onChange={(e) => set({ toppings: p.toppings.map((t) => (t.id === id ? { ...t, price: e.target.value } : t)) })} />}
                  </li>
                );
              })}
            </ul>
          </div>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>Ingrédients maximum par pizza</span>
            <select value={p.max} onChange={(e) => set({ max: Number(e.target.value) })} className="rounded-full border border-line bg-cream px-3 py-1.5 text-sm">
              {[4, 5, 6, 7, 8, 10, 12].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          {!priceCents(p.price) && <p className="rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Indiquez le prix de la pizza de base (ex. « 9 € »).</p>}
          <button type="button" disabled={busy || !priceCents(p.price) || !p.toppings.length} onClick={() => save({ pizza: { ...p, enabled: true } }, "Pizzas enregistrées ✓")}
            className="w-full rounded-full bg-clic py-2.5 text-sm font-medium text-white disabled:opacity-40">Enregistrer</button>
          <p className="text-xs leading-relaxed text-muted">Pour que le client paie en ligne, allumez « Commande à emporter » et choisissez « Payé en ligne ». Sinon il paie sur place.</p>
        </div>
      )}
    </Card>
  );
}

function GiftCard({ content, busy, save, stripeReady }: { content: SiteContent; busy: boolean; save: Save; stripeReady: boolean | null }) {
  const g = content.gift ?? { enabled: false, amounts: [30, 50, 100] };
  const [amounts, setAmounts] = useState(g.amounts);
  const [extra, setExtra] = useState("");
  const dirty = JSON.stringify(amounts) !== JSON.stringify(g.amounts);
  return (
    <Card title="Cartes cadeaux" text="Vos clients achètent une carte cadeau sur votre site et l'offrent tout de suite (code unique, prête à imprimer). Vous recevez l'argent, SiteClic garde 2 %."
      right={<Toggle on={g.enabled} label="Cartes cadeaux" disabled={busy}
        onClick={() => save({ gift: { enabled: !g.enabled, amounts } }, g.enabled ? "Cartes cadeaux retirées." : "Cartes cadeaux activées ✓")} />}>
      {g.enabled && (
        <>
          <p className="mt-3 text-xs text-muted">Montants proposés :</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {amounts.map((a) => (
              <button key={a} type="button" onClick={() => amounts.length > 1 && setAmounts(amounts.filter((x) => x !== a))}
                className="rounded-full border border-clic/50 bg-clic/10 px-3 py-1.5 text-sm">{a} € <span className="text-muted">✕</span></button>
            ))}
            {amounts.length < 5 && (
              <span className="flex items-center gap-1">
                <input value={extra} onChange={(e) => setExtra(e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" placeholder="75" aria-label="Autre montant"
                  className="w-16 rounded-full border border-line bg-cream px-3 py-1.5 text-sm outline-none" />
                <button type="button" className="rounded-full border border-line px-3 py-1.5 text-sm"
                  onClick={() => { const n = Number(extra); if (n >= 10 && n <= 500 && !amounts.includes(n)) setAmounts([...amounts, n].sort((a, b) => a - b)); setExtra(""); }}>+</button>
              </span>
            )}
          </div>
          {dirty && (
            <button type="button" disabled={busy} onClick={() => save({ gift: { enabled: true, amounts } }, "Montants enregistrés ✓")}
              className="mt-3 w-full rounded-full bg-clic py-2.5 text-sm font-medium text-white disabled:opacity-40">Enregistrer les montants</button>
          )}
          <StripeNote ready={stripeReady} />
          <Link href="/tableau-de-bord/commandes" className="mt-3 inline-block text-sm text-clic underline underline-offset-4">Voir les cartes vendues →</Link>
        </>
      )}
    </Card>
  );
}

function EnglishCard({ id, content, busy, onTranslated }: { id: string; content: SiteContent; busy: boolean; onTranslated: (c: SiteContent) => void }) {
  const [working, setWorking] = useState(false);
  const [msg, setMsg] = useState("");
  const done = content.translations?.enAt;
  async function go() {
    setWorking(true);
    setMsg("Traduction en cours… (environ 30 secondes)");
    const res = await fetch(`/api/sites/${id}/traduire`, { method: "POST" }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok && d?.content) { onTranslated(d.content); setMsg("Votre site existe maintenant en anglais ✓ Bouton « EN » en haut du site."); }
    else setMsg(d?.error || "La traduction a échoué. Réessayez.");
    setWorking(false);
  }
  return (
    <Card title="Mon site en anglais" text="Un bouton « EN » en haut de votre site pour les touristes. Traduit une fois par l'IA, en anglais soigné. Après une grosse modification, retraduisez en un geste.">
      {done && <p className="mt-2 text-xs text-emerald-300">Traduit le {new Date(done).toLocaleDateString("fr-FR")}</p>}
      <button type="button" disabled={busy || working} onClick={go}
        className="mt-3 w-full rounded-full bg-clic py-2.5 text-sm font-medium text-white disabled:opacity-40">
        {working ? "Traduction…" : done ? "Retraduire mon site" : "Traduire mon site en anglais"}
      </button>
      {msg && <p className="mt-2 text-xs text-muted" role="status">{msg}</p>}
    </Card>
  );
}
