"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { THEMES } from "@/components/site/themes";
import { memo, useDeferredValue, useEffect, useRef, useState } from "react";
import { TrialPassButton } from "@/components/BillingButtons";
import { PublishButton, type PublishState } from "@/components/PublishButton";
import { SharePreviewButton } from "@/components/SharePreviewButton";
import { EditPacksPanel } from "./EditPacksPanel";
import { DownloadSite } from "./DownloadSite";
import { SelfHostCard } from "./SelfHostCard";
import { SiteScore } from "./SiteScore";
import { StaleTranslation } from "./StaleTranslation";
import { PhoneHint } from "@/components/PhoneHint";
import { OptionSearch } from "./OptionSearch";
import { celebrate } from "@/components/Celebration";
import { friendlyError } from "@/lib/errors";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { THEME_LABELS } from "@/lib/site/theme-labels";
import { MicMissing } from "@/components/MicMissing";
import { parseDays, parseTimes } from "@/lib/site/open-now";
import { useDictation } from "@/lib/hooks/useDictation";
import { speak, stopSpeaking } from "@/lib/hooks/speak";
import { MAX_PHOTOS, uploadPhoto } from "@/lib/site/photos";
import { keepExtras, type SiteContent } from "@/lib/site/schema";
import { tradeOf } from "./option-trades";
import { faqIdeasFor, suggestionsFor } from "./trade-ideas";

// Les gros panneaux de « Modifier moi-même » ne sont téléchargés qu'au besoin : l'éditeur s'ouvre plus vite sur téléphone.
const loadDaily = () => import("./DailyPanel");
const loadColors = () => import("./ColorStudio");
const PanelLoading = () => <div className="mx-auto my-10 h-6 w-6 animate-spin rounded-full border-2 border-white/15 border-t-clic" aria-label="Chargement…" />;
const DailyPanel = dynamic(() => loadDaily().then((m) => m.DailyPanel), { loading: PanelLoading });
const ColorStudio = dynamic(() => loadColors().then((m) => m.ColorStudio), { loading: PanelLoading });

// L'aperçu ne se redessine que si le site a changé (et jamais pendant la frappe).
const LiveSite = memo(SiteRenderer);

type Tab = "ia" | "main" | "packs" | "apercu";
type Msg = { from: "moi" | "ia"; text: string; subscribe?: boolean; pass?: boolean; packs?: boolean; image?: string; edited?: boolean };
type SaveState = "ok" | "saving" | "error";

const WELCOME: Msg = { from: "ia", text: "Que voulez-vous changer ? Écrivez ou parlez. Par exemple : « On ferme à 19h le samedi »." };

/** Première section du site qui a changé (pour la montrer), ou null. */
function changedSection(a: SiteContent, b: SiteContent): string | null {
  const diff = (k: keyof SiteContent) => JSON.stringify(a[k]) !== JSON.stringify(b[k]);
  const where: [string, (keyof SiteContent)[]][] = [
    ["offre", ["offer"]], ["infos", ["hours", "contact", "specialHours", "practical", "links"]], ["menu-du-jour", ["special"]],
    ["avis", ["reviews"]], ["offre-du-moment", ["promo"]], ["maison", ["about", "highlights"]], ["top", ["hero", "brand", "photos", "theme", "look", "notice"]],
  ];
  return where.find(([, keys]) => keys.some(diff))?.[0] ?? null;
}



