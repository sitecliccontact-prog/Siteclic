import { createHmac, timingSafeEqual } from "node:crypto";
import { assistantReply, type ChatMessage } from "@/lib/site/assistant";
import { askCallback, bookTable } from "@/lib/site/booking";
import { capacityProblem, openingProblem } from "@/lib/site/booking-check";
import { dayLoad } from "@/lib/site/load";
import { getPublishedSite } from "@/lib/site/published";
import { createClient } from "@/lib/supabase/server";

/* Standard téléphonique IA (option 49 €/mois, version de base).
   SiteClic attribue au commerce un numéro Twilio ; le commerçant renvoie sa ligne dessus quand il est occupé ou fermé.
   Twilio appelle cette adresse (« A call comes in » → https://siteclic.vercel.app/api/telephone?slug=<adresse du site>) :
   la voix accueille, écoute, l'assistant du site répond (Haiku, quelques centimes l'appel) et peut prendre la réservation.
   La conversation est gardée dans l'adresse de l'étape suivante (12 échanges au plus). Sans TWILIO_AUTH_TOKEN, rien ne marche. */

export const maxDuration = 60;

const VOICE = "Google.fr-FR-Neural2-A";
const esc = (t: string) => t.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c]!));
const twiml = (inner: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`, { headers: { "Content-Type": "text/xml" } });
const say = (t: string) => `<Say language="fr-FR" voice="${VOICE}">${esc(t)}</Say>`;

/** Vérifie que l'appel vient bien de Twilio (signature HMAC-SHA1 de l'adresse + paramètres triés). */
function fromTwilio(request: Request, form: URLSearchParams) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  const sig = request.headers.get("x-twilio-signature") ?? "";
  if (!token || !sig) return false;
  const url = request.url.replace(/^http:/, "https:");
  const data = url + [...form.keys()].sort().map((k) => k + form.get(k)).join("");
  const expected = createHmac("sha1", token).update(data).digest("base64");
  const a = Buffer.from(expected), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

function pack(h: ChatMessage[]) {
  return Buffer.from(JSON.stringify(h.slice(-12))).toString("base64url");
}
function unpack(v: string | null): ChatMessage[] {
  try {
    const h = JSON.parse(Buffer.from(v ?? "", "base64url").toString("utf8"));
    return Array.isArray(h) ? h.filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.text === "string").slice(-12) : [];
  } catch { return []; }
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const form = new URLSearchParams(await request.text());
  if (!fromTwilio(request, form)) return new Response("Interdit", { status: 403 });
  const slug = url.searchParams.get("slug") ?? "";
  const site = await getPublishedSite(slug);
  const c = site?.available && site.content.phoneAi?.enabled && site.content.phoneAi.number ? site.content : null;
  if (!c) return twiml(`${say("Bonjour, nous ne pouvons pas répondre pour le moment. Merci de rappeler plus tard.")}<Hangup/>`);

  const history = unpack(url.searchParams.get("h"));
  const heard = (form.get("SpeechResult") ?? "").trim();
  const caller = (form.get("From") ?? "").replace(/[^\d+]/g, "");
  const next = (h: ChatMessage[]) => `/api/telephone?slug=${encodeURIComponent(slug)}&amp;h=${pack(h)}`;
  const gather = (h: ChatMessage[], text: string) =>
    `<Gather input="speech" language="fr-FR" speechTimeout="auto" action="${next(h)}" method="POST">${say(text)}</Gather>${say("Je ne vous entends plus. Rappelez-nous quand vous voulez, au revoir !")}<Hangup/>`;

  // Début de l'appel : message d'accueil.
  if (!heard && !history.length) {
    const hello = c.phoneAi?.greeting?.trim() || `Bonjour, ${c.brand.name}, je vous écoute.`;
    return twiml(gather([{ role: "assistant", text: hello }], hello));
  }
  if (!heard) return twiml(gather(history, "Pardon, je n'ai pas bien entendu. Vous pouvez répéter ?"));
  if (history.filter((m) => m.role === "user").length >= 12) {
    // Jury n°384 : la promesse de rappel prévient vraiment le commerçant.
    const asked = history.filter((m) => m.role === "user").slice(-2).map((m) => m.text.replace(/ \(numéro de l'appelant[^)]*\)/, "")).join(" / ");
    await askCallback(await createClient(), slug, { phone: caller, why: `Appel au standard IA trop long. Dernière demande : « ${asked.slice(0, 160)} »` });
    return twiml(`${say("Je vous laisse, l'équipe vous rappellera très vite. Bonne journée !")}<Hangup/>`);
  }

  const talk: ChatMessage[] = [...history, { role: "user", text: `${heard}${caller ? ` (numéro de l'appelant : ${caller})` : ""}`.slice(0, 1200) }];
  try {
    const { reply, reservation } = await assistantReply(c, talk, [], true);
    let answer = reply;
    if (reservation) {
      const supabase = await createClient();
      // Jury n°6 : mêmes règles que le formulaire (horaires d'ouverture, places par service).
      const t = reservation.time.padStart(5, "0");
      const problem = openingProblem(c, reservation.day, t)
        ?? capacityProblem(c, reservation.day, t, reservation.people, await dayLoad(supabase, slug, reservation.day));
      if (problem) {
        const ask = problem.replace(/ Propose[^.]*\.$/, " Quel autre moment vous irait ?");
        return twiml(gather([...talk, { role: "assistant", text: ask }], ask));
      }
      const { error } = await bookTable(supabase, {
        slug, name: reservation.name, phone: reservation.phone || caller, day: reservation.day, time: reservation.time,
        people: reservation.people, message: `${reservation.message ? `${reservation.message} · ` : ""}par téléphone (IA)`, table: reservation.table,
      });
      if (error) {
        // Jury n°385 : la réservation n'a pas pu s'enregistrer → demande « À RAPPELER » gardée + commerçant prévenu.
        console.error("Réservation par le standard IA impossible", error);
        await askCallback(supabase, slug, {
          phone: reservation.phone || caller, name: reservation.name, day: reservation.day, time: t, people: reservation.people,
          why: "réservation par téléphone (IA) pas enregistrée",
        });
        answer = "Je n'ai pas réussi à enregistrer la réservation. J'ai laissé votre numéro à l'équipe, elle va vous rappeler pour la confirmer.";
      }
      return twiml(`${say(answer)}${say("Merci pour votre appel, à très bientôt !")}<Hangup/>`);
    }
    return twiml(gather([...talk, { role: "assistant", text: answer }], answer));
  } catch (e) {
    console.error("Standard IA", e);
    await askCallback(await createClient(), slug, { phone: caller, why: "le standard IA a eu un souci pendant l'appel" }).catch(() => {});
    return twiml(`${say("Désolé, je rencontre un petit souci. Merci de rappeler dans quelques minutes.")}<Hangup/>`);
  }
}
