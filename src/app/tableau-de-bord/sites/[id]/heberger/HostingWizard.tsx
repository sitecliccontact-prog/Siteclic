"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { celebrate } from "@/components/Celebration";
import { speak, stopSpeaking } from "@/lib/hooks/speak";
import { HOSTING } from "@/lib/pricing";
import { slugify } from "@/lib/site/slug";

/* « Héberger mon site moi-même » : 3 étapes, un guide qui parle, et l'aide IA si on bloque.
   Le commerçant crée un compte Netlify gratuit à son nom, nous donne un code (ou relie son compte en un bouton),
   et SiteClic y dépose son site. Ensuite, chaque « Publier les modifications » le met à jour tout seul. */

type Status = { connected: boolean; url: string | null; account: string | null; lastDeployAt: string | null; lastError: string | null; oauth: boolean; setup?: boolean };
type Step = 1 | 2 | 3;

const SIGNUP = "https://app.netlify.com/signup";
const TOKENS = "https://app.netlify.com/user/applications#personal-access-tokens";

const SAY: Record<Step | 4, string> = {
  1: "Étape 1. Touchez « Ouvrir Netlify ». Choisissez « Sign up with Google », c'est le plus simple. Si Netlify pose des questions, répondez au plus simple ou touchez « Skip ». Ne créez rien d'autre, puis revenez ici et touchez « C'est fait ».",
  2: "Étape 2. Touchez « Ouvrir la page des codes ». Chez Netlify, touchez « New access token ». Écrivez SiteClic dans la case du nom. Dans « Expiration », choisissez « No expiration », ou la durée la plus longue. Touchez « Generate token », puis « Copy ». Revenez ici.",
  3: "Étape 3. Touchez « Coller mon code », cochez la case, puis touchez « Mettre mon site en ligne chez moi ». Comptez une minute.",
  4: "C'est fini ! Votre site est en ligne sur votre propre compte. Pour le changer, continuez à utiliser SiteClic comme avant : chaque fois que vous publiez vos modifications, il se met à jour chez vous tout seul.",
};
const SAY_OAUTH_2 = "Étape 2. Touchez « Relier mon compte Netlify ». Chez Netlify, touchez « Authorize ». Vous revenez ici tout seul.";

const WAIT = ["Vérification de votre code…", "Préparation de votre site…", "Envoi des photos chez vous…", "Encore quelques secondes…"];

function askHelp(question?: string) {
  window.dispatchEvent(new CustomEvent("siteclic:aide", { detail: { question } }));
}

