import { uniqueReviews } from "@/lib/site/reviews-guard";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { createClient } from "@/lib/supabase/server";

/* Avis laissés par les visiteurs : le commerçant les voit, les publie sur son site ou les refuse. */

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { data, error } = await supabase.from("visitor_reviews").select("id, name, text, stars, created_at")
    .eq("site_id", id).order("created_at", { ascending: false }).limit(50);
  if (error) return NextResponse.json({ ready: false, items: [] });
  return NextResponse.json({ ready: true, items: data });
}

const Body = z.object({ reviewId: z.string().uuid(), action: z.enum(["publier", "refuser"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });

  // RLS : seul le propriétaire du site voit l'avis.
  const { data: review } = await supabase.from("visitor_reviews").select("id, name, text, stars")
    .eq("id", parsed.data.reviewId).eq("site_id", id).maybeSingle();
  if (!review) return NextResponse.json({ error: "Avis introuvable." }, { status: 404 });

  let next: SiteContent | null = null;
  if (parsed.data.action === "publier") {
    const { data: row } = await supabase.from("sites").select("content, published_content, status, slug").eq("id", id).maybeSingle();
    const content = parseStoredContent(row?.content);
    if (!row || !content) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
    const item = { name: review.name.slice(0, 60), text: review.text.slice(0, 400), stars: Math.min(5, Math.max(1, review.stars)) };
    // Le plus récent en premier ; 12 avis au plus sur le site.
    const reviews = { title: content.reviews?.title, googleUrl: content.reviews?.googleUrl ?? "", items: uniqueReviews([item, ...(content.reviews?.items ?? [])]).slice(0, 12) };
    next = { ...content, reviews };
    const update: Record<string, unknown> = { content: next };
    const published = parseStoredContent(row.published_content);
    if (published) update.published_content = { ...published, reviews };
    const { error } = await supabase.from("sites").update(update).eq("id", id);
    if (error) return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
    if (row.status === "en_ligne" && row.slug) revalidatePath(publicPath(row.slug));
  }
  await supabase.from("visitor_reviews").delete().eq("id", review.id);
  return NextResponse.json({ ok: true, content: next });
}
