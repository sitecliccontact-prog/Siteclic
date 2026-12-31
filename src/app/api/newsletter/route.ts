import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { emailEnabled, sendEmail } from "@/lib/email";
import { newsletterConfirmUrl } from "@/lib/newsletter-confirm";
import { serverKey } from "@/lib/push";
import { allowAll, DAY, HOUR, visitorKey } from "@/lib/rate";
import { getPublishedSite } from "@/lib/site/published";
import { createClient } from "@/lib/supabase/server";

/* Newsletter / SMS : le client laisse son e-mail ou son téléphone (avec son accord).
   Un e-mail n'est enregistré qu'après avoir touché « Je confirme » dans le message reçu ; un téléphone l'est tout de suite. */

const Body = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  contact: z.string().trim().min(6).max(120),
  consent: z.literal(true),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Indiquez un e-mail ou un téléphone, et cochez la case." }, { status: 400 });
  const { slug, contact } = parsed.data;
  const email = contact.toLowerCase();
  if (contact.includes("@") && emailEnabled() && serverKey()) {
    if (!/^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$/.test(email)) return NextResponse.json({ error: "Cet e-mail ou ce numéro ne semble pas valide." }, { status: 400 });
    const site = await getPublishedSite(slug);
    if (!site?.available || !site.content.newsletter?.enabled) return NextResponse.json({ error: "Inscription indisponible pour le moment." }, { status: 503 });
    const to = createHash("sha256").update(email).digest("hex").slice(0, 32);
    const ok = await allowAll([
      [`news:v:${visitorKey(request)}`, 6, HOUR],
      [`news:e:${to}`, 4, DAY],
      [`news:s:${slug}`, 100, DAY],
    ]);
    if (!ok) return NextResponse.json({ error: "Réessayez un peu plus tard." }, { status: 429 });
    const brand = site.content.brand.name;
    const sent = await sendEmail({
      to: email,
      fromName: brand,
      replyTo: site.content.contact?.email || undefined,
      subject: `Confirmez votre inscription aux nouvelles de ${brand}`,
      title: "Confirmez votre inscription",
      lines: [`Vous avez demandé à recevoir les nouvelles de ${brand} par e-mail.`, "Touchez le bouton pour confirmer. Le lien est valable 7 jours."],
      cta: { label: "Confirmer mon inscription", url: newsletterConfirmUrl(email, slug) },
      footer: "Vous n'avez rien demandé ? Ignorez ce message : aucune inscription ne sera faite.",
    });
    if (!sent) return NextResponse.json({ error: "L'e-mail de confirmation n'est pas parti. Réessayez dans quelques minutes." }, { status: 503 });
    return NextResponse.json({ ok: true, kind: "email", confirm: true });
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("subscribe", { p_slug: slug, p_contact: contact });
  if (!error) return NextResponse.json({ ok: true, kind: data });
  if (error.message?.includes("contact_invalide")) return NextResponse.json({ error: "Cet e-mail ou ce numéro ne semble pas valide." }, { status: 400 });
  if (error.message?.includes("newsletter_trop")) return NextResponse.json({ error: "Réessayez un peu plus tard." }, { status: 429 });
  console.error("Newsletter", error);
  return NextResponse.json({ error: "Inscription indisponible pour le moment." }, { status: 503 });
}
