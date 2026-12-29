import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { billingEnabled, getSubscription } from "@/lib/billing/stripe";
import { boughtEdits, boughtVideoCredits } from "@/lib/billing/edit-packs";
import { trialPass, trialPassMode } from "@/lib/billing/trial-pass";
import { isDisposable } from "@/lib/disposable";
import { EDITS_PER_SITE, TRIAL_PASS, VIDEO_INCLUDED } from "@/lib/pricing";

/* Limites d'utilisation de l'IA, pour protéger le crédit IA.
   Le compteur est dans la table ai_usage (supabase/05-limites-ia.sql) : les clients ne peuvent pas l'effacer. */

/** Compte non abonné : sites créés ou importés par l'IA, au total. */
export const FREE_SITES = 2;
/** Compte non abonné : modifications par l'IA, au total. */
export const FREE_EDITS = 10;
/* Clients payants : JAMAIS d'illimité (décidé le 07/12). Chaque site payé donne EDITS_PER_SITE modifications par l'IA
   (50), et le nombre de sites créés par l'IA est celui acheté (1 ou 5), en plus de l'essai gratuit.
   Les modifications faites soi-même (« Modifier moi-même ») restent illimitées : elles ne coûtent rien. */

/** Comptes de l'équipe SiteClic : jamais bloqués. */
export { isTeam } from "@/lib/team";
import { adminClient } from "@/lib/supabase/admin";
import { allow, DAY } from "@/lib/rate";
import { isTeam } from "@/lib/team";

/** Nombre de sites payés (0 = compte gratuit). */
async function paidSites(user: User) {
  if (!billingEnabled()) return 0;
  const sub = await getSubscription(user).catch(() => null);
  return sub?.active ? sub.sites ?? 1 : 0;
}

type Kind = "creation" | "import" | "modification";
type Counts = { total: number; last_day: number; last_month: number };
/** pass = proposer le pass essai à 1 € (en plus des tarifs). */
/** packs = proposer les packs de modifications par l'IA. */
export type Blocked = { message: string; subscribe: boolean; pass?: boolean; packs?: boolean };

const NOT_READY: Blocked = {
  message: "L'IA est indisponible pour le moment. Réessayez dans quelques minutes.",
  subscribe: false,
};

/** Message quand il n'y a plus de modifications par l'IA : on propose les packs (onglet « Packs IA »). */
const EDITS_EMPTY: Blocked = {
  message: "Vous avez utilisé toutes vos modifications par l'IA. Rechargez avec un pack dès 3 € (onglet « Packs IA »), ou modifiez votre site vous-même, sans limite (onglet « Modifier moi-même »).",
  subscribe: false,
  packs: true,
};

function paidVerdict(kind: Kind, sites: number, c: Counts, extra = 0): Blocked | null {
  if (kind === "modification") {
    const max = sites * EDITS_PER_SITE + FREE_EDITS + extra;
    return c.total > max ? EDITS_EMPTY : null;
  }
  return c.total > sites + FREE_SITES
    ? { message: `Vous avez créé tous les sites de votre offre. Pour en créer d'autres, choisissez un site en plus ou le pack 5 sites.`, subscribe: true }
    : null;
}

function verdict(kind: Kind, paying: boolean, c: Counts): Blocked | null {
  if (paying) return null;
  if (kind === "modification") {
    return c.total > FREE_EDITS
      ? { message: `Vous avez utilisé vos ${FREE_EDITS} modifications gratuites par l'IA. Rechargez avec un pack dès 3 € (onglet « Packs IA »), ou modifiez votre site vous-même (onglet « Modifier moi-même »).`, subscribe: true, packs: true }
      : null;
  }
  return c.total > FREE_SITES
    ? { message: `Vous avez déjà créé ${FREE_SITES} sites gratuits. Pour en créer d'autres, choisissez un site à 20 € ou le pack 5 sites à 50 €. Vous pouvez toujours modifier vos sites existants.`, subscribe: true }
    : null;
}

