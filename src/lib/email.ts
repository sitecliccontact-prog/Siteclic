import "server-only";
import nodemailer from "nodemailer";

/* E-mails automatiques envoyés par SiteClic (nouvelle réservation, commande, bienvenue, rapport du lundi…).

   Rien à coder pour les activer : il suffit d'ajouter dans Vercel (Settings → Environment Variables)
     - SMTP_USER   l'adresse qui envoie (ex. siteclic.contact@gmail.com, ou contact@siteclic.fr plus tard)
     - SMTP_PASS   son « mot de passe d'application » (Gmail) ou la clé SMTP du service d'e-mails
     - SMTP_HOST   (facultatif) smtp.gmail.com par défaut ; smtp.resend.com, smtp-relay.brevo.com…
     - SMTP_PORT   (facultatif) 465 par défaut
     - EMAIL_FROM  (facultatif) nom affiché, ex. « SiteClic <contact@siteclic.fr> »
   Les mêmes codes se collent dans Supabase (Authentication → SMTP Settings) pour les e-mails d'inscription.
   Sans ces variables, rien n'est envoyé et rien ne plante. */

export function emailEnabled() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** Pour /api/etat : les codes SMTP de Vercel sont-ils acceptés par Gmail ? (ne montre jamais les codes) */
export async function checkEmail(): Promise<string> {
  if (!emailEnabled()) return "PAS ENCORE FAIT (SMTP_USER / SMTP_PASS absents de Vercel)";
  try {
    await Promise.race([
      mailer().verify(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("délai dépassé")), 8000)),
    ]);
    return "OK";
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/535|Username and Password not accepted|BadCredentials/i.test(msg)) return "REFUSÉ par Gmail : identifiant ou mot de passe d'application faux";
    return `ERREUR : ${msg.slice(0, 160)}`;
  }
}

let transport: nodemailer.Transporter | null = null;
function mailer() {
  if (transport) return transport;
  const port = Number(process.env.SMTP_PORT || 465);
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transport;
}

export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://siteclic.vercel.app").replace(/\/$/, "");

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Mail = {
  to: string;
  subject: string;
  /** Petite ligne au-dessus du titre (ex. « Bistrot Lumen »). */
  kicker?: string;
  title: string;
  /** Paragraphes de texte simple (échappés automatiquement). */
  lines: string[];
  /** Bouton orange. */
  cta?: { label: string; url: string };
  /** Petits boutons en plus, sous le bouton orange (ex. « Ajouter à mon agenda », « Itinéraire »). */
  links?: { label: string; url: string }[];
  /** Ligne grise en bas (ex. comment désactiver ces e-mails). */
  footer?: string;
  /** Lien « Me désinscrire » (e-mails envoyés aux clients d'un commerce). */
  unsubscribe?: string;
  replyTo?: string;
  /** Nom du commerce affiché comme expéditeur (e-mails envoyés aux clients d'un commerce), à la place de « SiteClic ». */
  fromName?: string;
};

/** Gabarit « Nuit » : fond noir, titre serré, touche orange. Fonctionne dans Gmail, Outlook et Apple Mail. */
export function renderEmail(m: Omit<Mail, "to" | "subject" | "replyTo">) {
  const cta = m.cta
    ? `<tr><td style="padding:28px 0 4px"><a href="${esc(m.cta.url)}" style="display:inline-block;background:#ff5b1f;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:14px 24px;border-radius:999px">${esc(m.cta.label)}</a></td></tr>`
    : "";
  const links = m.links?.length
    ? `<tr><td style="padding:${m.cta ? "12px" : "24px"} 0 4px">${m.links.map((l) => `<a href="${esc(l.url)}" style="display:inline-block;margin:0 8px 8px 0;border:1px solid #3a3a3f;color:#f5f4f0;text-decoration:none;font-weight:600;font-size:14px;padding:11px 18px;border-radius:999px">${esc(l.label)}</a>`).join("")}</td></tr>`
    : "";
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark light"></head>
<body style="margin:0;background:#0b0b0d;padding:32px 16px;font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f5f4f0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding-bottom:28px;font-weight:800;font-size:20px;letter-spacing:-0.03em;color:#f5f4f0">${m.fromName ? esc(m.fromName) : `Site<span style="color:#ff5b1f">Clic</span>`}</td></tr>
<tr><td style="background:#151517;border:1px solid #26262a;border-radius:24px;padding:32px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${m.kicker ? `<tr><td style="font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#ff5b1f;padding-bottom:10px">${esc(m.kicker)}</td></tr>` : ""}
<tr><td style="font-weight:800;font-size:26px;line-height:1.1;letter-spacing:-0.03em;color:#f5f4f0;padding-bottom:16px">${esc(m.title)}</td></tr>
${m.lines.map((l) => `<tr><td style="font-size:15px;line-height:1.6;color:#c9c8c3;padding-bottom:8px">${esc(l)}</td></tr>`).join("")}
${cta}
${links}
</table></td></tr>
<tr><td style="padding:24px 8px 0;font-size:12px;line-height:1.6;color:#77767a">${esc(m.footer ?? "L'élégance d'une agence. La simplicité d'un clic.")}${m.unsubscribe ? ` <a href="${esc(m.unsubscribe)}" style="color:#a9a8ac;text-decoration:underline">Me désinscrire</a>` : ""}${m.fromName ? `<div style="padding-top:14px;font-size:10px;color:#5c5b60">Envoyé avec SiteClic</div>` : ""}</td></tr>
</table></td></tr></table></body></html>`;
}

/** Envoie un e-mail. Ne lance jamais d'erreur : un e-mail raté ne doit pas faire échouer une réservation. */
export async function sendEmail(m: Mail): Promise<boolean> {
  if (!emailEnabled() || !m.to.includes("@")) return false;
  try {
    const base = process.env.EMAIL_FROM || `SiteClic <${process.env.SMTP_USER}>`;
    const address = base.match(/<([^>]+)>/)?.[1] ?? base;
    const shop = m.fromName?.replace(/[\r\n"<>]/g, " ").trim().slice(0, 60);
    const from = shop ? { name: shop, address } : base;
    // Désinscription en un geste (bouton « Se désabonner » de Gmail) : adresse qui accepte l'envoi direct.
    const oneClick = m.unsubscribe?.replace("/desinscription?", "/api/desinscription?");
    await mailer().sendMail({
      from,
      to: m.to,
      replyTo: m.replyTo,
      subject: m.subject,
      ...(m.unsubscribe ? { headers: { "List-Unsubscribe": `<${oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
      html: renderEmail(m),
      text: [m.kicker, m.title, "", ...m.lines, m.cta ? `\n${m.cta.label} : ${m.cta.url}` : "", ...(m.links ?? []).map((l) => `${l.label} : ${l.url}`), "", m.footer ?? "", m.unsubscribe ? `Me désinscrire : ${m.unsubscribe}` : ""].filter((x) => x !== undefined).join("\n"),
    });
    return true;
  } catch (e) {
    console.error("E-mail non envoyé", e);
    return false;
  }
}

export const OWNER_FOOTER = "Vous recevez cet e-mail car vous avez un site SiteClic. Pour ne plus les recevoir : Mes sites → Mon compte.";
