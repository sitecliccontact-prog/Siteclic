import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { publicPath } from "@/lib/site/slug";
import { createClient } from "@/lib/supabase/server";

/* Accès employé : un employé change le menu du jour, l'annonce ou l'happy hour d'un site (et rien d'autre).
   Les droits sont revérifiés dans la base (staff_update). */

const HM = z.string().regex(/^[0-2]\d:[0-5]\d$/);
const Body = z.discriminatedUnion("key", [
  z.object({ site: z.string().uuid(), key: z.literal("special"), value: z.object({ title: z.string().trim().max(80), text: z.string().trim().max(1200) }).nullable() }),
  z.object({ site: z.string().uuid(), key: z.literal("notice"), value: z.object({ text: z.string().trim().min(1).max(200), until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }).nullable() }),
  z.object({ site: z.string().uuid(), key: z.literal("happy"), value: z.object({ enabled: z.boolean(), text: z.string().trim().max(120), days: z.array(z.number().int().min(0).max(6)).max(7), from: HM, to: HM }) }),
]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Texte trop long ou invalide." }, { status: 400 });
  const b = parsed.data;
  const value = b.key === "special"
    ? (b.value?.text ? { title: b.value.title || "Menu du jour", text: b.value.text, date: new Date().toISOString() } : null)
    // Jury-500 n°209 : un employé qui écrit « Fermé… » bloque aussi les réservations jusqu'à la date choisie.
    : b.key === "notice" && b.value && /^ferm[ée]/i.test(b.value.text)
      ? { ...b.value, closed: true, from: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date()) }
      : b.value;
  const { error } = await supabase.rpc("staff_update", { p_site: b.site, p_key: b.key, p_value: value });
  if (error) return NextResponse.json({ error: error.message?.includes("interdit") ? "Vous n'avez pas accès à ce site." : "Enregistrement impossible. Réessayez." }, { status: 403 });
  const { data } = await supabase.rpc("staff_sites");
  const slug = ((data ?? []) as { id: string; slug: string | null }[]).find((s) => s.id === b.site)?.slug;
  if (slug) revalidatePath(publicPath(slug));
  return NextResponse.json({ ok: true });
}