/** Pour l'affichage : le compte peut-il encore créer un site ? (sans rien compter) */
export async function creationBlocked(supabase: SupabaseClient, user: User): Promise<Blocked | null> {
  if (isTeam(user)) return null;
  const sites = await paidSites(user);
  const paying = sites > 0;
  const { data, error } = await supabase.rpc("ai_use_counts", { p_kind: "creation" }).single<Counts>();
  if (error || !data) return paying ? null : NOT_READY;
  if (paying) return paidVerdict("creation", sites, { ...data, total: data.total + 1 });
  if (trialPassMode()) return passCheck(supabase, user, "creation", false);
  // +1 : on regarde si une création de plus serait acceptée.
  const next = { total: data.total + 1, last_day: data.last_day + 1, last_month: data.last_month + 1 };
  // Les sites créés avant la mise en place du compteur comptent aussi.
  const { count } = await supabase.from("sites").select("id", { count: "exact", head: true });
  next.total = Math.max(next.total, (count ?? 0) + 1);
  return verdict("creation", paying, next);
}

/** À appeler juste avant d'utiliser l'IA : note l'utilisation, ou renvoie pourquoi c'est refusé. */
export async function consumeAi(supabase: SupabaseClient, user: User, kind: Kind): Promise<Blocked | null> {
  if (isTeam(user)) return null;
  const sites = await paidSites(user);
  const extra = kind === "modification" ? await boughtEdits(supabase, user).catch((e) => { console.error("Lecture des packs IA", e); return 0; }) : 0;
  if (sites > 0) {
    const { data, error } = await supabase.rpc("record_ai_use", { p_kind: kind }).single<Counts>();
    if (error || !data) { console.error("Compteur IA indisponible", error); return NOT_READY; }
    return paidVerdict(kind, sites, data, extra);
  }
  if (extra > 0) {
    // Pas de site payé mais des packs achetés : l'essai + les packs, comptés sur tout l'historique du compte.
    const tp = trialPassMode() ? await trialPass(supabase, user).catch(() => null) : null;
    const base = trialPassMode() ? (tp?.passes ?? 0) * TRIAL_PASS.edits : FREE_EDITS;
    const { data, error } = await supabase.rpc("record_ai_use", { p_kind: kind }).single<Counts>();
    if (error || !data) { console.error("Compteur IA indisponible", error); return NOT_READY; }
    return data.total > base + extra ? EDITS_EMPTY : null;
  }
  if (trialPassMode()) return passCheck(supabase, user, kind, true);
  if (kind !== "modification") {
    const { count } = await supabase.from("sites").select("id", { count: "exact", head: true });
    if ((count ?? 0) >= FREE_SITES) return verdict(kind, false, { total: FREE_SITES + 1, last_day: 0, last_month: 0 });
  }
  if (isDisposable(user.email ?? "")) return { message: "Les adresses e-mail jetables ne permettent pas l'essai gratuit. Inscrivez-vous avec votre vraie adresse.", subscribe: true };
  return freeGate(supabase, kind);
}

/** Modifications par l'IA restantes, pour l'affichage (section « Packs IA »). null = sans limite (équipe SiteClic). */
export async function editsLeft(supabase: SupabaseClient, user: User): Promise<{ left: number | null; total: number | null; bought: number }> {
  if (isTeam(user)) return { left: null, total: null, bought: 0 };
  const [sites, bought] = await Promise.all([paidSites(user), boughtEdits(supabase, user).catch(() => 0)]);
  let base: number;
  if (sites > 0) base = sites * EDITS_PER_SITE + FREE_EDITS;
  else if (trialPassMode()) base = ((await trialPass(supabase, user).catch(() => null))?.passes ?? 0) * TRIAL_PASS.edits;
  else base = FREE_EDITS;
  const { data } = await supabase.rpc("ai_use_counts", { p_kind: "modification" }).single<Counts>();
  const used = data?.total ?? 0;
  const total = base + bought;
  return { left: Math.max(0, total - used), total, bought };
}

/* Pass essai à 1 € : remplace l'essai gratuit dès que le paiement Stripe est ouvert.
   1 pass = TRIAL_PASS.sites site(s) créé(s) par l'IA + TRIAL_PASS.edits modifications par l'IA, comptés depuis le premier achat. */
