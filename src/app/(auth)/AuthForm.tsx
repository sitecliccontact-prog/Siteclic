"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseReady } from "@/lib/supabase/config";
import { isDisposable } from "@/lib/disposable";
import { emailTypo } from "@/lib/email-typo";
import { webmail } from "@/lib/webmail";
import { EyeButton } from "./EyeButton";

type Mode = "connexion" | "inscription";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // Jury-500 n°34 : « Un compte existe déjà » propose de se connecter ou de changer de mot de passe.
  const [exists, setExists] = useState(false);
  // Jury-500 n°29 : « Je n'ai rien reçu, renvoyer » (1 minute d'attente entre deux envois).
  const [canResend, setCanResend] = useState(false);
  const [wait, setWait] = useState(0);
  const [resent, setResent] = useState(false);
  const [trade, setTrade] = useState("");
  const typo = emailTypo(email);
  const box = webmail(email);
  const isSignup = mode === "inscription";

  // Lien de parrainage (…/inscription?parrain=CODE) : gardé jusqu'à l'ouverture du tableau de bord.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("parrain");
    if (code && /^[A-Za-z0-9]{6}$/.test(code)) try { localStorage.setItem("sc_parrain", code.toUpperCase()); } catch {}
    // Métier touché sur la page d'accueil : gardé pour le questionnaire.
    const asked = new URLSearchParams(window.location.search).get("metier");
    if (asked && asked.length <= 30) {
      setTrade(asked);
      try { localStorage.setItem("sc_metier", asked); } catch {}
    }
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function resend() {
    if (wait > 0 || !supabaseReady) return;
    setWait(60);
    setResent(false);
    const { error } = await createClient().auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error && !/rate|seconds/i.test(error.message)) setError("L'e-mail n'a pas pu repartir. Réessayez dans quelques minutes ou écrivez-nous.");
    else setResent(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setExists(false);
    if (isSignup && !shopName.trim()) return setError("Indiquez le nom de votre commerce.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Cette adresse e-mail ne semble pas valide.");
    if (password.length < (isSignup ? 8 : 1)) return setError(isSignup ? "Le mot de passe doit faire au moins 8 caractères." : "Indiquez votre mot de passe.");
    if (!supabaseReady) {
      setInfo("Les comptes ne sont pas encore ouverts. Réessayez plus tard.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    try {
      if (isSignup) {
        if (isDisposable(email)) throw new Error("jetable");
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { shop_name: shopName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setInfo("Presque fini ! Ouvrez l'e-mail que nous venons d'envoyer pour confirmer votre compte (regardez aussi dans les spams). Si vous aviez déjà un compte avec cette adresse, connectez-vous simplement.");
          setCanResend(true);
          setWait(60);
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
      // Cet appareil devient l'un des 2 appareils connectés du compte.
      await supabase.rpc("claim_session").then(() => null, () => null);
      router.push("/tableau-de-bord");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setError(translate(msg));
      if (/already registered/i.test(msg)) setExists(true);
      if (/not confirmed/i.test(msg)) setCanResend(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {isSignup && trade && <p className="rounded-xl bg-sand px-4 py-3 text-sm">Votre métier : <span className="font-medium">{trade}</span> ✓</p>}
      {isSignup && (
        <Field label="Nom de votre commerce" htmlFor="shop">
          <input id="shop" required value={shopName} onChange={(e) => setShopName(e.target.value)}
            placeholder="Ex. Le Petit Bistrot" autoComplete="organization" className={inputCls} />
        </Field>
      )}
      <Field label="Adresse e-mail" htmlFor="email">
        <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.fr" autoComplete="email" inputMode="email" className={inputCls} />
        {typo && (
          <button type="button" onClick={() => setEmail(typo)} className="mt-1.5 text-left text-sm text-muted">
            Vouliez-vous dire <span className="font-medium text-ink underline underline-offset-2">{typo}</span> ?
          </button>
        )}
      </Field>
      <Field label="Mot de passe" htmlFor="password"
        hint={isSignup ? "8 caractères minimum" : undefined}>
        <div className="relative">
          <input id="password" type={show ? "text" : "password"} required minLength={8} value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? "new-password" : "current-password"} className={`${inputCls} pr-14`} />
          <EyeButton shown={show} onToggle={() => setShow((v) => !v)} />
        </div>
      </Field>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
          {exists && (
            <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              <Link href="/connexion" className="font-medium underline underline-offset-4">Me connecter</Link>
              <Link href="/mot-de-passe-oublie" className="font-medium underline underline-offset-4">Mot de passe oublié</Link>
            </span>
          )}
        </div>
      )}
      {info && <p role="status" className="rounded-xl bg-sand px-4 py-3 text-sm text-ink">{info}</p>}
      {canResend && box && (
        <a href={box.url} target="_blank" rel="noopener"
          className="block w-full rounded-full bg-clic py-3.5 text-center font-medium text-onclic">Ouvrir {box.name}</a>
      )}
      {canResend && (
        <p className="text-center text-sm text-muted">
          {resent && wait > 0 ? "C'est renvoyé ✉️ Regardez aussi dans les spams. " : ""}
          <button type="button" onClick={resend} disabled={wait > 0}
            className="font-medium text-ink underline underline-offset-4 disabled:no-underline disabled:opacity-60">
            {wait > 0 ? `Je n'ai rien reçu : renvoyer (dans ${wait} s)` : "Je n'ai rien reçu : renvoyer l'e-mail"}
          </button>
        </p>
      )}

      <button type="submit" disabled={loading}
        className="w-full rounded-full bg-clic py-3.5 font-semibold text-onclic transition hover:bg-clic-dark disabled:opacity-60">
        {loading ? "Un instant…" : isSignup ? "Créer mon compte" : "Me connecter"}
      </button>
      {!isSignup && (
        <p className="text-center">
          <Link href="/mot-de-passe-oublie" className="inline-block py-2 text-base font-medium text-clic underline underline-offset-4">Mot de passe oublié ?</Link>
        </p>
      )}
      {isSignup && (
        <p className="text-center text-xs leading-relaxed text-muted">
          En créant votre compte, vous acceptez les <Link href="/cgv" className="underline underline-offset-2">conditions de vente</Link> et
          la <Link href="/confidentialite" className="underline underline-offset-2">politique de confidentialité</Link>.
        </p>
      )}

      <p className="pt-2 text-center text-sm text-muted">
        {isSignup ? (
          <>Déjà un compte ? <Link href="/connexion" className="font-medium text-ink underline underline-offset-4">Se connecter</Link></>
        ) : (
          <>Pas encore de compte ? <Link href="/inscription" className="font-medium text-ink underline underline-offset-4">Créer mon site</Link></>
        )}
      </p>
    </form>
  );
}

export const inputCls =
  "w-full rounded-2xl border border-line bg-card px-4 py-3.5 text-base outline-none transition placeholder:text-muted focus:border-ink focus:ring-4 focus:ring-ink/5";

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
        {label}
        {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

function translate(msg: string) {
  if (msg === "jetable") return "Les adresses e-mail jetables ne sont pas acceptées. Utilisez votre vraie adresse.";
  if (/invalid login/i.test(msg)) return "E-mail ou mot de passe incorrect.";
  if (/not confirmed/i.test(msg)) return "Confirmez d'abord votre adresse : touchez le lien reçu par e-mail (regardez aussi dans les spams).";
  if (/rate limit|too many|seconds/i.test(msg)) return "Trop d'essais d'affilée. Patientez une minute, puis réessayez.";
  if (/fetch|network/i.test(msg)) return "Pas de connexion Internet. Vérifiez votre réseau, puis réessayez.";
  if (/already registered/i.test(msg)) return "Un compte existe déjà avec cet e-mail.";
  // Jury 29/12 n°30 : la vraie raison, pas toujours « 8 caractères ».
  if (/different from the old|same_password/i.test(msg)) return "Choisissez un mot de passe différent de l'ancien.";
  if (/pwned|leaked|compromised|known to be weak|easy to guess/i.test(msg)) return "Ce mot de passe est trop connu, on pourrait le deviner. Choisissez-en un autre.";
  if (/should contain|at least one character/i.test(msg)) return "Ajoutez une majuscule, une minuscule et un chiffre à votre mot de passe.";
  if (/password.*(at least|characters|short|length)/i.test(msg)) return "Le mot de passe doit faire au moins 8 caractères.";
  if (/password/i.test(msg)) return "Ce mot de passe n'est pas accepté. Essayez-en un plus long, avec des lettres et des chiffres.";
  if (/email/i.test(msg)) return "Cette adresse e-mail ne semble pas valide.";
  return "Une erreur est survenue. Réessayez dans un instant.";
}
