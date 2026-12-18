import { NextResponse } from "next/server";
import { APP_URL, emailEnabled, sendEmail } from "@/lib/email";
import { allowAll, HOUR, visitorKey } from "@/lib/rate";
import { adminClient } from "@/lib/supabase/admin";

/* Jury-500 n°28 : « Mot de passe oublié » qui marche sur N'IMPORTE QUEL appareil.
   Le lien Supabase classique ne marche que dans le navigateur qui l'a demandé (sécurité « PKCE ») :
   ouvert dans l'appli Gmail ou sur l'ordinateur, il disait « ne fonctionne plus ».
   Ici, le serveur fabrique un lien à usage unique (token_hash) vérifié par /auth/confirm, et l'envoie lui-même.
   Sans la clé serveur Supabase (SUPABASE_SECRET_KEY) ou sans e-mails, on répond « fallback » et la page garde l'ancien envoi. */

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { email?: string } | null;
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Cette adresse e-mail ne semble pas valide." }, { status: 400 });
  const admin = adminClient();
  if (!admin || !emailEnabled()) return NextResponse.json({ fallback: true });
  if (!(await allowAll([[`mdp:${visitorKey(request)}`, 5, HOUR], [`mdp-mail:${email}`, 3, HOUR]]))) {
    return NextResponse.json({ error: "Un e-mail vient déjà d'être envoyé. Patientez un peu avant de réessayer." }, { status: 429 });
  }
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  // Adresse inconnue : on répond pareil, pour ne pas dire qui a un compte.
  if (error || !data?.properties?.hashed_token) return NextResponse.json({ ok: true });
  const link = `${APP_URL}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery&next=/nouveau-mot-de-passe`;
  const sent = await sendEmail({
    to: email,
    subject: "Choisir un nouveau mot de passe · SiteClic",
    title: "Nouveau mot de passe",
    lines: [
      "Vous avez demandé à changer le mot de passe de votre compte SiteClic.",
      "Touchez le bouton ci-dessous : il marche sur ce téléphone, sur un autre ou sur un ordinateur. Il sert une seule fois et dure 1 heure.",
      "Vous n'avez rien demandé ? Ignorez simplement cet e-mail.",
    ],
    cta: { label: "Choisir mon nouveau mot de passe", url: link },
  });
  return sent ? NextResponse.json({ ok: true }) : NextResponse.json({ fallback: true });
}