export const PASS_NONE: Blocked = {
  message: `Essayez SiteClic pour ${TRIAL_PASS.price} : l'IA crée ${TRIAL_PASS.sites} site pour vous, puis vous faites ${TRIAL_PASS.edits} modifications par l'IA. Ou choisissez directement votre site à 20 €.`,
  subscribe: true,
  pass: true,
};
const PASS_DONE: Record<"site" | "edit", Blocked> = {
  site: { message: `Votre essai à ${TRIAL_PASS.price} est utilisé (${TRIAL_PASS.sites} site créé par l'IA). Pour créer d'autres sites, choisissez votre site à 20 € ou le pack 5 sites, ou reprenez un essai à ${TRIAL_PASS.price}.`, subscribe: true, pass: true },
  edit: { message: `Vous avez utilisé les ${TRIAL_PASS.edits} modifications par l'IA de votre essai. Rechargez avec un pack dès 3 € (onglet « Packs IA »), choisissez votre site à 20 € (${EDITS_PER_SITE} modifications par l'IA), ou modifiez votre site vous-même (onglet « Modifier moi-même »).`, subscribe: true, packs: true },
};

async function passCheck(supabase: SupabaseClient, user: User, kind: Kind, record: boolean): Promise<Blocked | null> {
  const tp = await trialPass(supabase, user).catch((e) => { console.error("Lecture du pass essai", e); return null; });
  if (!tp) return { message: "Impossible de vérifier votre essai pour le moment. Réessayez dans un instant.", subscribe: false };
  if (!tp.passes || !tp.since) return PASS_NONE;
  const edit = kind === "modification";
  const max = tp.passes * (edit ? TRIAL_PASS.edits : TRIAL_PASS.sites);
  let used: number;
  const since = await supabase.rpc("ai_use_since", { p_kind: kind, p_since: tp.since });
  if (!since.error && typeof since.data === "number") used = since.data;
  else {
    // Texte SQL 27 pas encore exécuté : on compte tout l'historique du compte.
    const all = await supabase.rpc("ai_use_counts", { p_kind: kind }).single<Counts>();
    if (all.error || !all.data) return NOT_READY;
    used = all.data.total;
  }
  if (used >= max) return PASS_DONE[edit ? "edit" : "site"];
  if (!record) return null;
  const { error } = await supabase.rpc("record_ai_use", { p_kind: kind }).single<Counts>();
  if (error) { console.error("Compteur IA indisponible", error); return NOT_READY; }
  return null;
}

/** Pour les routes réservées aux abonnés : un pass essai acheté y donne aussi accès (les limites sont comptées à part). */
export async function hasTrialPass(supabase: SupabaseClient, user: User) {
  if (!trialPassMode()) return false;
  const tp = await trialPass(supabase, user).catch(() => null);
  return Boolean(tp?.passes);
}

/* Essai gratuit : une seule fois par personne (alias Gmail, même téléphone, même connexion Internet), e-mail confirmé,
   et une dépense IA gratuite maximale par jour (réglable dans « Mes statistiques »). */
const GATE_MESSAGES: Record<string, Blocked> = {
  confirmer: { message: "Confirmez d'abord votre adresse e-mail (lien reçu par e-mail, regardez aussi dans les spams).", subscribe: false },
  essai_ferme: { message: "L'essai gratuit est fermé pour le moment. Choisissez une offre pour continuer avec l'IA.", subscribe: true },
  deja_utilise: { message: "Cette adresse e-mail a déjà profité de l'essai gratuit. Choisissez une offre pour continuer.", subscribe: true },
  appareil: { message: "L'essai gratuit a déjà été utilisé sur cet appareil avec un autre compte. Choisissez une offre pour continuer.", subscribe: true },
  internet: { message: "Trop d'essais gratuits depuis cette connexion aujourd'hui. Réessayez demain ou choisissez une offre.", subscribe: true },
  budget: { message: "Beaucoup de monde essaie SiteClic aujourd'hui : les essais gratuits reprennent demain. Choisissez une offre pour continuer tout de suite.", subscribe: true },
};

