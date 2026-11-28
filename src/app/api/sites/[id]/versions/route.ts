import { NextResponse } from "next/server";
import { z } from "zod";
import { StoredContentSchema } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";

/* Historique des versions d'un site : la liste (GET) et « revenir à cette version » (POST). */

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { data, error } = await supabase
    .from("site_versions")
    .select("id, created_at")
    .eq("site_id", id)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) return NextResponse.json({ versions: [], unavailable: true });
  return NextResponse.json({ versions: data ?? [] });
}

const Body = z.object({ version: z.coerce.number().int().positive() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Version introuvable." }, { status: 400 });

  // La base ne renvoie que les versions des sites de ce compte.
  const { data: v } = await supabase.from("site_versions").select("content").eq("id", parsed.data.version).eq("site_id", id).maybeSingle();
  const content = StoredContentSchema.safeParse(v?.content);
  if (!content.success) return NextResponse.json({ error: "Cette version ne peut pas être reprise." }, { status: 404 });

  const { data, error } = await supabase
    .from("sites")
    .update({ content: content.data, name: content.data.brand.name || "Mon site", updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Retour impossible pour le moment." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
