import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/* « Télécharger mes données » (RGPD) : un fichier avec le compte, les sites et les demandes reçues. */

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const read = async (table: string, cols = "*") => {
    const { data } = await supabase.from(table).select(cols).limit(5000);
    return data ?? [];
  };
  const [sites, reservations, orders, subscribers] = await Promise.all([
    read("sites", "id, name, trade, status, slug, content, created_at, updated_at"),
    read("reservations"),
    read("orders"),
    read("subscribers"),
  ]);
  const body = {
    exporte_le: new Date().toISOString(),
    compte: { email: user.email, cree_le: user.created_at, commerce: user.user_metadata?.shop_name ?? null },
    sites, reservations, commandes: orders, inscrits: subscribers,
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="mes-donnees-siteclic-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
