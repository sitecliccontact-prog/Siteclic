import { NextResponse } from "next/server";
import { z } from "zod";
import { parseStoredContent } from "@/lib/site/schema";
import { isTeam } from "@/lib/team";
import { createClient } from "@/lib/supabase/server";

/* Standard téléphonique IA : seule l'équipe SiteClic attribue le numéro Twilio d'un site (après paiement de l'option). */

const Body = z.object({ number: z.string().trim().max(30).regex(/^(\+?\d{8,15})?$/) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isTeam(user)) return NextResponse.json({ error: "Réservé à l'équipe SiteClic." }, { status: 403 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Numéro invalide (ex. +33412345678)." }, { status: 400 });
  const { data: row } = await supabase.from("sites").select("content, published_content").eq("id", id).maybeSingle();
  const c = parseStoredContent(row?.content);
  if (!row || !c) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const phoneAi = { enabled: c.phoneAi?.enabled ?? false, greeting: c.phoneAi?.greeting ?? "", number: parsed.data.number };
  const published = parseStoredContent(row.published_content);
  const update: Record<string, unknown> = { content: { ...c, phoneAi } };
  if (published) update.published_content = { ...published, phoneAi };
  const { error } = await supabase.from("sites").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: "Enregistrement impossible." }, { status: 500 });
  return NextResponse.json({ content: { ...c, phoneAi } });
}
