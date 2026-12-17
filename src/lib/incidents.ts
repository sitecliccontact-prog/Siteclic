import "server-only";
import { createClient as createAnon } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseReady, supabaseUrl } from "@/lib/supabase/config";
import { serverKey } from "@/lib/push";
import { APP_URL, emailEnabled, sendEmail } from "@/lib/email";
import { CONTACT_EMAIL } from "@/components/ContactTeam";

/* Journal des erreurs de SiteClic (texte SQL 29).
   Chaque panne est notée dans la base. Le propriétaire reçoit un e-mail :
   - tout de suite pour une panne grave (crédit IA épuisé, clé IA refusée, e-mails en panne) ;
   - quand la même erreur arrive 3 fois en une heure (= un vrai problème, pas un hasard).
   Rien ici ne lance d'erreur : noter une panne ne doit jamais en créer une autre. */

export type Incident = {
  source: "serveur" | "ia" | "ecran" | "email" | "paiement";
  message: string;
  path?: string;
  slug?: string;
  detail?: string;
};

/** Pannes qui bloquent tous les clients d'un coup : alerte dès la première fois. */
const CRITICAL = /IA-crédit|IA-401|credit balance|SMTP|Username and Password not accepted|cle_serveur/i;

/** Regroupe les erreurs identiques (sans les chiffres, dates et identifiants qui changent à chaque fois). */
export function fingerprint(i: Incident) {
  const msg = i.message
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, "#")
    .replace(/\d+/g, "#")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return `${i.source}:${msg}`.slice(0, 120);
}

export async function logIncident(i: Incident, opts: { alert?: boolean } = {}): Promise<void> {
  try {
    if (!supabaseReady) return;
    const key = serverKey();
    if (!key) return;
    const fp = fingerprint(i);
    const db = createAnon(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
    const { data, error } = await db.rpc("incident_log", {
      p_key: key, p_source: i.source, p_fingerprint: fp, p_message: i.message.slice(0, 500),
      p_path: (i.path ?? "").slice(0, 200), p_slug: (i.slug ?? "").slice(0, 80), p_detail: (i.detail ?? "").slice(0, 2000),
    });
    if (error) return; // texte SQL 29 pas encore lancé : on ne fait rien de plus.
    const times = typeof data === "number" ? data : 0;
    const critical = CRITICAL.test(i.message);
    if (opts.alert === false) return;
    if ((critical && times === 1) || times === 3) await alertOwner(i, times, critical);
  } catch {
    /* jamais d'erreur en cascade */
  }
}

async function alertOwner(i: Incident, times: number, critical: boolean) {
  if (!emailEnabled()) return;
  const what = critical ? "Panne importante" : "Erreur répétée";
  await sendEmail({
    to: CONTACT_EMAIL,
    subject: `⚠️ ${what} sur SiteClic : ${i.message.slice(0, 60)}`,
    kicker: "Alerte automatique",
    title: critical ? "Une panne bloque peut-être vos clients." : `La même erreur est arrivée ${times} fois en 1 heure.`,
    lines: [
      `Erreur : ${i.message}`,
      i.path ? `Page : ${i.path}` : "",
      i.slug ? `Site : ${i.slug}` : "",
      `Origine : ${i.source}`,
      critical && /crédit|credit/i.test(i.message)
        ? "À faire : racheter du crédit sur console.anthropic.com (Billing), puis réessayer."
        : "À faire : copie cet e-mail dans Claude, il trouvera la cause et la réparera.",
    ].filter(Boolean),
    cta: { label: "Voir toutes les erreurs", url: `${APP_URL}/tableau-de-bord/statistiques#incidents` },
    footer: "E-mail envoyé automatiquement par SiteClic (au plus 1 par erreur et par heure).",
  });
}
