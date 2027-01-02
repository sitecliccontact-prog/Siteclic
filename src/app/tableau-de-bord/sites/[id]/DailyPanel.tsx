"use client";

import { friendlyError } from "@/lib/errors";
import { Fragment, useEffect, useRef, useState } from "react";
import { celebrate } from "@/components/Celebration";
import { MicMissing } from "@/components/MicMissing";
import { useDictation } from "@/lib/hooks/useDictation";
import { bookingEnabled, specialIsFresh, type SiteContent } from "@/lib/site/schema";
import { AI_FREE, AI_PLANS } from "@/lib/pricing";
import { uploadVideo } from "@/lib/site/videos";
import { AiOfferCard } from "./AiOfferCard";
import { GuaranteeCard } from "./GuaranteeCard";
import { FloorEditor } from "./FloorEditor";
import { useShopCards } from "./ShopPanel";
import { useGrowCards } from "./GrowPanel";
import { useOptionsCards, useTeam } from "./OptionsPanel";
import { useEveningCards } from "./EveningOptionsPanel";
import { useNewOptionsCards, SlatePhoto } from "./NewOptionsPanel";
import { useMoreCards } from "./MorePanel";
import { OPTION_ORDER } from "./option-order";
import { KEY_OPTIONS } from "./trade-ideas";
import { isOn, shownFor, tradeOf, TRADE_NAMES } from "./option-trades";
import { speakNatural } from "@/lib/hooks/voice";

/* Menu du jour + réservations : mis en ligne tout de suite, sans IA (gratuit). */

type Props = { id: string; content: SiteContent; onSaved: (c: SiteContent) => void; beforeSave: () => Promise<void> };