export function Editor({ id, initial, publish, tab: firstTab }: { id: string; initial: SiteContent; publish: PublishState; tab?: Tab }) {
  const [content, setContent] = useState<SiteContent>(initial);
  const shown = useDeferredValue(content);
  const [history, setHistory] = useState<SiteContent[]>([]);
  const [tab, setTab] = useState<Tab>(firstTab ?? "ia");
  // « Modifier moi-même » n'est construit qu'à la première ouverture (puis reste ouvert).
  const [mainSeen, setMainSeen] = useState(firstTab === "main");
  useEffect(() => { if (tab === "main") setMainSeen(true); }, [tab]);
  // Une fois l'éditeur affiché, on prépare ces panneaux en arrière-plan : l'onglet s'ouvrira sans attendre.
  useEffect(() => {
    const t = setTimeout(() => { loadDaily().catch(() => null); loadColors().catch(() => null); }, 2500);
    return () => clearTimeout(t);
  }, []);
  const [save, setSave] = useState<SaveState>("ok");
  const [changed, setChanged] = useState(publish.hasChanges);
  const [online, setOnline] = useState(publish.online);
  // Jury-500 n°119 : rappel en quittant l'éditeur quand des modifications ne sont pas encore en ligne.
  const [leaveAsk, setLeaveAsk] = useState(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsaved = useRef<SiteContent | null>(null);

  async function saveNow(next: SiteContent) {
    const res = await fetch(`/api/sites/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: next }),
    }).catch(() => null);
    if (res?.ok && unsaved.current === next) unsaved.current = null;
    if (!res?.ok) unsaved.current ??= next;
    setSave(res?.ok ? "ok" : "error");
  }

  // Fermer la page pendant un enregistrement : le navigateur prévient d'abord.
  useEffect(() => {
    if (save === "ok") return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  // Enregistrement automatique, une seconde après la dernière modification à la main.
  function queueSave(next: SiteContent) {
    if (pending.current) clearTimeout(pending.current);
    setSave("saving");
    setChanged(true);
    unsaved.current = next;
    pending.current = setTimeout(() => saveNow(next), 1000);
  }

  // Avant de publier : on enregistre tout de suite la dernière frappe.
  async function flush() {
    if (pending.current) clearTimeout(pending.current);
    if (unsaved.current) await saveNow(unsaved.current);
  }

  function edit(fn: (draft: SiteContent) => void) {
    const next = structuredClone(content);
    fn(next);
    setContent(next);
    queueSave(next);
  }

  // Garde une version pour « Annuler » (une seule par série de frappes rapprochées).
  const lastSnapshot = useRef(0);
  function remember(force = false) {
    const now = Date.now();
    if (!force && now - lastSnapshot.current < 3000) return;
    lastSnapshot.current = now;
    setHistory((h) => [...h.slice(-19), content]);
  }

  // Ajoute des photos envoyées par le client et les enregistre tout de suite.
  async function addPhotos(urls: string[], asCover = false) {
    remember(true);
    const next = structuredClone(content);
    next.photos = (asCover ? [...urls, ...next.photos] : [...next.photos, ...urls]).slice(0, MAX_PHOTOS);
    setContent(next);
    queueSave(next);
    await flush();
  }

  // Dernière modification par l'IA : sert à montrer ce qui a changé et à l'annuler.
  const [aiEdit, setAiEdit] = useState<{ before: SiteContent; after: SiteContent } | null>(null);
  const preview = useRef<HTMLElement>(null);
  const [flash, setFlash] = useState<string | null>(null);
  useEffect(() => {
    // Sur téléphone, on attend que l'onglet « Voir » soit ouvert.
    if (!flash || shown !== content || !preview.current?.offsetParent) return;
    const el = preview.current.querySelector<HTMLElement>(`#${flash}`);
    setFlash(null);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("sc-flash");
    setTimeout(() => el.classList.remove("sc-flash"), 2600);
  }, [flash, tab, shown, content]);

  async function undoAi(): Promise<boolean> {
    if (!aiEdit) return false;
    setContent(aiEdit.before);
    queueSave(aiEdit.before);
    setHistory((h) => (h.at(-1) === aiEdit.before ? h.slice(0, -1) : h));
    setAiEdit(null);
    const res = await fetch(`/api/sites/${id}/ia`, { method: "DELETE" }).then((r) => r.json()).catch(() => ({}));
    return Boolean(res.back);
  }

  function undo() {
    const prev = history.at(-1);
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setContent(prev);
    queueSave(prev);
  }

  return (
    <div className="flex h-dvh flex-col">
      {/* Barre du haut : tient sur une ligne même sur un petit téléphone (icônes sur téléphone, textes sur ordinateur). */}
      <header className="flex items-center gap-1.5 border-b border-line px-2.5 py-2 sm:gap-3 sm:px-4 sm:py-3">
        <Link href="/tableau-de-bord" aria-label="Mes sites"
          onClick={(e) => { if (online && changed) { e.preventDefault(); setLeaveAsk(true); } }}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-white/5 hover:text-ink sm:h-auto sm:w-auto sm:whitespace-nowrap sm:rounded-none sm:text-sm sm:hover:bg-transparent">
          <svg className="sm:hidden" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>
          <span className="hidden sm:inline">← Mes sites</span>
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:justify-center">
          <p className="min-w-0 truncate font-display text-[15px] font-bold sm:text-base">{content.brand.name}</p>
          {save === "error" ? (
            <button onClick={() => unsaved.current && saveNow(unsaved.current)} role="alert"
              className="shrink-0 rounded-full bg-red-500/15 px-2.5 py-1 text-xs font-medium text-red-300">
              <span className="sm:hidden">Réessayer</span><span className="hidden sm:inline">Non enregistré · Réessayer</span>
            </button>
          ) : (
            <span className="shrink-0 text-xs text-muted" aria-live="polite">
              <span className={`inline-block h-2 w-2 rounded-full sm:hidden ${save === "saving" ? "animate-pulse bg-amber-400" : "bg-emerald-400"}`}
                title={save === "saving" ? "Enregistrement…" : "Enregistré"} />
              <span className="hidden sm:inline">{save === "saving" ? "Enregistrement…" : "Enregistré ✓"}</span>
            </span>
          )}
        </div>
        <button onClick={undo} disabled={!history.length} aria-label="Annuler la dernière modification" title="Annuler"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-xs font-medium transition disabled:opacity-30 sm:h-auto sm:w-auto sm:px-3 sm:py-1.5">
          <svg className="sm:hidden" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 010 11H11" /></svg>
          <span className="hidden sm:inline">Annuler</span>
        </button>
        <Link href={`/apercu/${id}`} className="hidden rounded-full border border-line px-3 py-1.5 text-xs font-medium sm:inline-block">Aperçu</Link>
        {!online && <SharePreviewButton id={id} compact iconOnPhone className="grid h-9 w-9 place-items-center rounded-full border border-line text-xs font-medium disabled:opacity-60 sm:h-auto sm:w-auto sm:px-3 sm:py-1.5" />}
        <PublishButton id={id} initial={{ ...publish, hasChanges: changed, brand: content.brand.name, city: content.contact.address }}
          beforePublish={flush} onPublished={() => { setChanged(false); setOnline(true); }} compact
          missing={[
            !content.contact.phone?.trim() && "votre téléphone",
            !content.contact.address?.trim() && "votre adresse",
            !(content.hours ?? []).some((h) => h.time?.trim()) && "vos horaires",
          ].filter((x): x is string => Boolean(x))}
          onFix={() => setTab("main")} />
      </header>
      {leaveAsk && (
        <div role="dialog" aria-modal="true" aria-label="Modifications pas encore publiées"
          className="fixed inset-0 z-50 grid place-items-end bg-black/60 p-3 sm:place-items-center" onClick={() => setLeaveAsk(false)}>
          <div className="w-full max-w-sm rounded-3xl border border-line bg-[#141414] p-5" onClick={(e) => e.stopPropagation()}>
            <p className="font-display text-lg font-semibold">Vos modifications ne sont pas encore en ligne</p>
            <p className="mt-1.5 text-sm text-muted">Vos clients voient encore l&apos;ancienne version. Touchez « Publier » en haut pour les mettre en ligne.</p>
            <div className="mt-4 grid gap-2">
              <button onClick={() => setLeaveAsk(false)} className="rounded-full bg-[#ff5b1f] py-3 font-medium text-onclic">Rester et publier</button>
              <Link href="/tableau-de-bord" className="rounded-full border border-line py-3 text-center text-sm font-medium">Quitter quand même</Link>
            </div>
          </div>
        </div>
      )}

      {/* Onglets (téléphone) */}
      <nav className="grid grid-cols-[.75fr_1fr_1.35fr_.7fr] border-b border-line text-sm lg:hidden">
        {([["packs", "Packs"], ["ia", "Écrire à l'IA"], ["main", "Modifier moi-même"], ["apercu", "Voir"]] as [Tab, string][]).map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`whitespace-nowrap px-0.5 py-3 text-[12px] font-medium transition sm:text-sm ${tab === t ? "border-b-2 border-clic text-ink" : "text-muted"}`}>
            {l}
          </button>
        ))}
      </nav>

      <div className="flex min-h-0 flex-1">
        {/* Panneau d'édition */}
        <aside className={`${tab === "apercu" ? "hidden" : "flex"} w-full flex-col border-line lg:flex lg:w-[440px] lg:shrink-0 lg:border-r`}>
          <div className="hidden border-b border-line lg:grid lg:grid-cols-3">
            {([["packs", "Packs"], ["ia", "Écrire à l'IA"], ["main", "Modifier moi-même"]] as [Tab, string][]).map(([t, l]) => (
              <button key={t} onClick={() => setTab(t)}
                className={`py-3 text-sm font-medium ${tab === t || (t === "ia" && tab === "apercu") ? "border-b-2 border-clic" : "text-muted"}`}>
                {l}
              </button>
            ))}
          </div>
          {/* Sur téléphone : une ligne pour le bouton « ? », qui ne cache plus le texte (jury 29/12 n°35). */}
          <p className="flex h-12 shrink-0 items-center gap-2 border-b border-line pl-4 pr-16 text-xs text-muted lg:hidden">
            <span className={`h-2 w-2 shrink-0 rounded-full ${online ? "bg-emerald-400" : "bg-amber-400"}`} />
            <span className="truncate">{online ? (changed ? "En ligne · changements à publier" : "Votre site est en ligne") : "Aperçu : pas encore en ligne"}</span>
          </p>
          <StaleTranslation id={id} content={shown} toPublish={online && changed} beforeSend={flush}
            onDone={(translations) => setContent((prev) => ({ ...prev, translations }))} />
          {/* Les deux panneaux restent ouverts : la discussion avec l'IA n'est pas perdue en changeant d'onglet. */}
          <div className={`${tab === "main" ? "flex" : "hidden"} min-h-0 flex-1 flex-col`}>
            {(mainSeen || tab === "main") && <ManualPanel id={id} content={content} score={<SiteScore content={content} online={online} />} edit={(fn) => { remember(); edit(fn); }} addPhotos={addPhotos}
              daily={<DailyPanel id={id} content={content} beforeSave={flush}
                onSaved={(c) => setContent((prev) => ({ ...keepExtras(c, prev), look: prev.look, links: prev.links, faq: prev.faq }))} />} />}
          </div>
          {tab === "packs" && (
            <div className="flex min-h-0 flex-1 flex-col">
              <EditPacksPanel id={id} />
            </div>
          )}
          <div className={`${tab === "main" || tab === "packs" ? "hidden" : "flex"} min-h-0 flex-1 flex-col`}>
            <AiPanel id={id} suggestions={suggestionsFor(tradeOf(content))} onPacks={() => setTab("packs")} onManual={() => setTab("main")} photoCount={content.photos.length} beforeSend={flush} addPhotos={addPhotos}
              canUndo={Boolean(aiEdit && aiEdit.after === content)} onUndo={undoAi} onShow={() => { setTab("apercu"); }}
              onResult={(c) => { remember(true); setAiEdit({ before: content, after: c }); setFlash(changedSection(content, c)); setContent(c); setChanged(true); }} />
          </div>
        </aside>

        {/* Aperçu en direct */}
        <section ref={preview} className={`${tab === "apercu" ? "block" : "hidden"} min-w-0 flex-1 overflow-y-auto bg-sand lg:block`}>
          <div className="lg:p-6">
            <div className="overflow-clip lg:rounded-2xl lg:border lg:border-line lg:shadow-2xl">
              <LiveSite content={shown} siteId={id} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------- Écrire à l'IA ---------- */

