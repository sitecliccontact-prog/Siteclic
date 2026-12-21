import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { APP_URL, sendEmail } from "@/lib/email";
import { LEGAL } from "@/lib/legal";
import { allow, DAY, visitorKey } from "@/lib/rate";
import { checkPhone } from "@/lib/site/phone";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

/* Jury-500 n°105 : bouton « Je veux ce site » sur le lien d'aperçu envoyé à un prospect.
   Le commerçant laisse son prénom et son numéro : SiteClic reçoit un e-mail tout de suite pour le rappeler. Gratuit, sans IA. */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return NextResponse.json({ error: "Lien incomplet." }, { status: 404 });
  const b = await request.json().catch(() => null) as { name?: string; phone?: string } | null;
  const name = String(b?.name ?? "").trim().slice(0, 60);
  const phone = checkPhone(String(b?.phone ?? ""));
  if (!phone.ok) return NextResponse.json({ error: "Vérifiez votre numéro de téléphone." }, { status: 400 });
  if (!(await allow(`interet:${visitorKey(request)}`, 5, DAY))) return NextResponse.json({ error: "C'est bien reçu, on vous rappelle très vite." }, { status: 429 });
  const db = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data } = await db.rpc("get_shared_preview", { p_token: token });
  const row = Array.isArray(data) ? data[0] as { name?: string } | undefined : undefined;
  if (!row) return NextResponse.json({ error: "Ce lien n'existe plus." }, { status: 404 });
  const ok = await sendEmail({
    to: LEGAL.email,
    subject: `🔥 « Je veux ce site » · ${row.name ?? "un commerce"}`,
    kicker: "Prospect",
    title: "Un commerçant veut son site",
    lines: [`Site : ${row.name ?? "?"}`, `Prénom : ${name || "?"}`, `Téléphone : ${phone.phone}`, "À rappeler vite !"],
    cta: { label: "Voir l'aperçu", url: `${APP_URL}/voir/${token}` },
  });
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "L'envoi n'a pas marché. Écrivez-nous à " + LEGAL.email }, { status: 503 });
}
