import { NextResponse } from "next/server";
import { after } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CONTACT_EMAIL } from "@/components/ContactTeam";
import { APP_URL, emailEnabled, sendEmail } from "@/lib/email";

/* « Signaler un problème » : le commerçant écrit son souci en une phrase,
   SiteClic joint tout seul la page, l'appareil et la dernière erreur vue.
   → enregistré dans la base (texte SQL 29), e-mail au propriétaire avec tous les détails,
     et accusé de réception au commerçant avec un numéro et le délai de réponse (48 h ouvrées). */

export const dynamic = "force-dynamic";

const Body = z.object({
  message: z.string().trim().min(3).max(3000),
  site: z.string().max(120).default(""),
  page: z.string().max(300).default(""),
  device: z.string().max(300).default(""),
  lastError: z.string().max(1000).default(""),
});

const ticket = (id: number) => `SC-${String(id).padStart(4, "0")}`;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous d'abord à SiteClic." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Écrivez au moins quelques mots sur le problème." }, { status: 400 });
  const b = parsed.data;

  const { data, error } = await supabase.rpc("problem_report", {
    p_message: b.message, p_site: b.site, p_page: b.page, p_device: b.device, p_last_error: b.lastError,
  });
  let id = typeof data === "number" ? data : Number(data) || 0;
  if (error) {
    if (/trop_de_signalements/.test(error.message)) {
      return NextResponse.json({ error: "Vous avez déjà envoyé 10 signalements aujourd'hui. Nous les traitons : réponse sous 48 h ouvrées." }, { status: 429 });
    }
    // Texte SQL 29 pas encore lancé : on envoie quand même l'e-mail, sans numéro.
    console.error("Signalement non enregistré", error);
    id = 0;
  }
  const num = id ? ticket(id) : "";

  if (!emailEnabled()) {
    if (!id) return NextResponse.json({ error: `L'envoi n'a pas marché. Écrivez-nous à ${CONTACT_EMAIL}.` }, { status: 503 });
    return NextResponse.json({ ok: true, ticket: num });
  }
  const sentToOwner = await sendEmail({
    to: CONTACT_EMAIL,
    replyTo: user.email,
    subject: `🛠 Signalement ${num || ""} · ${b.site || user.email}`.replace(/\s+/g, " "),
    kicker: "Signaler un problème",
    title: `${num ? `${num} · ` : ""}${b.site || "Un commerçant"} a un souci`,
    lines: [
      `Son message : « ${b.message} »`,
      `Compte : ${user.email ?? "?"}`,
      b.site ? `Site : ${b.site}` : "",
      b.page ? `Page : ${b.page}` : "",
      b.device ? `Appareil : ${b.device}` : "",
      `Dernière erreur vue : ${b.lastError || "aucune"}`,
      "Pour répondre : clique simplement sur « Répondre ». Pour trouver la cause : copie cet e-mail dans Claude.",
      "Promesse faite au client : réponse sous 48 h ouvrées.",
    ].filter(Boolean),
    cta: { label: "Voir tous les signalements", url: `${APP_URL}/tableau-de-bord/statistiques#signalements` },
    footer: "E-mail envoyé automatiquement par SiteClic.",
  });
  if (!sentToOwner && !id) return NextResponse.json({ error: `L'envoi n'a pas marché. Écrivez-nous à ${CONTACT_EMAIL}.` }, { status: 503 });

  if (user.email) {
    after(() => sendEmail({
      to: user.email!,
      replyTo: CONTACT_EMAIL,
      subject: `Nous avons bien reçu votre message${num ? ` (${num})` : ""}`,
      title: "C'est bien reçu.",
      lines: [
        `Votre message${num ? ` n° ${num}` : ""} : « ${b.message.slice(0, 300)}${b.message.length > 300 ? "…" : ""} »`,
        "Nous avons aussi reçu automatiquement les informations utiles (page, appareil, dernière erreur) : inutile de les réécrire.",
        "Nous vous répondons sous 48 heures ouvrées au plus tard, souvent bien avant.",
        "Vous pouvez répondre à cet e-mail pour ajouter un détail ou une capture d'écran.",
      ],
      footer: "Votre site reste enregistré : rien n'est perdu.",
    }));
  }
  return NextResponse.json({ ok: true, ticket: num });
}