type AiProps = {
  id: string;
  photoCount: number;
  onResult: (c: SiteContent) => void;
  beforeSend: () => Promise<void>;
  addPhotos: (urls: string[], asCover?: boolean) => Promise<void>;
  onPacks: () => void;
  onManual: () => void;
  suggestions: string[];
  /** La dernière modification par l'IA peut encore être annulée (rien d'autre n'a changé depuis). */
  canUndo: boolean;
  onUndo: () => Promise<boolean>;
  onShow: () => void;
};

function AiPanel({ id, photoCount, onResult, beforeSend, addPhotos, onPacks, onManual, suggestions, canUndo, onUndo, onShow }: AiProps) {
  // Jury-500 n°63 : combien de modifications par l'IA il reste (rien pour l'équipe SiteClic, sans limite).
  const [left, setLeft] = useState<number | null>(null);
  const refreshLeft = () => {
    fetch("/api/pack-modifs").then((r) => (r.ok ? r.json() : null)).then((d: { left?: number | null } | null) => {
      setLeft(typeof d?.left === "number" ? d.left : null);
    }).catch(() => null);
  };
  useEffect(refreshLeft, []);
  const [msgs, setMsgs] = useState<Msg[]>([WELCOME]);
  // La conversation est gardée sur ce téléphone (20 derniers messages), même si on quitte l'éditeur.
  const chatKey = `sc_chat_${id}`;
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const old = JSON.parse(localStorage.getItem(chatKey) ?? "null");
      if (Array.isArray(old) && old.length) setMsgs([WELCOME, ...old.filter((m) => typeof m?.text === "string").map((m): Msg => ({ from: m.from === "moi" ? "moi" : "ia", text: m.text, ...(typeof m.image === "string" ? { image: m.image } : {}) }))]);
    } catch {}
    loaded.current = true;
  }, [chatKey]);
  useEffect(() => {
    if (!loaded.current || msgs.length < 2) return;
    try { localStorage.setItem(chatKey, JSON.stringify(msgs.slice(1).slice(-20).map(({ from, text, image }) => ({ from, text, image })))); } catch {}
  }, [msgs, chatKey]);
  const [wipe, setWipe] = useState(false);
  function clearChat() {
    try { localStorage.removeItem(chatKey); } catch {}
    setMsgs([WELCOME]);
    setWipe(false);
  }
  const [paused, setPaused] = useState(false);
  const [undoing, setUndoing] = useState(false);
  async function undoLast() {
    setUndoing(true);
    const back = await onUndo();
    setUndoing(false);
    refreshLeft();
    setMsgs((m) => [...m, { from: "ia", text: back ? "C'est annulé, votre site est revenu comme avant. Cette modification ne compte pas." : "C'est annulé, votre site est revenu comme avant." }]);
  }
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  const [lastPhoto, setLastPhoto] = useState<string | null>(null);
  // Mode conversation : on parle, l'IA modifie le site et répond à voix haute, puis réécoute.
  const [talk, setTalk] = useState<"off" | "listening" | "thinking" | "speaking">("off");
  const talkOn = useRef(false);
  const voice = useDictation(setText, (said) => {
    if (!talkOn.current) return;
    if (said.trim()) {
      send(said);
    } else {
      // Plus rien entendu depuis un moment : on met en pause, sans rien casser.
      talkOn.current = false;
      setTalk("off");
      setMsgs((m) => [...m, { from: "ia", text: "Je ne vous entends plus. Touchez « Parler à l'IA » pour reprendre." }]);
    }
  });
  const box = useRef<HTMLTextAreaElement>(null);
  // La case grandit avec le texte (jusqu'à environ 40 % de l'écran), pour écrire ou dicter de longues demandes.
  useEffect(() => {
    const t = box.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight, Math.round(window.innerHeight * 0.4))}px`;
  }, [text]);
  const fileInput = useRef<HTMLInputElement>(null);
  const captureInput = useRef<HTMLInputElement>(null);
  // Capture d'écran jointe au prochain message : l'IA la regarde pour comprendre, elle n'est pas ajoutée au site.
  const [capture, setCapture] = useState<{ url: string; local: string } | null>(null);
  const [capturing, setCapturing] = useState(false);

  async function addCapture(file: File | null | undefined) {
    if (!file || !file.type.startsWith("image/") || busy || capturing) return;
    const local = URL.createObjectURL(file);
    setCapture({ url: "", local });
    setCapturing(true);
    try {
      const url = await uploadPhoto(file, id);
      setCapture((c) => (c?.local === local ? { url, local } : c));
    } catch (e) {
      setCapture(null);
      setMsgs((m) => [...m, { from: "ia", text: friendlyError(e, "L'envoi de la capture a échoué.") }]);
    } finally {
      setCapturing(false);
      if (captureInput.current) captureInput.current.value = "";
    }
  }

  function startTalk() {
    talkOn.current = true;
    setTalk("listening");
    stopSpeaking();
    setText("");
    voice.start("", "conversation");
  }
  function stopTalk() {
    talkOn.current = false;
    setTalk("off");
    voice.cancel();
    stopSpeaking();
  }
  function answer(reply: string) {
    if (!talkOn.current) return;
    setTalk("speaking");
    speak(reply, () => {
      if (talkOn.current) startTalk();
    });
  }
  useEffect(() => () => stopSpeaking(), []);

  async function attach(files: FileList | null) {
    if (!files?.length || busy) return;
    if (photoCount >= MAX_PHOTOS) {
      setMsgs((m) => [...m, { from: "ia", text: `Votre site a déjà ${MAX_PHOTOS} photos. Retirez-en une dans « Modifier moi-même » pour en ajouter une autre.` }]);
      return;
    }
    const file = files[0];
    setBusy(true);
    try {
      const url = await uploadPhoto(file, id);
      await addPhotos([url]);
      setLastPhoto(url);
      setMsgs((m) => [...m,
        { from: "moi", text: "", image: url },
        { from: "ia", text: "Photo ajoutée à votre site. Où voulez-vous la mettre ? Par exemple : « Mets-la en grand en haut du site »." },
      ]);
    } catch (e) {
      setMsgs((m) => [...m, { from: "ia", text: friendlyError(e, "L'envoi de la photo a échoué.") }]);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function send(typed: string) {
    const shot = capture?.url || "";
    if ((!typed.trim() && !shot) || busy || capturing) return;
    const instruction = typed.trim() || "Regardez ma capture d'écran et faites ce qu'il faut.";
    if (!talkOn.current) voice.cancel();
    if (talkOn.current) {
      setTalk("thinking");
      speak("D'accord, je m'en occupe."); // réponse immédiate pendant que l'IA travaille
    }
    setMsgs((m) => [...m, ...(shot ? [{ from: "moi" as const, text: "", image: shot }] : []), { from: "moi", text: instruction }]);
    setText("");
    setCapture(null);
    setBusy(true);
    try {
      await beforeSend();
      const full = lastPhoto ? `${instruction}\n\n(Si je parle de « cette photo » ou « la photo », il s'agit de la dernière photo ajoutée : ${lastPhoto})` : instruction;
      const res = await fetch(`/api/sites/${id}/ia`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction: full, ...(shot ? { capture: shot } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && data.packs) {
        answer(data.error);
        setMsgs((m) => [...m, { from: "ia", packs: true, subscribe: Boolean(data.needsSubscription), text: data.error }]);
        return;
      }
      if (res.status === 402 && data.pass) {
        answer(data.error);
        setMsgs((m) => [...m, { from: "ia", subscribe: true, pass: true, text: data.error }]);
        return;
      }
      if (res.status === 402) {
        answer("Les modifications par l'IA sont incluses avec votre site.");
        setMsgs((m) => [...m, { from: "ia", subscribe: true, text: "Les modifications par l'IA sont incluses avec votre site (20 €, 50 modifications). Vous pouvez aussi modifier vos textes vous-même, gratuitement." }]);
        return;
      }
      if (!res.ok && data.needsSubscription) {
        answer(data.error);
        setMsgs((m) => [...m, { from: "ia", subscribe: true, pass: Boolean(data.pass), text: data.error }]);
        return;
      }
      // Jury n°74 : crédit vide ou panne de l'IA (« code IA-… ») : un bandeau clair, et la demande reste dans la case.
      if (!res.ok && /code IA-(crédit|401|429|5\d\d)/.test(String(data.error ?? ""))) {
        setPaused(true);
        setText(instruction);
        answer("L'IA est en pause pour le moment. Réessayez un peu plus tard.");
        setMsgs((m) => [...m, { from: "ia", text: "L'IA est en pause pour le moment. Rien n'a changé sur votre site. Votre demande est gardée dans la case : renvoyez-la un peu plus tard." }]);
        return;
      }
      if (!res.ok) throw new Error(data.error || "La modification a échoué.");
      setPaused(false);
      if (data.changed !== false) onResult(data.content);
      refreshLeft();
      const edited = data.changed !== false;
      setMsgs((m) => [...m, { from: "ia", text: data.reply, edited }]);
      if (edited) celebrate("Site mis à jour");
      answer(data.reply);
    } catch (e) {
      const t = friendlyError(e, "La modification a échoué.");
      setMsgs((m) => [...m, { from: "ia", text: t }]);
      answer(t);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted">
            <span>Conversation gardée seulement sur cet appareil.</span>
            {wipe ? (
              <span className="flex gap-1">
                <button type="button" onClick={clearChat} className="rounded-full bg-red-500/80 px-3 py-2 font-medium text-white">Oui, effacer</button>
                <button type="button" onClick={() => setWipe(false)} className="px-3 py-2">Non</button>
              </span>
            ) : <button type="button" disabled={busy} onClick={() => setWipe(true)} className="py-2 underline underline-offset-4 disabled:opacity-40">Effacer la conversation</button>}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i}
            className={`w-fit max-w-[88%] rounded-2xl text-[15px] leading-relaxed ${m.image ? "ml-auto overflow-hidden p-1" : `px-4 py-3 ${m.from === "moi" ? "ml-auto rounded-br-md bg-clic text-onclic" : "rounded-bl-md bg-card"}`}`}>
            {m.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.image} alt="" className="max-h-56 rounded-xl object-cover" />
            )}
            {m.text}
            {m.edited && i === msgs.length - 1 && canUndo && !busy && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={onShow} className="rounded-full bg-clic px-4 py-2 text-sm font-medium text-onclic lg:hidden">Voir le changement</button>
                <button type="button" onClick={undoLast} disabled={undoing} className="rounded-full border border-line px-4 py-2 text-sm font-medium disabled:opacity-50">↶ Annuler ce changement</button>
              </div>
            )}
            {m.packs && (
              <button type="button" onClick={onPacks}
                className="mt-3 block w-full rounded-full bg-clic px-4 py-2 text-center text-sm font-medium text-onclic">
                Recharger mes modifications (dès 3 €)
              </button>
            )}
            {m.pass && <div className="mt-3"><TrialPassButton retour={`/tableau-de-bord/sites/${id}`} className="w-full rounded-full bg-clic px-4 py-2 text-sm font-medium text-onclic disabled:opacity-60" /></div>}
            {m.subscribe && (
              <Link href={`/abonnement?retour=/tableau-de-bord/sites/${id}`}
                className={`mt-3 block rounded-full px-4 py-2 ${m.packs ? "border border-line" : "bg-clic text-onclic"} text-center text-sm font-medium`}>
                Voir les tarifs
              </Link>
            )}
          </div>
        ))}
        {busy && (
          <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-card px-4 py-4">
            <span className="dot h-1.5 w-1.5 rounded-full bg-muted" />
            <span className="dot h-1.5 w-1.5 rounded-full bg-muted" />
            <span className="dot h-1.5 w-1.5 rounded-full bg-muted" />
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="border-t border-line p-3">
        {paused && (
          <div role="status" className="mb-3 flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm">
            <span className="flex-1">L&apos;IA est en pause pour le moment. Vos modifications à la main marchent toujours.</span>
            <button type="button" onClick={onManual} className="shrink-0 rounded-full border border-line px-3.5 py-2 text-xs font-medium">Modifier moi-même</button>
          </div>
        )}
        {voice.supported && (talk === "off" ? (
          <button type="button" onClick={startTalk} disabled={busy}
            className="mb-3 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-clic/40 bg-clic/10 py-3 text-[15px] font-medium text-ink transition hover:bg-clic/15 disabled:opacity-40">
            <Waves /> <span className="whitespace-nowrap">Parler à l&apos;IA</span>
            <span className="hidden text-xs font-normal text-muted sm:inline">· elle vous répond à voix haute</span>
          </button>
        ) : (
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-clic px-4 py-3 text-onclic">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20 ${talk === "listening" ? "animate-pulse" : ""}`}><Waves /></span>
            <span className="flex-1 text-[15px] font-medium">
              {talk === "listening" ? (text || "Je vous écoute…") : talk === "thinking" ? "Je modifie votre site…" : "Je vous réponds…"}
            </span>
            <button type="button" onClick={stopTalk} className="rounded-full bg-white/20 px-3 py-1.5 text-sm font-medium">Arrêter</button>
          </div>
        ))}
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
          {suggestions.map((s) => (
            // Jury-500 n°62 : la suggestion remplit seulement la case ; rien n'est envoyé (ni payé) sans « Envoyer ».
            <button key={s} type="button" onClick={() => { setText(s); requestAnimationFrame(() => box.current?.focus()); }} disabled={busy}
              className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs text-muted transition hover:border-ink/40 hover:text-ink">
              {s}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="rounded-3xl border border-line bg-card p-2 focus-within:border-ink/50">
          {capture && (
            <div className="relative m-1 mb-2 w-fit">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={capture.local} alt="Capture d'écran jointe" className={`max-h-28 rounded-xl border border-line ${capturing ? "opacity-50" : ""}`} />
              {capturing && <span className="absolute inset-0 m-auto h-5 w-5 animate-spin rounded-full border-2 border-line border-t-clic" />}
              <button type="button" onClick={() => setCapture(null)} aria-label="Retirer la capture"
                className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-black/80 text-xs text-white">✕</button>
              <p className="mt-1 text-[11px] text-muted">L&apos;IA va regarder cette capture (elle n&apos;est pas ajoutée au site).</p>
            </div>
          )}
          <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={3500}
            onPaste={(e) => {
              // Coller une capture d'écran (Ctrl+V, ou « Coller » sur téléphone).
              const img = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
              if (img) { e.preventDefault(); void addCapture(img); }
            }}
            placeholder={voice.listening ? "Je vous écoute… parlez aussi longtemps que vous voulez" : "Que voulez-vous changer ? Vous pouvez écrire plusieurs choses à la fois."}
            onKeyDown={(e) => {
              // Sur ordinateur, Entrée envoie (Maj+Entrée = nouvelle ligne). Sur téléphone, Entrée va à la ligne.
              if (e.key === "Enter" && !e.shiftKey && !window.matchMedia("(pointer: coarse)").matches) { e.preventDefault(); void send(text); }
            }}
            className="block max-h-[40vh] min-h-[52px] w-full resize-none overflow-y-auto bg-transparent px-3 py-2.5 text-[15px] leading-relaxed outline-none" />
          <div className="flex items-center gap-2">
          <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => attach(e.target.files)} />
          <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} aria-label="Ajouter une photo" title="Ajouter une photo"
            className="flex h-[52px] w-[58px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border border-line text-muted transition hover:border-ink/40 hover:text-ink disabled:opacity-30">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" />
            </svg>
            <span className="text-[11px] leading-none">Photo</span>
          </button>
          <input ref={captureInput} type="file" accept="image/*" className="hidden" onChange={(e) => addCapture(e.target.files?.[0])} />
          <button type="button" onClick={() => captureInput.current?.click()} disabled={busy || capturing}
            aria-label="Montrer une capture d'écran à l'IA" title="Montrer une capture d'écran à l'IA"
            className="flex h-[52px] w-[58px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border border-line text-muted transition hover:border-ink/40 hover:text-ink disabled:opacity-30">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" /><circle cx="12" cy="12" r="3" />
            </svg>
            <span className="text-[11px] leading-none">Capture</span>
          </button>
          {voice.missing && <MicMissing className="h-[52px] w-[52px]" side="left" />}
          {voice.supported && (
            <button type="button" disabled={busy} onClick={() => (voice.listening ? voice.stop() : voice.start(text, "long"))}
              aria-label={voice.listening ? "Arrêter la dictée" : "Parler"} title={voice.listening ? "Arrêter la dictée" : "Parler"}
              aria-pressed={voice.listening}
              className={`relative flex h-[52px] w-[58px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border transition disabled:opacity-30 ${
                voice.listening ? "border-clic bg-clic text-onclic" : "border-line text-muted hover:border-ink/40 hover:text-ink"}`}>
              {voice.listening && <span className="absolute inset-0 animate-ping rounded-2xl bg-clic/40" aria-hidden />}
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="relative">
                {voice.listening
                  ? <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
                  : <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>}
              </svg>
              <span className="relative text-[11px] leading-none">{voice.listening ? "Stop" : "Dicter"}</span>
            </button>
          )}
            <span className="flex-1 truncate text-right text-[11px] text-muted">{text.length > 2800 ? `${3500 - text.length} caractères restants` : ""}</span>
          <button disabled={busy || capturing || (!text.trim() && !capture?.url)} aria-label="Envoyer"
            className="grid h-[48px] w-[48px] shrink-0 place-items-center rounded-full bg-clic text-xl text-onclic disabled:opacity-30">
            ↑
          </button>
          </div>
        </form>
        {left !== null && (
          <p className="mt-2 text-center text-xs text-muted">
            {left > 0 ? `Il vous reste ${left} modification${left > 1 ? "s" : ""} par l'IA` : "Plus de modification par l'IA : rechargez dans « Packs IA », ou modifiez vous-même"}
          </p>
        )}
        {voice.listening && talk === "off" && <p className="mt-2 text-center text-xs text-clic">Je vous écoute. Prenez votre temps, puis touchez ■ quand vous avez fini. Vous pourrez corriger avant d&apos;envoyer.</p>}
        {voice.error && <p className="mt-2 text-center text-xs text-red-400">{voice.error}</p>}
      </div>
    </div>
  );
}

/* ---------- Modifier moi-même ---------- */

type ManualProps = {
  id: string;
  score: React.ReactNode;
  content: SiteContent;
  edit: (fn: (d: SiteContent) => void) => void;
  addPhotos: (urls: string[], asCover?: boolean) => Promise<void>;
  daily: React.ReactNode;
};

function ManualPanel({ id, content: c, edit, addPhotos, daily, score }: ManualProps) {
  const [upload, setUpload] = useState<{ done: number; total: number } | null>(null);
  const [photoError, setPhotoError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  // Jury n°43 : « Ligne supprimée · Annuler » pendant 6 secondes. On remet seulement la ligne, pas les autres changements.
  const [gone, setGone] = useState<{ label: string; back: (d: SiteContent) => void } | null>(null);
  useEffect(() => {
    if (!gone) return;
    const t = setTimeout(() => setGone(null), 6000);
    return () => clearTimeout(t);
  }, [gone]);
  function drop(label: string, remove: (d: SiteContent) => void, back: (d: SiteContent) => void) {
    edit(remove);
    setGone({ label, back });
  }

  async function addFiles(files: FileList | null, asCover = false) {
    if (!files?.length || upload) return;
    const list = Array.from(files).slice(0, Math.max(0, MAX_PHOTOS - c.photos.length));
    if (!list.length) return setPhotoError(`${MAX_PHOTOS} photos au maximum. Retirez-en une pour en ajouter une autre.`);
    setPhotoError("");
    const urls: string[] = [];
    setUpload({ done: 0, total: list.length });
    for (const f of list) {
      try {
        urls.push(await uploadPhoto(f, id));
      } catch (e) {
        setPhotoError(friendlyError(e, "L'envoi d'une photo a échoué."));
      }
      setUpload({ done: urls.length, total: list.length });
    }
    if (urls.length) {
      await addPhotos(urls, asCover);
      celebrate(asCover ? "Photo de fond changée" : urls.length > 1 ? `${urls.length} photos ajoutées` : "Photo ajoutée");
    }
    setUpload(null);
  }

  return (
    <div ref={panel} className="flex-1 space-y-2 overflow-y-auto p-4 pb-16">
      <OptionSearch root={panel} />
      {score}
      <p className="!mt-5 px-1 text-xs font-medium uppercase tracking-[0.18em] text-muted">Votre site</p>
      <Block title="Nom et accroche">
        <Field label="Nom du commerce" value={c.brand.name} onChange={(v) => edit((d) => { d.brand.name = v; })} />
        <Field label="Signature" value={c.brand.tagline} onChange={(v) => edit((d) => { d.brand.tagline = v; })} />
        <Field label="Petite ligne au-dessus du titre" value={c.hero.eyebrow} onChange={(v) => edit((d) => { d.hero.eyebrow = v; })} />
        <Field label="Grand titre" area value={c.hero.title} onChange={(v) => edit((d) => { d.hero.title = v; })} />
        <Field label="Texte d'accroche" area value={c.hero.subtitle} onChange={(v) => edit((d) => { d.hero.subtitle = v; })} />
        <Field label="Texte du bouton" value={c.hero.cta} onChange={(v) => edit((d) => { d.hero.cta = v; })} />
      </Block>

      <Block title="Photos">
        <p className={`text-sm ${c.photos.length >= MAX_PHOTOS ? "text-amber-300" : "text-muted"}`}>{c.photos.length} / {MAX_PHOTOS} photos{c.photos.length >= MAX_PHOTOS ? " · retirez-en une pour en ajouter une autre" : ""}</p>
        <div className="relative overflow-hidden rounded-2xl border border-line">
          {c.photos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.photos[0]} alt="" referrerPolicy="no-referrer" className="h-36 w-full object-cover" />
          ) : (
            <div className="h-36 w-full bg-gradient-to-br from-white/[.06] to-transparent" />
          )}
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3">
            <p className="text-sm font-medium text-white">Photo de fond</p>
            <p className="text-xs text-white/70">{c.photos[0] ? "En grand, tout en haut de votre site." : "Ajoutez une belle photo de votre commerce : elle s'affiche en grand, tout en haut."}</p>
            <label className={`mt-2 inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-full bg-clic px-3.5 py-1.5 text-xs font-medium text-onclic ${upload ? "pointer-events-none opacity-60" : ""}`}>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { addFiles(e.target.files, true); e.target.value = ""; }} />
              {c.photos[0] ? "Changer la photo de fond" : "Choisir une photo de fond"}
            </label>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {c.photos.map((src, i) => (
            <div key={src} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" referrerPolicy="no-referrer" className="aspect-square w-full rounded-xl object-cover" />
              {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-clic px-2 py-0.5 text-[10px] font-medium text-onclic">Fond</span>}
              <div className="absolute bottom-1.5 right-1.5 flex gap-1">
                {i > 0 && (
                  <button title="Mettre en photo de fond" aria-label="Mettre en photo de fond" onClick={() => edit((d) => { d.photos.splice(i, 1); d.photos.unshift(src); })}
                    className="rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">★</button>
                )}
                <button title="Retirer" aria-label="Retirer cette photo" onClick={() => drop("Photo retirée", (d) => { d.photos.splice(i, 1); }, (d) => { d.photos.splice(i, 0, src); })}
                  className="rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">✕</button>
              </div>
            </div>
          ))}
          {c.photos.length < MAX_PHOTOS && (
            <label className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line text-center text-xs text-muted transition hover:border-clic hover:text-ink ${upload ? "pointer-events-none" : ""}`}>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
              {upload ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-clic" />
                  Envoi {Math.min(upload.done + 1, upload.total)}/{upload.total}
                </>
              ) : (
                <>
                  <span className="text-2xl leading-none text-clic">+</span>
                  Ajouter des photos
                </>
              )}
            </label>
          )}
        </div>
        <p className="text-xs text-muted">La photo marquée « Fond » s&apos;affiche en grand en haut de votre site, avec un voile sombre pour que le texte reste lisible. Touchez ★ sur une autre photo pour la mettre en fond.</p>
        {photoError && <p role="alert" className="text-sm text-red-400">{photoError}</p>}
      </Block>

      <Block title={c.offer.title || "Votre offre"}>
        <Field label="Titre de la section" value={c.offer.title} onChange={(v) => edit((d) => { d.offer.title = v; })} />
        <Field label="Introduction" area value={c.offer.intro} onChange={(v) => edit((d) => { d.offer.intro = v; })} />
        {c.offer.categories.map((cat, ci) => (
          <div key={ci} className="space-y-2 rounded-xl border border-line p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Field label="Catégorie" value={cat.name} onChange={(v) => edit((d) => { d.offer.categories[ci].name = v; })} />
              </div>
              <Remove onClick={() => drop("Catégorie supprimée", (d) => { d.offer.categories.splice(ci, 1); }, (d) => { d.offer.categories.splice(ci, 0, cat); })} />
            </div>
            {cat.items.map((it, ii) => (
              <div key={ii} className="rounded-lg bg-sand/60 p-2.5">
                <div className="flex gap-2">
                  <div className="flex-1"><Field label="Nom" value={it.name} onChange={(v) => edit((d) => { d.offer.categories[ci].items[ii].name = v; })} /></div>
                  <div className="w-24"><Field label="Prix" value={it.price} onChange={(v) => edit((d) => { d.offer.categories[ci].items[ii].price = v; })} /></div>
                </div>
                <div className="mt-2 flex items-end gap-2">
                  <div className="flex-1"><Field label="Description" value={it.description} onChange={(v) => edit((d) => { d.offer.categories[ci].items[ii].description = v; })} /></div>
                  <Remove onClick={() => drop("Ligne supprimée", (d) => { d.offer.categories[ci].items.splice(ii, 1); }, (d) => { d.offer.categories[ci]?.items.splice(ii, 0, it); })} />
                </div>
              </div>
            ))}
            <Add onClick={() => edit((d) => { d.offer.categories[ci].items.push({ name: "Nouveau", description: "", price: "" }); })}>Ajouter une ligne</Add>
          </div>
        ))}
        <Add onClick={() => edit((d) => { d.offer.categories.push({ name: "Nouvelle catégorie", items: [] }); })}>Ajouter une catégorie</Add>
      </Block>

      <Block title="Horaires">
        {c.hours.map((h, i) => (
          <div key={i} className="space-y-1.5">
          <div className="flex items-end gap-2">
            <div className="flex-1"><Field label="Jours" value={h.days} onChange={(v) => edit((d) => { d.hours[i].days = v; })} /></div>
            <div className="flex-1"><Field label="Heures" value={h.time} onChange={(v) => edit((d) => { d.hours[i].time = v; })} /></div>
            <Remove onClick={() => drop("Ligne supprimée", (d) => { d.hours.splice(i, 1); }, (d) => { d.hours.splice(i, 0, h); })} />
          </div>
          {/* Jury n°36 : des horaires illisibles coupent « Ouvert maintenant » et les heures proposées à la réservation. */}
          {h.days.trim() && h.time.trim() && (!parseDays(h.days).length || parseTimes(h.time) === null) && (
            <p className="text-xs leading-relaxed text-amber-300">
              {!parseDays(h.days).length
                ? <>Je n&apos;ai pas compris « {h.days} ». Écrivez par exemple « Mardi – Samedi »</>
                : <>Je n&apos;ai pas compris « {h.time} ». Écrivez par exemple « 12h – 14h et 19h – 22h » ou « Fermé »</>}
              , pour que « Ouvert maintenant » et la réservation marchent.
            </p>
          )}
          </div>
        ))}
        <Add onClick={() => edit((d) => { d.hours.push({ days: "", time: "" }); })}>Ajouter une ligne</Add>
      </Block>

      <Block title="Contact">
        <Field label="Adresse" value={c.contact.address} onChange={(v) => edit((d) => { d.contact.address = v; })} />
        <Field label="Téléphone" type="tel" value={c.contact.phone} onChange={(v) => edit((d) => { d.contact.phone = v; })} />
        <PhoneHint value={c.contact.phone} />
        <Field label="E-mail" type="email" value={c.contact.email} onChange={(v) => edit((d) => { d.contact.email = v; })} />
        <Field label="Instagram" value={c.links?.instagram ?? ""} onChange={(v) => edit((d) => { d.links = { ...d.links, instagram: v }; })} />
        <Field label="Facebook" value={c.links?.facebook ?? ""} onChange={(v) => edit((d) => { d.links = { ...d.links, facebook: v }; })} />
        <Field label="WhatsApp (numéro de portable, facultatif)" type="tel" value={c.links?.whatsapp ?? ""} onChange={(v) => edit((d) => { d.links = { ...d.links, whatsapp: v.slice(0, 30) }; })} />
      </Block>

      <Block title="Style">
        <div className="grid grid-cols-5 gap-2">
          {THEME_LABELS.map((t) => (
            <button key={t.id} onClick={() => edit((d) => { d.theme = t.id; })} aria-pressed={c.theme === t.id}
              className={`rounded-xl border p-1.5 text-[11px] ${c.theme === t.id ? "border-clic" : "border-line"}`}>
              <span className="mb-1 flex h-8 overflow-hidden rounded-lg">
                <span className="flex-1" style={{ background: t.colors[0] }} />
                <span className="w-1/3" style={{ background: t.colors[1] }} />
              </span>
              {t.label}
            </button>
          ))}
        </div>
      </Block>

      <Block title="Couleurs et relief">
        <ColorStudio siteId={id} base={THEMES[c.theme]?.colors ?? THEMES.bistrot.colors} look={c.look}
          onChange={(look) => edit((d) => { d.look = look; })} />
      </Block>

      <Block title="Points forts">
        {c.highlights.map((h, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-line p-3">
            <Field label={`Point fort ${i + 1}`} value={h.title} onChange={(v) => edit((d) => { d.highlights[i].title = v; })} />
            <Field label="Texte" area value={h.text} onChange={(v) => edit((d) => { d.highlights[i].text = v; })} />
          </div>
        ))}
      </Block>

      <Block title="Votre histoire">
        <Field label="Titre" value={c.about.title} onChange={(v) => edit((d) => { d.about.title = v; })} />
        {c.about.paragraphs.map((p, i) => (
          <Field key={i} label={`Paragraphe ${i + 1}`} area value={p} onChange={(v) => edit((d) => { d.about.paragraphs[i] = v; })} />
        ))}
      </Block>

      <Block title="Questions fréquentes">
        <p className="text-xs leading-relaxed text-muted">Les questions que vos clients posent souvent au téléphone. Elles s&apos;affichent sur votre site et aident aussi Google à mieux vous présenter.</p>
        {(c.faq ?? []).map((f, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-line p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1"><Field label={`Question ${i + 1}`} value={f.q} onChange={(v) => edit((d) => { d.faq![i].q = v.slice(0, 140); })} /></div>
              <Remove onClick={() => drop("Question supprimée", (d) => { d.faq!.splice(i, 1); }, (d) => { d.faq = [...(d.faq ?? [])]; d.faq.splice(i, 0, f); })} />
            </div>
            <Field label="Réponse" area value={f.a} onChange={(v) => edit((d) => { d.faq![i].a = v.slice(0, 700); })} />
            {!f.a.trim() && <p className="text-xs text-amber-300">Écrivez la réponse : sans elle, la question ne s&apos;affiche pas.</p>}
          </div>
        ))}
        {(c.faq ?? []).length < 12 && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {faqIdeasFor(tradeOf(c)).filter((q) => !(c.faq ?? []).some((f) => f.q === q)).slice(0, 5).map((q) => (
                <button key={q} type="button" onClick={() => edit((d) => { d.faq = [...(d.faq ?? []), { q, a: "" }]; })}
                  className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:border-clic hover:text-ink">+ {q}</button>
              ))}
            </div>
            <Add onClick={() => edit((d) => { d.faq = [...(d.faq ?? []), { q: "", a: "" }]; })}>Ajouter une question</Add>
          </>
        )}
      </Block>

      <Block title="Fin de page">
        <Field label="Titre" value={c.closing.title} onChange={(v) => edit((d) => { d.closing.title = v; })} />
        <Field label="Texte" area value={c.closing.text} onChange={(v) => edit((d) => { d.closing.text = v; })} />
      </Block>

      {daily}

      <p className="!mt-6 px-1 text-xs font-medium uppercase tracking-[0.18em] text-muted">Votre compte</p>
      <Versions id={id} />

      <SelfHostCard id={id} />

      <DownloadSite id={id} />

      <DeleteSite id={id} name={c.brand.name} />

      {gone && (
        <div role="status" className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-full border border-line bg-[#1c1c1f] py-2 pl-5 pr-2 text-sm shadow-2xl lg:left-5 lg:right-auto lg:w-[400px]">
          <span>{gone.label}</span>
          <button type="button" onClick={() => { edit(gone.back); setGone(null); }} className="rounded-full bg-clic px-4 py-2 font-medium text-onclic">Annuler</button>
        </div>
      )}
    </div>
  );
}

/** « Revenir au site d'hier » : SiteClic garde une copie avant chaque série de modifications. */
function Versions({ id }: { id: string }) {
  const [list, setList] = useState<{ id: number; created_at: string }[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  async function load() {
    const d = await fetch(`/api/sites/${id}/versions`).then((r) => r.json()).catch(() => null);
    setList(d?.versions ?? []);
  }
  async function restore(v: number) {
    setBusy(v);
    setError("");
    const res = await fetch(`/api/sites/${id}/versions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: v }) }).catch(() => null);
    if (res?.ok) { window.location.reload(); return; }
    const d = await res?.json().catch(() => ({}));
    setError(d?.error || "Retour impossible. Vérifiez votre connexion.");
    setBusy(null);
  }
  const fmt = (iso: string) => {
    const d = new Date(iso);
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5);
    const hour = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(d).replace(":", "h");
    if (days === 0) return `Aujourd'hui à ${hour}`;
    if (days === 1) return `Hier à ${hour}`;
    return `${new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(d)} à ${hour}`;
  };
  return (
    <details className="group rounded-2xl border border-line bg-card" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open && !list) load(); }}>
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 font-medium">
        Versions précédentes
        <span className="text-clic transition group-open:rotate-45">+</span>
      </summary>
      <div className="space-y-3 px-4 pb-4">
        <p className="text-xs leading-relaxed text-muted">SiteClic garde une copie de votre site avant chaque modification. Essayez tout sans crainte : vous pouvez toujours revenir en arrière.</p>
        {list === null && <p className="text-sm text-muted">Chargement…</p>}
        {list?.length === 0 && <p className="text-sm text-muted">Pas encore de version précédente. Elles apparaîtront ici après vos prochaines modifications.</p>}
        {list?.map((v) => (
          <div key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
            <span className="text-sm first-letter:uppercase">{fmt(v.created_at)}</span>
            <button onClick={() => restore(v.id)} disabled={busy !== null}
              className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-clic disabled:opacity-40">
              {busy === v.id ? "Retour…" : "Revenir à celle-ci"}
            </button>
          </div>
        ))}
        {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
      </div>
    </details>
  );
}

