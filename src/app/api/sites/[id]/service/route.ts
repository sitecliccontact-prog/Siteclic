import { after, NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { LEGAL } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";

/* Services mis en place par l'équipe SiteClic (options du 04/12 soir) :
   adresse e-mail pro, pub Instagram du quartier, réponses automatiques Instagram/Facebook.
   Le commerçant envoie sa demande ; l'équipe la branche puis passe le statut à « actif » dans Supabase. */

const Data = {
  email_pro: z.object({ alias: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{1,40}$/), domain: z.string().trim().toLowerCase().max(120).default(""), forward: z.string().trim().toLowerCase().email().max(120) }),
  pub: z.object({ goal: z.string().trim().max(200), text: z.string().trim().max(220), budget: z.number().int().min(5).max(500), radius: z.number().int().min(1).max(50), weeks: z.number().int().min(1).max(12) }),
  messages: z.object({ instagram: z.string().trim().max(200).default(""), facebook: z.string().trim().max(200).default(""), auto: z.boolean().default(true) }),
} as const;
type Kind = keyof typeof Data;
const LABEL: Record<Kind, string> = { email_pro: "Adresse e-mail pro", pub: "Pub Instagram du quartier", messages: "Réponses Instagram et Facebook" };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("service_requests").select("kind, data, status, updated_at").eq("site_id", id);
  return NextResponse.json({ requests: data ?? [] });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const kind = body?.kind as Kind;
  if (!(kind in Data)) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  const stop = body?.stop === true;
  const parsed = stop ? { success: true as const, data: {} } : Data[kind].safeParse(body?.data);
  if (!parsed.success) return NextResponse.json({ error: "Vérifiez les informations de la demande." }, { status: 400 });

  const { data: site } = await supabase.from("sites").select("name").eq("id", id).maybeSingle();
  if (!site) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const { data: status, error } = await supabase.rpc("service_request", { p_site: id, p_kind: kind, p_data: parsed.data, p_stop: stop });
  if (error) {
    console.error("Service", kind, error);
    return NextResponse.json({ error: "Demande impossible pour le moment. (texte SQL 24 pas encore passé ?)" }, { status: 503 });
  }
  // L'équipe SiteClic est prévenue par e-mail pour brancher le service.
  after(() => sendEmail({
    to: LEGAL.email,
    subject: `${stop ? "Arrêt" : "Demande"} · ${LABEL[kind]} · ${site.name}`,
    kicker: site.name,
    title: `${stop ? "Arrêt demandé" : "Nouvelle demande"} : ${LABEL[kind]}`,
    lines: [`Compte : ${user.email}`, `Site : ${site.name} (${id})`, ...Object.entries(parsed.data).map(([k, v]) => `${k} : ${String(v)}`)],
  }).catch(() => false));
  return NextResponse.json({ request: { kind, data: parsed.data, status } });
}
