import "server-only";
import { createECDH, createHash, createHmac } from "node:crypto";
import webpush from "web-push";
import { createClient as createAnon } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseReady, supabaseUrl } from "@/lib/supabase/config";
import { APP_URL, OWNER_FOOTER, emailEnabled, sendEmail } from "@/lib/email";

/* Notifications sur le téléphone du commerçant (Web Push).
   Les clés viennent de VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY si elles existent, sinon elles sont dérivées
   de la clé secrète déjà présente sur le serveur : aucune nouvelle variable à ajouter dans Vercel. */

const b64url = (b: Buffer) => b.toString("base64url");

function rootSecret() {
  return process.env.VAPID_PRIVATE_KEY || process.env.ANTHROPIC_API_KEY || "";
}

let keys: { publicKey: string; privateKey: string } | null = null;
export function vapidKeys() {
  if (keys) return keys;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
    return keys;
  }
  const secret = rootSecret();
  if (!secret) return null;
  const priv = createHmac("sha256", secret).update("siteclic-vapid-v1").digest();
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(priv);
  keys = { publicKey: b64url(ecdh.getPublicKey()), privateKey: b64url(priv) };
  return keys;
}

/** Clé que le serveur présente à la base pour lire les téléphones des commerçants. */
export function serverKey() {
  const secret = rootSecret();
  return secret ? createHmac("sha256", secret).update("siteclic-server-v1").digest("hex") : "";
}
export const serverKeyHash = () => createHash("sha256").update(serverKey()).digest("hex");

function anon() {
  return createAnon(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
}

type Target = { endpoint: string; p256dh: string; auth: string };
/** links : boutons en plus dans l'e-mail au commerçant (ex. « Confirmer » / « Refuser » en 1 toucher, jury-500 n°308). */
type Note = { title: string; body: string; url?: string; tag?: string; links?: { label: string; url: string }[] };

export async function sendTo(targets: Target[], note: Note) {
  const k = vapidKeys();
  if (!k || !targets.length) return;
  const db = anon();
  const key = serverKey();
  await Promise.all(targets.map(async (t) => {
    try {
      await webpush.sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, JSON.stringify(note), {
        vapidDetails: { subject: "https://siteclic.vercel.app", publicKey: k.publicKey, privateKey: k.privateKey },
        TTL: 60 * 60 * 12,
        urgency: "high",
      });
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      // Téléphone désabonné ou appli désinstallée : on l'oublie.
      if (code === 404 || code === 410) await db.rpc("push_forget", { p_key: key, p_endpoint: t.endpoint });
    }
  }));
}

/** Prévient le commerçant d'un site (nouvelle réservation, commande…). Ne fait jamais échouer la demande du client. */
export async function notifyOwner(slug: string | undefined, note: Note) {
  if (!slug || !supabaseReady || slug.startsWith("exemple-")) return;
  // Jury-500 n°309 : le nom du site dans la notification (« Belati Bandol · Paul, 4 pers., samedi 20 h »).
  const owner = await anon().rpc("owner_contact", { p_key: serverKey(), p_slug: slug })
    .then(({ data, error }) => (error ? null : ((Array.isArray(data) ? data[0] : data) as { email?: string; site?: string } | null)), () => null);
  const named = owner?.site ? { ...note, body: `${owner.site} · ${note.body}` } : note;
  await Promise.all([
    (async () => {
      const { data } = await anon().rpc("push_targets", { p_key: serverKey(), p_slug: slug });
      await sendTo((data as Target[] | null) ?? [], named);
    })().catch((e) => console.error("Notification", e)),
    emailOwner(owner, note),
  ]);
}

/** Le même message, par e-mail, à l'adresse du commerçant (s'il n'a pas coupé les e-mails dans « Mon compte »). */
async function emailOwner(row: { email?: string; site?: string } | null, note: Note) {
  if (!emailEnabled()) return;
  try {
    if (!row?.email) return;
    await sendEmail({
      to: row.email,
      subject: `${note.title.replace(/[✓✔]/g, "").trim()} · ${row.site ?? "votre site"}`,
      kicker: row.site,
      title: note.title,
      lines: [note.body],
      ...(note.links?.length
        ? { cta: note.links[0], links: [...note.links.slice(1), { label: "Ouvrir SiteClic", url: `${APP_URL}${note.url ?? "/tableau-de-bord"}` }] }
        : { cta: { label: "Ouvrir SiteClic", url: `${APP_URL}${note.url ?? "/tableau-de-bord"}` } }),
      footer: OWNER_FOOTER,
    });
  } catch (e) {
    console.error("E-mail commerçant", e);
  }
}

/** Jury-500 n°291 : adresse de réponse des e-mails envoyés aux clients d'un commerce = celle du commerçant
    (e-mail de contact du site, sinon celui de son compte). Une annulation arrive chez lui, pas chez SiteClic. */
export async function ownerReplyTo(slug: string | undefined, contactEmail?: string) {
  const own = (contactEmail ?? "").trim();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(own)) return own;
  if (!slug || !supabaseReady) return undefined;
  try {
    const { data } = await anon().rpc("owner_contact", { p_key: serverKey(), p_slug: slug });
    const row = (Array.isArray(data) ? data[0] : data) as { email?: string } | null;
    return row?.email || undefined;
  } catch {
    return undefined;
  }
}

/** « ven. 12 déc. à 20h » */
export function whenLabel(day: string, time?: string) {
  const d = new Date(`${day}T12:00:00Z`);
  const s = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(d);
  return time ? `${s} à ${time.replace(":", "h")}` : s;
}