async function saveSettings(id: string, body: object) {
  const res = await fetch(`/api/sites/${id}/reglages`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Enregistrement impossible. Réessayez.");
  return data.content as SiteContent;
}

export function DailyPanel({ id, content, onSaved, beforeSave }: Props) {
  const fresh = specialIsFresh(content);
  const [title, setTitle] = useState(content.special?.title || "Menu du jour");
  const [text, setText] = useState(fresh ? content.special?.text ?? "" : "");
  const [busy, setBusy] = useState<"menu" | "booking" | "assistant" | "video" | "floor" | "notes" | null>(null);
  const [msg, setMsg] = useState("");
  const voice = useDictation(setText);
  // Plat du jour changé par l'IA : la carte se met à jour.
  const specialKey = `${content.special?.date}|${content.special?.text}`;
  const lastSpecial = useRef(specialKey);
  useEffect(() => {
    if (lastSpecial.current === specialKey) return;
    lastSpecial.current = specialKey;
    setTitle(content.special?.title || "Menu du jour");
    setText(specialIsFresh(content) ? content.special?.text ?? "" : "");
  }, [specialKey, content]);
  const booking = bookingEnabled(content);
  const assistant = content.assistant?.enabled ?? false;
  const video = { enabled: false, url: "", clips: [] as string[], ...content.video };
  const fileRef = useRef<HTMLInputElement>(null);
  const clipRef = useRef<HTMLInputElement>(null);

  async function sendVideo(file: File | undefined) {
    if (!file) return;
    setBusy("video");
    setMsg("Envoi de la vidéo… (gardez l'appli ouverte)");
    try {
      const url = await uploadVideo(file, id);
      setBusy(null);
      await run("video", { video: { ...video, enabled: true, url } }, "Vidéo en ligne ✓");
    } catch (e) {
      setMsg(friendlyError(e, "Envoi impossible."));
      setBusy(null);
    }
  }

  // Petits clips : envoyés un par un, puis SiteClic les monte en film.
  async function sendClips(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, 5 - video.clips.length);
    if (!list.length) return;
    setBusy("video");
    const added: string[] = [];
    try {
      for (const [k, f] of list.entries()) {
        setMsg(`Envoi du clip ${k + 1} sur ${list.length}… (gardez l'appli ouverte)`);
        added.push(await uploadVideo(f, id));
      }
    } catch (e) {
      setMsg(friendlyError(e, "Envoi impossible."));
    }
    setBusy(null);
    if (added.length) {
      await run("video", { video: { enabled: true, url: "", clips: [...video.clips, ...added] } },
        added.length > 1 ? `${added.length} clips ajoutés ✓ Votre film est prêt.` : "Clip ajouté ✓ Votre film est prêt.");
    }
  }

  const [notes, setNotes] = useState(content.assistant?.notes ?? "");
  const notesVoice = useDictation(setNotes);
  async function run(kind: "menu" | "booking" | "assistant" | "video" | "floor" | "notes", body: object, ok: string) {
    setBusy(kind);
    setMsg("");
    try {
      await beforeSave();
      onSaved(await saveSettings(id, body));
      setMsg(ok);
      if (ok.includes("✓")) celebrate(ok.split(" ✓")[0].replace("C'est sur votre site", "Menu du jour en ligne"));
    } catch (e) {
      setMsg(friendlyError(e, "Enregistrement impossible."));
    } finally {
      setBusy(null);
    }
  }

  const save = (body: object, ok: string) => run("notes", body, ok);
  const team = useTeam();
  const q = { id, content, busy: busy !== null, save, onSaved, team };
  const more = useMoreCards(q);
  const grow = useGrowCards({ ...q, onContent: onSaved });
  const shop = useShopCards({ ...q, onTranslated: onSaved });
  const opts = useOptionsCards(q);
  const extra = useNewOptionsCards(q);
  const evening = useEveningCards(q);
  const own: Record<string, React.ReactNode> = {
    menu: (
      <div className="rounded-2xl border border-clic/40 bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-medium">Menu du jour</p>
          {fresh && <span className="flex items-center gap-1.5 text-xs text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />Affiché aujourd&apos;hui</span>}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">Écrivez ou dictez votre menu : il apparaît en haut de votre site, tout de suite, et disparaît tout seul le lendemain.</p>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} aria-label="Titre"
          className="mt-3 w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60" />
        <div className="relative mt-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1200}
            placeholder={voice.listening ? "Je vous écoute…" : "Ex.\nEntrée : velouté de potimarron\nPlat : daube provençale\nDessert : tarte au citron\nFormule 18 €"}
            className="w-full resize-y rounded-xl border border-line bg-cream px-3 py-2.5 pr-14 text-[15px] leading-relaxed outline-none focus:border-ink/60" />
          {voice.missing && <MicMissing className="absolute right-2 top-2 h-10 w-10" />}
          {voice.supported && (
            <button type="button" onClick={() => (voice.listening ? voice.stop() : voice.start(text, "long"))}
              aria-label={voice.listening ? "Arrêter la dictée" : "Dicter le menu"}
              className={`absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full border transition ${voice.listening ? "border-clic bg-clic text-onclic" : "border-line text-muted hover:text-ink"}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {voice.listening ? <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /> : <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>}
              </svg>
            </button>
          )}
        </div>
        {voice.error && <p className="mt-1 text-xs text-red-400">{voice.error}</p>}
        {/* Jury n°38 : beaucoup de menus se ressemblent d'un jour à l'autre. */}
        {!fresh && !text.trim() && content.special?.text?.trim() && (
          <button type="button" onClick={() => { setTitle(content.special?.title || "Menu du jour"); setText(content.special?.text ?? ""); }}
            className="mt-2 rounded-full border border-line px-3.5 py-2 text-sm text-muted hover:border-ink/40 hover:text-ink">↺ Reprendre le dernier menu</button>
        )}
        <SlatePhoto id={id} onRead={(t, x) => { setTitle(t); setText(x); }} />
        <div className="mt-3 flex items-center gap-3">
          <button type="button" disabled={busy !== null || !text.trim()}
            onClick={() => run("menu", { special: { title, text } }, "C'est sur votre site ✓")}
            className="flex-1 rounded-full bg-clic py-2.5 text-sm font-medium text-onclic disabled:opacity-40">
            {busy === "menu" ? "Envoi…" : fresh ? "Mettre à jour" : "Afficher sur mon site"}
          </button>
          {fresh && (
            <button type="button" disabled={busy !== null} onClick={() => { setText(""); run("menu", { special: null }, "Menu du jour retiré."); }}
              className="text-sm text-muted underline underline-offset-4">Retirer</button>
          )}
        </div>
      </div>
    ),
    booking: (
      <div className="space-y-3">
        <Switch title="Réservation de table" on={booking} disabled={busy !== null}
          text="Un bouton « Réserver » sur votre site : le client remplit un petit formulaire (jour, heure, nombre de personnes), sans plan de salle. Seules vos heures d'ouverture sont proposées. Les demandes arrivent dans votre tableau des réservations, et le client reçoit un e-mail quand vous confirmez."
          onToggle={() => run("booking", { booking: { enabled: !booking } }, booking ? "Réservation désactivée." : "Réservation activée ✓")} />
        {booking && (
          <CapacityField key={content.booking?.maxPerService ?? 0} value={content.booking?.maxPerService ?? 0} busy={busy !== null}
            onSave={(n) => run("booking", { booking: { maxPerService: n } }, n ? `C'est noté : ${n} couverts maximum par service ✓` : "Plus de limite de places.")} />
        )}
        {booking && (
          <BookingRules groupMax={content.booking?.groupMax ?? 8} lastBefore={content.booking?.lastBefore ?? 30} busy={busy !== null}
            onSave={(patch, msg) => run("booking", { booking: patch }, msg)} />
        )}
      </div>
    ),
    assistant: (
      <Switch title="Assistant IA pour vos clients" on={assistant} disabled={busy !== null}
        text={`Un bouton « Une question ? » sur votre site : l'IA répond à l'écrit ou à l'oral (horaires, carte) et prend les réservations. ${AI_FREE} conversations offertes, puis des packs à partir de ${AI_PLANS[0].price}.`}
        onToggle={() => run("assistant", { assistant: { enabled: !assistant } }, assistant ? "Assistant désactivé." : "Assistant activé ✓ Essayez-le dans « Voir ».")} />
    ),
    aiOffer: (assistant || booking) && <AiOfferCard id={id} />,
    voice: (assistant || booking) && (
        <div className="rounded-2xl border border-line bg-card p-4">
          <p className="font-medium">Voix de l&apos;assistant</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {(["femme", "homme"] as const).map((v) => (
              <button key={v} type="button" disabled={busy !== null}
                onClick={() => run("notes", { assistant: { voice: v } }, v === "homme" ? "Voix d'homme choisie ✓" : "Voix de femme choisie ✓")}
                className={`rounded-full border px-4 py-2 text-sm ${(content.assistant?.voice ?? "femme") === v ? "border-clic bg-clic/15 text-ink" : "border-line text-muted"}`}>
                {v === "homme" ? "Homme" : "Femme"}
              </button>
            ))}
            <button type="button" className="ml-auto rounded-full border border-line px-4 py-2 text-sm hover:border-ink/50"
              onClick={async () => {
                const r = await fetch("/api/voix/bonjour", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brand: content.brand.name.slice(0, 60), booking }) }).catch(() => null);
                const d = r?.ok ? await r.json() : { text: `Bonjour, ${content.brand.name}, je vous écoute !`, sig: "" };
                void speakNatural(d.text, d.sig, content.assistant?.voice ?? "femme");
              }}>
              ▶ Écouter
            </button>
          </div>
          <p className="mt-5 font-medium">L&apos;assistant connaît…</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">Tout est coché : il le sait déjà, rien à recopier. Décochez ce qu&apos;il ne doit pas dire.</p>
          <div className="mt-2 grid gap-1.5">
            {KNOW_LIST.map(([key, label]) => {
              const on = content.assistant?.know?.[key] !== false;
              return (
                <label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px]">
                  <input type="checkbox" checked={on} disabled={busy !== null} className="h-5 w-5 accent-[var(--clic,#f97316)]"
                    onChange={() => run("notes", { assistant: { know: { [key]: !on } } }, on ? `${label} : l'assistant n'en parlera plus.` : `${label} : l'assistant le sait ✓`)} />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
          <p className="mt-5 font-medium">Ce que l&apos;assistant doit savoir en plus</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            L&apos;assistant connaît déjà tout votre site : carte, prix, horaires, menu du jour. Ajoutez ici le reste, comme vous l&apos;expliqueriez à un nouveau serveur : allergènes, parking, groupes, chiens, plats végétariens…
          </p>
          {content.hours.length === 0 && (
            <p className="mt-2 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
              Votre site n&apos;a pas encore d&apos;horaires. Ajoutez-les dans « Horaires » plus bas (ou écrivez-les ici) pour que l&apos;assistant puisse répondre et vérifier les réservations.
            </p>
          )}
          <div className="relative mt-3">
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={3000}
              placeholder={"Ex.\nOuvert du mardi au dimanche, 12h-14h30 et 19h-22h30.\nParking gratuit à 50 m.\nPlats sans gluten sur demande.\nGroupes jusqu'à 20 personnes."}
              className="w-full resize-y rounded-xl border border-line bg-cream px-3 py-2.5 pr-14 text-[15px] leading-relaxed outline-none focus:border-ink/60" />
            {notesVoice.missing && <MicMissing className="absolute right-2 top-2 h-10 w-10" />}
            {notesVoice.supported && (
              <button type="button" onClick={() => (notesVoice.listening ? notesVoice.stop() : notesVoice.start(notes, "long"))}
                aria-label={notesVoice.listening ? "Arrêter la dictée" : "Dicter"}
                className={`absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full border transition ${notesVoice.listening ? "border-clic bg-clic text-onclic" : "border-line text-muted hover:text-ink"}`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {notesVoice.listening ? <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /> : <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>}
                </svg>
              </button>
            )}
          </div>
          <button type="button" disabled={busy !== null || notes === (content.assistant?.notes ?? "")}
            onClick={() => run("notes", { assistant: { notes } }, "C'est noté ✓ L'assistant le sait maintenant.")}
            className="mt-2 w-full rounded-full bg-clic py-2.5 text-sm font-medium text-onclic disabled:opacity-40">
            {busy === "notes" ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      ),
    guarantee: booking && (
        <GuaranteeCard id={id} content={content} busy={busy !== null}
          onSave={(pay) => run("booking", { booking: { pay } }, pay.mode === "aucun" ? "Réservation sans paiement." : "Réglage du paiement enregistré ✓")} />
      ),
    floor: booking && (
        <FloorEditor key={content.floor?.tables.length ?? 0} enabled={content.floor?.enabled ?? false} tables={content.floor?.tables ?? []} busy={busy !== null}
          onSave={(floor) => run("floor", { floor }, floor.enabled ? "Plan de salle en ligne ✓" : "Plan de salle retiré.")} />
      ),
    video: (
      <div className="rounded-2xl border border-line bg-card p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-medium">Vidéo de présentation</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">Une vidéo qui se lance toute seule sur votre site, sans le son. Pas de vidéo montée ? SiteClic fait le film pour vous avec vos petits clips ou vos photos.</p>
          </div>
          <button type="button" role="switch" aria-checked={video.enabled} aria-label="Vidéo de présentation" disabled={busy !== null}
            onClick={() => run("video", { video: { ...video, enabled: !video.enabled } }, video.enabled ? "Vidéo retirée du site." : "Vidéo ajoutée ✓ Regardez dans « Voir ».")}
            className={`relative h-7 w-12 shrink-0 rounded-full transition ${video.enabled ? "bg-clic" : "bg-ink/15"}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${video.enabled ? "left-6" : "left-1"}`} />
          </button>
        </div>
        {video.enabled && (video.url ? (
          <div className="mt-3 space-y-2">
            <p className="text-sm">Votre vidéo est sur le site.</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy !== null} onClick={() => fileRef.current?.click()}
                className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink/60 disabled:opacity-40">
                {busy === "video" ? "Envoi…" : "Changer de vidéo"}
              </button>
              <button type="button" disabled={busy !== null} onClick={() => run("video", { video: { ...video, url: "" } }, "Film automatique remis ✓")}
                className="text-sm text-muted underline underline-offset-4">Utiliser le film automatique</button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <div className="rounded-xl border border-clic/30 bg-clic/5 p-3">
              <p className="text-sm font-medium">Film automatique</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Filmez 3 à 5 petits moments de 5 secondes avec votre téléphone : la salle, un plat qu&apos;on dresse, l&apos;équipe, la devanture…
                SiteClic les monte en film avec vos textes et votre nom. Sans clip, le film est fait avec vos photos.
              </p>
              {video.clips.length > 0 && (
                <div className="mt-3 grid grid-cols-5 gap-1.5">
                  {video.clips.map((c, k) => (
                    <div key={c} className="relative aspect-[3/4] overflow-hidden rounded-lg bg-black">
                      <video src={`${c}#t=0.5`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                      <button type="button" disabled={busy !== null} aria-label={`Retirer le clip ${k + 1}`}
                        onClick={() => run("video", { video: { ...video, clips: video.clips.filter((x) => x !== c) } }, "Clip retiré.")}
                        className="absolute right-0.5 top-0.5 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-xs text-white">✕</button>
                    </div>
                  ))}
                </div>
              )}
              {video.clips.length < 5 && (
                <button type="button" disabled={busy !== null} onClick={() => clipRef.current?.click()}
                  className="mt-3 w-full rounded-full bg-clic py-2.5 text-sm font-medium text-onclic disabled:opacity-40">
                  {busy === "video" ? "Envoi…" : video.clips.length ? `+ Ajouter un clip (${video.clips.length}/5)` : "+ Ajouter mes petits clips"}
                </button>
              )}
            </div>
            <button type="button" disabled={busy !== null} onClick={() => fileRef.current?.click()}
              className="text-sm text-muted underline underline-offset-4">Ou mettre une vidéo déjà montée</button>
          </div>
        ))}
        <input ref={fileRef} type="file" accept="video/*" hidden onChange={(e) => { void sendVideo(e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={clipRef} type="file" accept="video/*" multiple hidden onChange={(e) => { void sendClips(e.target.files); e.target.value = ""; }} />
      </div>
    ),
  };
  const cards: Record<string, React.ReactNode> = { ...own, ...more, ...grow, ...shop, ...opts, ...extra, ...evening };

  // Jury n°9 : d'abord les options de SON métier ; le reste derrière « Voir toutes les options ».
  const trade = tradeOf(content);
  const shown = shownFor(trade);
  const first = (k: string) => !shown || shown.has(k) || isOn(content, k);
  // Jury-500 n°233 : l'option clé du métier (rendez-vous pour une coiffeuse…) passe tout en haut.
  const key = trade ? KEY_OPTIONS[trade] : [];
  const order: [string, string[]][] = OPTION_ORDER.map(([section, keys], i) =>
    [section, i === 0 ? [...key, ...keys.filter((k) => !key.includes(k))] : keys.filter((k) => !key.includes(k))]);
  const sections = (pick: (k: string) => boolean) =>
    order.map(([section, keys]) => [section, keys.filter((k) => pick(k) && cards[k])] as const).filter(([, keys]) => keys.length);
  const main = sections(first);
  const rest = shown ? sections((k) => !first(k)) : [];
  const restCount = rest.reduce((n, [, keys]) => n + keys.length, 0);
  const list = (groups: typeof main) => groups.map(([section, keys]) => (
    <Fragment key={section}>
      <p className="!mt-6 px-1 text-xs font-medium uppercase tracking-[0.18em] text-muted">{section}</p>
      {keys.map((k) => <Fragment key={k}>{cards[k]}</Fragment>)}
    </Fragment>
  ));

  return (
    <div className="space-y-2">
      {trade && <p className="px-1 pt-1 text-xs text-muted">Options choisies pour votre métier : <span className="text-ink">{TRADE_NAMES[trade]}</span>.</p>}
      {list(main)}
      {restCount > 0 && (
        <details data-more-options className="group !mt-8">
          <summary className="cursor-pointer list-none rounded-full border border-line px-5 py-3 text-center text-sm font-medium hover:border-ink/40">
            <span className="group-open:hidden">Voir toutes les options ({restCount} de plus)</span>
            <span className="hidden group-open:inline">Masquer les autres options</span>
          </summary>
          <div className="space-y-2">{list(rest)}</div>
        </details>
      )}
      {msg && <p className="px-1 text-xs text-muted" role="status">{msg}</p>}
    </div>
  );
}

function Switch({ title, text, on, disabled, onToggle }: { title: string; text: string; on: boolean; disabled: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-card p-4">
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{text}</p>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label={title} disabled={disabled} onClick={onToggle}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-clic" : "bg-ink/15"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
      </button>
    </div>
  );
}

/** Cases « L'assistant connaît… » : la même liste pour tous les commerces. */
const KNOW_LIST: [string, string][] = [
  ["horaires", "Les horaires d'ouverture"],
  ["fermetures", "Les fermetures et horaires des fêtes"],
  ["menu_du_jour", "Le menu du jour (ou l'offre du jour)"],
  ["carte", "La carte, les prestations et les prix"],
  ["adresse", "L'adresse"],
  ["telephone", "Le numéro de téléphone"],
  ["email", "L'adresse e-mail"],
  ["presentation", "La présentation de la maison"],
  ["reseaux", "Les réseaux sociaux"],
];

/** Jury n°6 : nombre de couverts maximum par service (midi, soir). Au-delà, le site et l'assistant disent « complet ». */
/** Jury-500 n°131 et 205 : taille maximale d'un groupe en ligne, et dernière réservation avant la fermeture. */
function BookingRules({ groupMax, lastBefore, busy, onSave }: { groupMax: number; lastBefore: number; busy: boolean; onSave: (patch: { groupMax?: number; lastBefore?: number }, msg: string) => void }) {
  const [g, setG] = useState(String(groupMax));
  const n = Math.max(2, Math.min(100, Math.floor(Number(g) || 0)));
  const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}` : `${m} min`);
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="font-medium">Groupes</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">Au-delà de ce nombre de personnes, votre site affiche « Pour les groupes, appelez-nous » avec le bouton pour appeler.</p>
      <div className="mt-3 flex items-center gap-2">
        <input inputMode="numeric" value={g} onChange={(e) => setG(e.target.value.replace(/\D/g, "").slice(0, 3))}
          className="w-20 rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60" aria-label="Personnes maximum en ligne" />
        <span className="text-sm text-muted">personnes maximum en ligne</span>
        <button type="button" disabled={busy || n === groupMax} onClick={() => onSave({ groupMax: n }, `C'est noté : au-delà de ${n} personnes, on vous appelle ✓`)}
          className="ml-auto rounded-full bg-clic px-4 py-2.5 text-sm font-medium text-onclic disabled:opacity-40">OK</button>
      </div>
      <p className="mt-5 font-medium">Dernière réservation</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">Combien de temps avant la fermeture de chaque service (le midi, le soir) on peut encore réserver.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {[30, 60, 90].map((m) => (
          <button key={m} type="button" disabled={busy} aria-pressed={lastBefore === m}
            onClick={() => m !== lastBefore && onSave({ lastBefore: m }, `C'est noté : dernière réservation ${hm(m)} avant la fermeture ✓`)}
            className={`rounded-full border px-4 py-2 text-sm ${lastBefore === m ? "border-clic bg-clic/15 text-ink" : "border-line text-muted"}`}>
            {hm(m)} avant
          </button>
        ))}
      </div>
    </div>
  );
}

function CapacityField({ value, busy, onSave }: { value: number; busy: boolean; onSave: (n: number) => void }) {
  const [v, setV] = useState(value ? String(value) : "");
  const n = Math.max(0, Math.min(2000, Math.floor(Number(v) || 0)));
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="font-medium">Places maximum par service</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Combien de couverts au plus pour un service (le midi, le soir). Quand c&apos;est plein, votre site et l&apos;assistant disent que c&apos;est complet. Laissez vide pour ne pas limiter.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <input inputMode="numeric" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="Ex. 40"
          className="w-28 rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60" />
        <span className="text-sm text-muted">couverts</span>
        <button type="button" disabled={busy || n === value} onClick={() => onSave(n)}
          className="ml-auto rounded-full bg-clic px-4 py-2.5 text-sm font-medium text-onclic disabled:opacity-40">
          Enregistrer
        </button>
      </div>
    </div>
  );
}
