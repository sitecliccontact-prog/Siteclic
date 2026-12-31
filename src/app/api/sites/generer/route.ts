import { NextResponse } from "next/server";
import { BriefSchema, isOwnVideo } from "@/lib/site/schema";
import { generateSiteContent, explainError } from "@/lib/site/generate";
import { createClient } from "@/lib/supabase/server";
import { consumeAi } from "@/lib/site/limits";
import { moodTheme } from "@/lib/site/moods";
import { introForBrief } from "@/lib/site/cinema-intros";

export const maxDuration = 300; // la création peut prendre jusqu'à une minute ou deux

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });

  const parsed = BriefSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Certaines réponses sont manquantes." }, { status: 400 });
  }
  const brief = parsed.data;

  const limit = await consumeAi(supabase, user, "creation");
  if (limit) return NextResponse.json({ error: limit.message, needsSubscription: limit.subscribe, pass: limit.pass }, { status: limit.subscribe ? 402 : 429 });

  try {
    const generated = await generateSiteContent(brief);
    const links = { instagram: brief.instagram, facebook: brief.facebook };
    const videoUrl = brief.video === "perso" && isOwnVideo(brief.videoUrl) ? brief.videoUrl : "";
    // Seulement les photos envoyées par ce compte.
    const own = new RegExp(`^https://[a-z0-9]+\\.supabase\\.co/storage/v1/object/public/photos/${user.id}/[\\w./-]+$`);
    const theme = moodTheme(brief.mood) ?? generated.theme; // l'ambiance choisie décide du style
    const content = {
      ...generated,
      photos: brief.photos.filter((u) => own.test(u)),
      theme,
      booking: { enabled: false }, // toutes les options démarrent éteintes : c'est le commerçant qui les allume
      // Sauf le Mode cinéma : dès la création, vidéo du métier ou photos du commerçant en plein écran (31/12).
      cinema: {
        enabled: true, look: theme === "atelier" ? "energie" as const : "elegance" as const, transition: "auto" as const, speed: "normale" as const,
        giant: "auto" as const, giantText: "", intro: introForBrief(brief),
      },
      ...(brief.instagram || brief.facebook ? { links } : {}),
      ...(brief.video !== "non" ? { video: { enabled: true, url: videoUrl, clips: brief.video === "auto" ? brief.videoClips.filter(isOwnVideo) : [] } } : {}),
    };
    const { data, error } = await supabase
      .from("sites")
      .insert({ name: brief.name, trade: brief.trade, brief, content })
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({ id: data.id });
  } catch (err) {
    console.error("Création de site échouée", err);
    const message = explainError(err, "La création a échoué. Réessayez dans un instant.");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
