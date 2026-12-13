import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { RELIEFS } from "@/lib/site/colors";
import { FESTIVE_MODES } from "@/lib/site/festive";
import { THEMES } from "@/lib/site/schema";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

/* « Personnaliser » de l'aperçu partagé : enregistre le style, les couleurs, le relief et le décor choisis
   par le commerçant qui a reçu le lien. Sans compte, sans IA (0 € pour SiteClic). Site jamais mis en ligne seulement. */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/).optional();
const Body = z.object({
  theme: z.enum(THEMES),
  look: z.object({ bg: hex, ink: hex, accent: hex, accent2: hex, relief: z.enum(RELIEFS).exclude(["perso"]).optional() }).strict().nullable(),
  festive: z.enum(FESTIVE_MODES),
});

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return NextResponse.json({ error: "Lien invalide." }, { status: 404 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choix invalides." }, { status: 400 });
  const { theme, look, festive } = parsed.data;
  const clean = look && Object.values(look).some(Boolean) ? JSON.parse(JSON.stringify(look)) : null;
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("save_shared_look", { p_token: token, p_theme: theme, p_look: clean, p_festive: festive });
  if (error) return NextResponse.json({ error: "Enregistrement impossible pour le moment." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Ce site ne peut plus être modifié depuis ce lien." }, { status: 403 });
  return NextResponse.json({ ok: true });
}