export function HostingWizard({ id, name, demo }: { id: string; name: string; demo?: "start" | "token" | "done" }) {
  const [status, setStatus] = useState<Status | null>(
    demo === "done"
      ? { connected: true, url: `https://${slugify(name)}.netlify.app`, account: `contact@${slugify(name)}.fr`, lastDeployAt: new Date().toISOString(), lastError: null, oauth: false }
      : demo ? { connected: false, url: null, account: null, lastDeployAt: null, lastError: null, oauth: false } : null,
  );
  const [step, setStep] = useState<Step>(demo === "token" ? 3 : 1);
  const [token, setToken] = useState(demo === "token" ? "nfp_8Hq2xT••••••••••••••••••••••3kLm" : "");
  const [agree, setAgree] = useState(demo === "token");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");
  const [talking, setTalking] = useState(false);
  const [copied, setCopied] = useState("");
  const auto = useRef(false);

  const done = Boolean(status?.connected);
  const current: Step | 4 = done ? 4 : step;
  const line = current === 2 && status?.oauth ? SAY_OAUTH_2 : SAY[current];

  useEffect(() => {
    document.body.dataset.aideEtape = done ? "site déjà hébergé chez le client" : `étape ${step} sur 3`;
    return () => { delete document.body.dataset.aideEtape; };
  }, [step, done]);
  useEffect(() => () => stopSpeaking(), []);

  const send = useCallback(async (code?: string) => {
    setBusy(true);
    setError("");
    setWait(0);
    const timer = window.setInterval(() => setWait((w) => Math.min(w + 1, WAIT.length - 1)), 6000);
    const res = await fetch(`/api/sites/${id}/heberger`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(code ? { token: code.trim() } : {}),
    }).catch(() => null);
    window.clearInterval(timer);
    const d = await res?.json().catch(() => null);
    setBusy(false);
    if (res?.ok && d?.connected) {
      setStatus(d);
      celebrate("Votre site est chez vous", "big");
      speak(SAY[4]);
      return;
    }
    setError(d?.error || "Pas de connexion Internet. Réessayez dans un instant.");
  }, [id]);

  // État actuel + retour du bouton « Relier mon compte Netlify ».
  useEffect(() => {
    if (demo) return;
    fetch(`/api/sites/${id}/heberger`, { cache: "no-store" }).then((r) => r.json()).then((d: Status) => {
      setStatus(d);
      let fromOauth = "";
      try { fromOauth = sessionStorage.getItem(`netlify:${id}`) ?? ""; sessionStorage.removeItem(`netlify:${id}`); } catch {}
      if (fromOauth && !auto.current) {
        auto.current = true;
        setStep(3);
        setToken(fromOauth);
        setAgree(true);
        void send(fromOauth);
      }
    }).catch(() => setStatus({ connected: false, url: null, account: null, lastDeployAt: null, lastError: null, oauth: false }));
  }, [id, demo, send]);

  function listen() {
    if (talking) { stopSpeaking(); setTalking(false); return; }
    setTalking(true);
    speak(line, () => setTalking(false));
  }

  async function paste() {
    try {
      const t = (await navigator.clipboard.readText()).trim();
      if (t) setToken(t);
      else setError("Rien à coller : retournez chez Netlify et touchez « Copy ».");
    } catch {
      setError("Votre téléphone n'a pas voulu coller tout seul : appuyez longuement dans la case, puis « Coller ».");
    }
  }

  function connectOauth() {
    const state = `${id}.${crypto.randomUUID()}`;
    try { localStorage.setItem("netlify:state", state); } catch {}
    fetch(`/api/hebergement/relier?site=${encodeURIComponent(id)}&state=${encodeURIComponent(state)}`)
      .then((r) => r.json()).then((d) => { if (d.url) window.location.href = d.url; else setError(d.error || "Indisponible pour le moment."); })
      .catch(() => setError("Pas de connexion Internet."));
  }

  async function unlink() {
    if (!window.confirm("Délier votre compte Netlify ? Votre site y restera, mais SiteClic ne le mettra plus à jour.")) return;
    await fetch(`/api/sites/${id}/heberger`, { method: "DELETE" }).catch(() => null);
    setStatus((s) => (s ? { ...s, connected: false, url: null, account: null } : s));
    setStep(1);
  }

  function copy(text: string, key: string) {
    navigator.clipboard?.writeText(text).then(() => { setCopied(key); setTimeout(() => setCopied(""), 1600); }).catch(() => {});
  }

  const btn = "inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-base font-semibold transition disabled:opacity-50";

  return (
    <main className="min-h-dvh bg-[#0b0b0d] px-4 pb-28 pt-6 text-[#f5f4f0] sm:px-6">
      <div className="mx-auto max-w-xl">
        <Link href={`/tableau-de-bord/sites/${id}`} className="text-sm text-white/60">← Retour à mon site</Link>

        <p className="mt-6 text-xs font-medium uppercase tracking-[.22em] text-[#ff5b1f]">{name}</p>
        <h1 className="mt-2 font-display text-[2rem] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-4xl">Héberger mon site moi-même</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/65">
          Votre site sur <strong className="text-white">votre propre compte</strong>, à votre nom. Gratuit chez Netlify, et seulement{" "}
          <strong className="text-white">{HOSTING.selfYear} par an</strong> pour SiteClic (au lieu de {HOSTING.year}).
        </p>

        {/* Le guide : lit l'étape à voix haute, et l'aide IA répond si on bloque. */}
        <section className="mt-6 rounded-3xl border border-[#ff5b1f]/40 bg-gradient-to-b from-[#ff5b1f]/[.12] to-transparent p-5" aria-live="polite">
          <div className="flex items-center gap-3">
            <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#ff5b1f] text-onclic">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l1.9 4.6L19 9.5l-4 3.4 1.2 5.1L12 15.4 7.8 18l1.2-5.1-4-3.4 5.1-1.9z" /></svg>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#1a0f0a] bg-emerald-400" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold">Votre guide</p>
              <p className="text-xs text-white/55">Je vous accompagne, à l&apos;écrit ou à voix haute</p>
            </div>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-white/90">{line}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={listen}
              className={`flex items-center justify-center gap-2 rounded-full border px-4 py-3 text-sm font-medium ${talking ? "border-[#ff5b1f] bg-[#ff5b1f] text-onclic" : "border-white/20 text-white/85"}`}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 0 1 0 7" /></svg>
              {talking ? "Arrêter" : "Écouter"}
            </button>
            <button type="button" onClick={() => askHelp(done ? undefined : `Je suis à l'étape ${step} pour héberger mon site moi-même et je suis bloqué.`)}
              className="flex items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-3 text-sm font-medium text-white/85">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-white/15 text-[11px] font-bold">?</span>
              Je suis bloqué
            </button>
          </div>
        </section>

        {status === null ? (
          <p className="mt-8 text-center text-sm text-white/50">Chargement…</p>
        ) : done ? (
          <section className="mt-6 rounded-3xl border border-emerald-400/30 bg-emerald-400/[.06] p-6">
            <p className="text-sm font-medium text-emerald-300">✓ Votre site est hébergé chez vous</p>
            <p className="mt-3 break-all font-display text-2xl font-bold tracking-tight">{status.url?.replace(/^https?:\/\//, "")}</p>
            {status.account && <p className="mt-1 text-sm text-white/55">Compte Netlify : {status.account}</p>}
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <a href={status.url ?? "#"} target="_blank" rel="noreferrer" className={`${btn} bg-[#ff5b1f] text-onclic`}>Voir mon site</a>
              <button type="button" onClick={() => copy(status.url ?? "", "url")} className={`${btn} border border-white/20`}>{copied === "url" ? "Adresse copiée ✓" : "Copier l'adresse"}</button>
            </div>
            {status.lastError && <p role="alert" className="mt-4 rounded-2xl bg-red-500/10 p-3 text-sm text-red-300">{status.lastError}</p>}
            <ul className="mt-5 space-y-2 text-sm leading-relaxed text-white/70">
              <li>• Pour le modifier : continuez ici comme avant. « Publier les modifications » le met à jour chez vous.</li>
              <li>• Réservation, assistant IA, avis et agenda restent assurés par SiteClic.</li>
              <li>• Si vous arrêtez SiteClic, votre site reste en ligne sur votre compte.</li>
            </ul>
            {status.lastDeployAt && <p className="mt-4 text-xs text-white/45">Dernière mise à jour : {new Date(status.lastDeployAt).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <button type="button" disabled={busy} onClick={() => send()} className="text-[#ff5b1f] underline underline-offset-4 disabled:opacity-50">{busy ? WAIT[wait] : "Mettre à jour maintenant"}</button>
              <button type="button" onClick={unlink} className="text-white/50 underline underline-offset-4">Délier mon compte</button>
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
          </section>
        ) : (
          <>
            <ol className="mt-6 space-y-3">
              {/* Étape 1 */}
              <StepCard n={1} step={step} title="Créez votre compte Netlify (gratuit)" onOpen={() => setStep(1)}>
                <p>Netlify est un hébergeur connu et gratuit. Le compte est <strong className="text-white">à votre nom</strong> : votre site vous appartient.</p>
                <a href={SIGNUP} target="_blank" rel="noreferrer" className={`${btn} mt-4 bg-[#ff5b1f] text-onclic`}>Ouvrir Netlify ↗</a>
                <ul className="mt-4 space-y-1.5">
                  <li>1. Touchez <Q>Sign up with Google</Q> (le plus simple).</li>
                  <li>2. Netlify pose des questions ? Répondez au plus simple ou touchez <Q>Skip</Q>.</li>
                  <li>3. Ne créez rien d&apos;autre : revenez ici.</li>
                </ul>
                <button type="button" onClick={() => setStep(2)} className={`${btn} mt-4 border border-white/20`}>C&apos;est fait, étape suivante</button>
                <button type="button" onClick={() => setStep(2)} className="mt-3 w-full text-center text-sm text-white/50 underline underline-offset-4">J&apos;ai déjà un compte Netlify</button>
              </StepCard>

              {/* Étape 2 */}
              <StepCard n={2} step={step} title={status.oauth ? "Reliez votre compte en un bouton" : "Créez votre code de connexion"} onOpen={() => setStep(2)}>
                {status.oauth ? (
                  <>
                    <p>Netlify vous demande si SiteClic peut déposer votre site sur votre compte. Touchez <Q>Authorize</Q> : vous revenez ici tout seul.</p>
                    <button type="button" onClick={connectOauth} className={`${btn} mt-4 bg-[#ff5b1f] text-onclic`}>Relier mon compte Netlify</button>
                    <button type="button" onClick={() => setStep(3)} className="mt-3 w-full text-center text-sm text-white/50 underline underline-offset-4">Ça ne marche pas : je préfère coller un code</button>
                  </>
                ) : (
                  <>
                    <p>Ce code permet à SiteClic de déposer votre site sur votre compte. Rien d&apos;autre.</p>
                    <a href={TOKENS} target="_blank" rel="noreferrer" className={`${btn} mt-4 bg-[#ff5b1f] text-onclic`}>Ouvrir la page des codes ↗</a>
                    <ul className="mt-4 space-y-1.5">
                      <li>1. Touchez <Q>New access token</Q>.</li>
                      <li>2. Dans la case du nom, écrivez :</li>
                    </ul>
                    <button type="button" onClick={() => copy("SiteClic", "nom")}
                      className="mt-2 flex w-full items-center justify-between rounded-2xl border border-white/15 bg-white/[.04] px-4 py-3 font-mono text-[15px]">
                      SiteClic <span className="font-sans text-xs text-white/55">{copied === "nom" ? "Copié ✓" : "Copier"}</span>
                    </button>
                    <ul className="mt-3 space-y-1.5">
                      <li>3. <Q>Expiration</Q> : choisissez <Q>No expiration</Q> (ou la durée la plus longue).</li>
                      <li>4. Touchez <Q>Generate token</Q>, puis <Q>Copy</Q>.</li>
                    </ul>
                    <button type="button" onClick={() => setStep(3)} className={`${btn} mt-4 border border-white/20`}>J&apos;ai copié mon code</button>
                  </>
                )}
              </StepCard>

              {/* Étape 3 */}
              <StepCard n={3} step={step} title="Mettez votre site en ligne chez vous" onOpen={() => setStep(3)}>
                <label className="block text-white/80" htmlFor="netlify-code">Votre code Netlify</label>
                <div className="mt-2 flex gap-2">
                  <input id="netlify-code" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" spellCheck={false}
                    placeholder="nfp_…" className="min-w-0 flex-1 rounded-2xl border border-white/15 bg-white/[.04] px-4 py-3 font-mono text-base outline-none focus:border-[#ff5b1f]" />
                  <button type="button" onClick={paste} className="shrink-0 rounded-2xl border border-white/20 px-4 text-sm font-medium">Coller mon code</button>
                </div>
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[.03] px-4 py-3 text-sm leading-snug">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#ff5b1f]" />
                  <span className="text-white/75">
                    J&apos;ai compris : mon site est hébergé sur <strong className="text-white">mon propre compte Netlify</strong>, à mon nom. SiteClic ne fait que l&apos;y déposer et le mettre à jour.{" "}
                    <Link href="/cgv#heberger-soi-meme" target="_blank" className="text-[#ff5b1f] underline underline-offset-2">Conditions</Link>
                  </span>
                </label>
                <button type="button" disabled={busy || !agree || token.trim().length < 10} onClick={() => send(token)} className={`${btn} mt-4 bg-[#ff5b1f] text-onclic`}>
                  {busy ? WAIT[wait] : "Mettre mon site en ligne chez moi"}
                </button>
                {busy && <p className="mt-2 text-center text-xs text-white/50">Gardez cette page ouverte, environ une minute.</p>}
              </StepCard>
            </ol>
            {error && (
              <div role="alert" className="mt-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">
                <p>{error}</p>
                <button type="button" onClick={() => askHelp(`J'essaie d'héberger mon site moi-même et j'ai ce message : « ${error} ». Que faire ?`)}
                  className="mt-2 text-[#ff5b1f] underline underline-offset-4">Demander à l&apos;aide quoi faire</button>
              </div>
            )}
          </>
        )}

        <details className="mt-8 rounded-3xl border border-white/10 bg-white/[.02] p-5 text-sm leading-relaxed text-white/70">
          <summary className="cursor-pointer font-medium text-white">Pourquoi héberger mon site moi-même ?</summary>
          <ul className="mt-3 space-y-2">
            <li>• <strong className="text-white">C&apos;est vraiment votre site</strong> : il est sur votre compte, à votre nom, et vous en gardez le contrôle.</li>
            <li>• <strong className="text-white">Moins cher</strong> : {HOSTING.selfYear} par an au lieu de {HOSTING.year}, car c&apos;est vous qui hébergez (Netlify est gratuit pour un site de commerce).</li>
            <li>• <strong className="text-white">Rien ne change pour vous</strong> : vous modifiez toujours votre site ici, avec l&apos;IA ou vous-même.</li>
            <li>• Réservation, assistant IA, avis et agenda restent assurés par SiteClic.</li>
          </ul>
        </details>
      </div>
    </main>
  );
}

function Q({ children }: { children: React.ReactNode }) {
  return <span className="whitespace-nowrap rounded-md bg-white/10 px-1.5 py-0.5 font-medium text-white">« {children} »</span>;
}

function StepCard({ n, step, title, onOpen, children }: { n: Step; step: Step; title: string; onOpen: () => void; children: React.ReactNode }) {
  const open = n === step;
  const past = n < step;
  return (
    <li className={`rounded-3xl border p-5 transition ${open ? "border-white/20 bg-white/[.04]" : "border-white/10"}`}>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 text-left" aria-expanded={open}>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${past ? "bg-emerald-400 text-[#0b0b0d]" : open ? "bg-[#ff5b1f] text-onclic" : "bg-white/10 text-white/60"}`}>
          {past ? "✓" : n}
        </span>
        <span className={`font-semibold ${open ? "text-white" : "text-white/60"}`}>{title}</span>
      </button>
      {open && <div className="mt-4 text-[15px] leading-relaxed text-white/70">{children}</div>}
    </li>
  );
}
