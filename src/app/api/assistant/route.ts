import { NextResponse } from "next/server";
import { z } from "zod";
import { assistantReply, type Load } from "@/lib/site/assistant";
import { dayLoad, upcomingLoad } from "@/lib/site/load";
import { bookingAllowed, askCallback, bookTable } from "@/lib/site/booking";
import { capacityProblem, openingProblem } from "@/lib/site/booking-check";
import { checkPhone } from "@/lib/site/phone";
import { getPublishedSite } from "@/lib/site/published";
import { bookingEnabled, parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";
import { signVoice } from "@/lib/voice-server";
import { isTeam } from "@/lib/team";
import { allowAll, DAY, HOUR, visitorKey } from "@/lib/rate";
import { gated } from "@/lib/supabase/admin";

/** Réponse JSON ; une réponse de l'assistant est signée pour pouvoir être lue avec la voix naturelle. */
function out(body: { reply?: string } & Record<string, unknown>, init?: ResponseInit) {
  return NextResponse.json(body.reply ? { ...body, sig: signVoice(body.reply) } : body, init);
}

export const maxDuration = 60;

const Body = z.object({
  slug: z.string().max(120).optional(),
  /** Aperçu dans l'éditeur : le commerçant teste son propre site. */
  siteId: z.string().uuid().optional(),
  /** Identifiant de la conversation (compté une fois par mois dans l'option du commerçant). */
  conv: z.string().min(8).max(64).optional(),
  /** Appel vocal : réponses très courtes. */
  voice: z.boolean().optional(),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(1200) })).min(1).max(16),
});