async function freeGate(supabase: SupabaseClient, kind: Kind): Promise<Blocked | null> {
  const h = await headers();
  const ip = (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "").trim();
  const device = (await cookies()).get("sc_dev")?.value ?? null;
  const limit = kind === "modification" ? FREE_EDITS : FREE_SITES;
  const gate = await supabase.rpc("free_ai_gate", { p_kind: kind, p_limit: limit, p_device: device, p_ip: ip || null })
    .single<Counts & { verdict: string }>();
  if (!gate.error && gate.data) {
    if (gate.data.verdict === "ok") return null;
    return GATE_MESSAGES[gate.data.verdict] ?? verdict(kind, false, { ...gate.data, total: limit + 1 });
  }
  // Texte SQL 14 pas encore exécuté : ancien compteur.
  if (gate.error && gate.error.code !== "PGRST202" && gate.error.code !== "42883") console.error("Contrôle essai gratuit", gate.error);
  const { data, error } = await supabase.rpc("record_ai_use", { p_kind: kind }).single<Counts>();
  if (error || !data) {
    console.error("Compteur IA indisponible", error);
    return NOT_READY;
  }
  return verdict(kind, false, data);
}

/** Crédits de vidéos IA (Mode cinéma) : VIDEO_INCLUDED par site payé + packs achetés, moins ceux utilisés.
    Chaque crédit utilisé = une ligne « video » dans ai_usage (un essai = 1 ligne, une qualité max = 3 lignes).
    null = sans limite (équipe SiteClic). Tant que le paiement n'est pas branché, seule l'équipe peut en créer. */
export async function videoCredits(supabase: SupabaseClient, user: User): Promise<{ left: number; total: number } | null> {
  if (isTeam(user)) return null;
  const [sites, bought] = await Promise.all([paidSites(user), boughtVideoCredits(supabase, user).catch(() => 0)]);
  const total = sites * VIDEO_INCLUDED + bought;
  const { data, error } = await supabase.rpc("ai_use_counts", { p_kind: "video" }).single<Counts>();
  if (error && total > 0) throw error;
  return { left: Math.max(0, total - (data?.total ?? 0)), total };
}

/** Avant de lancer une vidéo : reste-t-il assez de crédits ? (null = oui) */
export async function canMakeVideo(supabase: SupabaseClient, user: User, cost: number): Promise<Blocked | null> {
  const c = await videoCredits(supabase, user).catch((err) => { console.error("Compteur vidéo indisponible", err); return undefined; });
  if (c === null) return null;
  if (c === undefined) return NOT_READY;
  if (c.left >= cost) return null;
  if (c.total === 0) return { message: "Les vidéos par l'IA se prennent en packs (dès 3 €), dans l'onglet « Packs ». La formule Premium en comprend aussi.", subscribe: false, packs: true };
  return { message: `Il vous reste ${c.left} crédit${c.left > 1 ? "s" : ""}, il en faut ${cost}. Rechargez dans l'onglet « Packs » (dès 3 €).`, subscribe: false, packs: true };
}

/** Une fois la vidéo lancée : on note les crédits utilisés. */
export async function recordVideo(supabase: SupabaseClient, user: User, cost: number) {
  if (isTeam(user)) return;
  for (let k = 0; k < cost; k++) {
    const { error } = await supabase.rpc("record_ai_use", { p_kind: "video" }).single<Counts>();
    if (error) { console.error("Compteur vidéo : enregistrement impossible", error); return; }
  }
}

/** Jury 29/12 n°6 et 36 : rend la dernière modification par l'IA (annulée tout de suite, ou rien n'a changé).
    Limité par jour : l'IA a quand même travaillé. Sans la clé serveur, rien n'est rendu. */
export async function giveBackEdit(user: User, reason: "annule" | "rien", perDay: number): Promise<boolean> {
  const db = adminClient();
  if (!db || isTeam(user)) return false;
  const { data } = await db.from("ai_usage").select("id").eq("user_id", user.id).eq("kind", "modification")
    .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data || !(await allow(`rendu-${reason}:${user.id}`, perDay, DAY))) return false;
  const { error } = await db.from("ai_usage").delete().eq("id", data.id);
  if (error) console.error("Modification non rendue", error);
  return !error;
}
