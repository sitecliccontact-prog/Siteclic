import "server-only";

/* SMS automatiques (rappels de la veille) par Brevo. Sans clé BREVO_API_KEY dans Vercel, aucun SMS n'est envoyé
   (les rappels partent seulement par e-mail). Prix indicatif : environ 5 centimes le SMS en France. */

export const smsEnabled = () => Boolean(process.env.BREVO_API_KEY);

/** Envoie un SMS. Renvoie true si Brevo l'a accepté. */
export async function sendSms(to: string, text: string): Promise<boolean> {
  const key = process.env.BREVO_API_KEY;
  if (!key) return false;
  const recipient = to.replace(/[^\d+]/g, "").replace(/^0([67])/, "+33$1").replace(/^\+/, "");
  if (!/^\d{8,15}$/.test(recipient)) return false;
  // Expéditeur : 11 lettres maximum, sans espace.
  const sender = (process.env.SMS_SENDER || "SiteClic").replace(/[^A-Za-z0-9]/g, "").slice(0, 11) || "SiteClic";
  const body = JSON.stringify({ sender, recipient, content: text.slice(0, 600), type: "transactional" });
  const headers = { "api-key": key, "Content-Type": "application/json", accept: "application/json" };
  try {
    // Adresse actuelle de Brevo, puis l'ancienne si besoin.
    let res = await fetch("https://api.brevo.com/v3/transactionalSMS/send", { method: "POST", headers, body });
    if (res.status === 404) res = await fetch("https://api.brevo.com/v3/transactionalSMS/sms", { method: "POST", headers, body });
    if (!res.ok) console.error("SMS refusé", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (e) {
    console.error("SMS", e);
    return false;
  }
}
