import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { explainError } from "@/lib/site/generate";
import { consumeAi } from "@/lib/site/limits";
import { parseStoredContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { textStamp } from "@/lib/site/stamp";
import { translateTo } from "@/lib/site/translate";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 300;

/** « Mon site en anglais » (et espagnol, allemand, italien) : traduit une fois la version en ligne et la garde
    (compte comme 1 modification IA, ≈ 3 à 5 centimes). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asked = new URL(request.url).searchParams.get("lang") ?? "en";
  const lang = (["en", "es", "de", "it"] as const).find((l) => l === asked);
  if (!lang) return NextResponse.json({ error: "Langue inconnue." }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });

  const { data: row } = await supabase.from("sites").select("content, published_content, status, slug").eq("id", id).maybeSingle();
  const content = parseStoredContent(row?.content);
  if (!row || !content) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const published = parseStoredContent(row.published_content);

  const limit = await consumeAi(supabase, user, "modification");
  if (limit) return NextResponse.json({ error: limit.message, needsSubscription: limit.subscribe }, { status: 429 });

  // Site en ligne : on traduit ce que les visiteurs voient. Sinon, la version de l'éditeur.
  const source = row.status === "en_ligne" ? published ?? content : content;
  try {
    const translations = { ...content.translations, [lang]: await translateTo(source, lang), [`${lang}At`]: new Date().toISOString(), [`${lang}Src`]: textStamp(source) };
    const next = { ...content, translations };
    const update: Record<string, unknown> = { content: next };
    if (published) update.published_content = { ...published, translations };
    const { error } = await supabase.from("sites").update(update).eq("id", id);
    if (error) throw error;
    if (row.status === "en_ligne" && row.slug) {
      revalidatePath(publicPath(row.slug));
      revalidatePath(`${publicPath(row.slug)}/${lang}`);
    }
    return NextResponse.json({ content: next });
  } catch (err) {
    console.error("Traduction échouée", err);
    return NextResponse.json({ error: explainError(err, "La traduction a échoué. Réessayez dans un instant.") }, { status: 500 });
  }
}