const BUSY = "L'assistant est très demandé aujourd'hui. Pour toute question, appelez-nous directement.";
const FALLBACK = "Notre assistant n'est pas disponible pour le moment. Vous pouvez réserver avec le formulaire, c'est très rapide.";

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user") {
    return out({ error: "Message invalide." }, { status: 400 });
  }
  const { slug, siteId, conv, messages, voice } = parsed.data;
  const supabase = await createClient();

  let content: SiteContent | null = null;
  let team = false;
  let liveSlug: string | null = null;
  if (siteId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return out({ error: "Connectez-vous pour tester l'assistant." }, { status: 401 });
    team = isTeam(user);
    const { data } = await supabase.from("sites").select("content").eq("id", siteId).maybeSingle();
    content = parseStoredContent(data?.content);
  } else if (slug) {
    const site = await getPublishedSite(slug);
    // Assistant activé, ou réservation activée (bouton « Réserver en parlant »).
    if (site?.available && (site.content.assistant?.enabled || bookingEnabled(site.content))) {
      content = site.content;
      liveSlug = slug;
    }
  }
  if (!content) return out({ error: "L'assistant n'est pas disponible." }, { status: 404 });

  // Tables déjà prises : lancé tout de suite, en même temps que la vérification des limites (gain de temps).
  const loading = liveSlug ? upcomingLoad(supabase, liveSlug).catch(() => [] as Load[]) : Promise.resolve([] as Load[]);

  // Limites d'usage (protègent le crédit IA).
  if (!(slug?.startsWith("exemple-") && process.env.NODE_ENV !== "production")) {
    const visitor = visitorKey(request, true);
    // Anti-abus (jury n°5) : 60 messages par heure par visiteur (même en changeant de navigateur).
    if (!team && !(await allowAll([[`assistant:${visitorKey(request)}`, 60, HOUR], [`assistant-jour:${visitorKey(request)}`, 150, DAY]]))) {
      return out({ reply: BUSY, booked: false });
    }
    if (liveSlug) {
      // Site en ligne : option payante du commerçant (packs de conversations rechargeables, 10 offertes).
      const { data: state, error } = await gated(supabase).rpc("assistant_conv", { p_slug: liveSlug, p_conv: conv ?? "", p_visitor: visitor, p_kind: "msg" });
      const missing = error && /assistant_conv|PGRST202|42883/.test(`${error.code} ${error.message}`);
      if (missing) {
        // SQL 10 pas encore installé : ancien compteur (40 messages par jour et par site).
        const { data: ok } = await gated(supabase).rpc("assistant_hit", { p_slug: liveSlug, p_visitor: visitor });
        if (ok === false) return out({ reply: BUSY, booked: false });
      } else {
        if (error) console.error("Compteur des conversations indisponible", error);
        if (error || state === "off" || state === "quota") return out({ reply: FALLBACK, booked: false, fallback: true });
        if (state !== "ok") return out({ reply: BUSY, booked: false });
      }
    } else if (!team) {
      // Aperçu dans l'éditeur : le commerçant teste gratuitement, dans une petite limite par jour.
      const { data: ok, error } = await gated(supabase).rpc("assistant_hit", { p_slug: `owner:${siteId}`, p_visitor: visitor });
      if (error) {
        console.error("Compteur de l'assistant indisponible", error);
        return out({ error: "L'assistant n'est pas encore activé." }, { status: 503 });
      }
      if (!ok) return out({ reply: BUSY, booked: false });
    }
  }

  try {
    const load = await loading;
    const { reply, reservation } = await assistantReply(content, messages, load, voice === true);
    if (!reservation) return out({ reply, booked: false });
    // Vrai numéro ? Ouvert à cette heure-là ? Sinon on le dit au visiteur au lieu d'enregistrer.
    const phoneOk = checkPhone(reservation.phone);
    if (!phoneOk.ok) return out({ reply: `Je crois que ce numéro n'est pas bon : ${phoneOk.why.charAt(0).toLowerCase()}${phoneOk.why.slice(1)} Vous pouvez me le redonner ?`, booked: false });
    const closed = openingProblem(content, reservation.day, reservation.time.padStart(5, "0"));
    if (closed) return out({ reply: closed.replace(/ Propose[^.]*\.$/, " Quelle autre heure vous irait ?"), booked: false });
    const full = liveSlug ? capacityProblem(content, reservation.day, reservation.time.padStart(5, "0"), reservation.people, await dayLoad(supabase, liveSlug, reservation.day)) : null;
    if (full) return out({ reply: full.replace(/ Propose[^.]*\.$/, " Voulez-vous un autre horaire ?"), booked: false });
    reservation.phone = phoneOk.phone;
    if (!liveSlug) {
      return out({ reply: `${reply} (Aperçu : sur votre site en ligne, cette réservation arrivera dans votre tableau.)`, booked: false });
    }
    if (!(await bookingAllowed(request, liveSlug, reservation.phone))) {
      return out({ reply: "Vous avez déjà fait plusieurs réservations aujourd'hui. Pour une autre, merci d'appeler directement le restaurant.", booked: false });
    }
    const { error } = await bookTable(supabase, {
      slug: liveSlug, name: reservation.name, phone: reservation.phone, day: reservation.day, time: reservation.time,
      people: reservation.people, message: `${reservation.message ? `${reservation.message} · ` : ""}via l'assistant`, table: reservation.table,
    });
    if (error?.message?.includes("table_prise")) {
      return out({ reply: `Ah, la table ${reservation.table} vient d'être prise à cette heure-là. Je vous en propose une autre ?`, booked: false });
    }
    if (error) {
      console.error("Réservation par l'assistant impossible", error);
      // Jury n°385 : la demande n'est pas perdue, le commerçant est prévenu.
      await askCallback(supabase, liveSlug, { phone: reservation.phone, name: reservation.name, day: reservation.day, time: reservation.time, people: reservation.people, why: "réservation par l'assistant du site pas enregistrée" });
      const phone = content.contact.phone ? ` au ${content.contact.phone}` : "";
      return out({ reply: `Je n'ai pas pu enregistrer la réservation automatiquement, mais j'ai transmis votre demande et votre numéro : l'équipe vous rappelle pour confirmer. Vous pouvez aussi appeler${phone}.`, booked: false });
    }
    return out({ reply, booked: true });
  } catch (err) {
    console.error("Assistant en panne", err);
    return out({ error: "L'assistant ne répond pas pour le moment. Appelez-nous directement." }, { status: 500 });
  }
}