/** Supprimer le site (deux gestes, pour éviter une fausse manip). */
function DeleteSite({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "ask" | "busy">("idle");
  const [error, setError] = useState("");
  async function remove() {
    setStep("busy");
    setError("");
    const res = await fetch(`/api/sites/${id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      router.push("/tableau-de-bord");
      router.refresh();
      return;
    }
    const d = await res?.json().catch(() => ({}));
    setError(d?.error || "Suppression impossible. Vérifiez votre connexion.");
    setStep("ask");
  }
  return (
    <div className="pt-6 text-center text-sm">
      {step === "idle" ? (
        <button onClick={() => setStep("ask")} className="text-muted underline underline-offset-4 hover:text-red-400">Supprimer ce site</button>
      ) : (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-left">
          <p className="font-medium">Supprimer « {name} » ?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">Le site, ses photos, ses réservations et ses commandes seront effacés pour toujours. S&apos;il est en ligne, il disparaît d&apos;Internet.</p>
          <div className="mt-3 flex gap-2">
            <button onClick={remove} disabled={step === "busy"} className="rounded-full bg-red-500 px-4 py-2 font-medium text-white disabled:opacity-60">
              {step === "busy" ? "Suppression…" : "Oui, supprimer"}
            </button>
            <button onClick={() => setStep("idle")} className="rounded-full border border-line px-4 py-2">Non, garder</button>
          </div>
          {error && <p role="alert" className="mt-2 text-xs text-red-400">{error}</p>}
        </div>
      )}
    </div>
  );
}

function Block({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group rounded-2xl border border-line bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 font-medium">
        {title}
        <span className="text-clic transition group-open:rotate-45">+</span>
      </summary>
      <div className="space-y-3 px-4 pb-4">{children}</div>
    </details>
  );
}

const inputCls = "w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60";

function Field({ label, value, onChange, area, type = "text" }: { label: string; value: string; onChange: (v: string) => void; area?: boolean; type?: "text" | "tel" | "email" }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      {area ? (
        <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} resize-y leading-relaxed`} />
      ) : (
        <input type={type} inputMode={type === "text" ? undefined : type} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      )}
    </label>
  );
}

function Remove({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="Supprimer" className="mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line text-muted hover:text-red-400">
      ✕
    </button>
  );
}

function Add({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="w-full rounded-xl border border-dashed border-line py-2.5 text-sm text-muted hover:border-ink/40 hover:text-ink">
      + {children}
    </button>
  );
}

function Waves() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
    </svg>
  );
}
