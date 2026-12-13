import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/* « Relier ma fiche Google » : le commerçant tape le nom de son commerce (ou colle son lien Google Maps),
   SiteClic retrouve la fiche et récupère la note, le nombre d'avis et les avis mis en avant par Google.
   Le commerçant coche ceux qu'il veut afficher. Aucun compte Google à relier côté commerçant.
   Clé GOOGLE_MAPS_API_KEY (Places API « New ») dans Vercel. Google ne donne que les 5 avis qu'il met en avant. */

export const maxDuration = 30;

const KEY = () => process.env.GOOGLE_MAPS_API_KEY ?? "";
const API = "https://places.googleapis.com/v1";

const Body = z.union([
  z.object({ query: z.string().trim().min(2).max(300) }),
  z.object({ placeId: z.string().trim().min(5).max(300).regex(/^[\w-]+$/) }),
]);

type GooglePlace = { id: string; name: string; address: string };
type GoogleReview = { name: string; text: string; stars: number; when: string };

const MAPS_HOSTS = /^(maps\.app\.goo\.gl|goo\.gl|g\.page|g\.co|(www\.|maps\.)?google\.[a-z.]{2,6})$/i;

/** Lien Google Maps → nom du commerce (+ position pour viser juste). */
async function fromMapsLink(raw: string): Promise<{ text: string; lat?: number; lng?: number } | null> {
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== "https:" || !MAPS_HOSTS.test(url.hostname)) return null;
  let final = url;
  if (!/\/place\//.test(url.pathname)) {
    try {
      const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(8000) });
      final = new URL(r.url);
    } catch { return null; }
  }
  const name = final.pathname.match(/\/place\/([^/@]+)/)?.[1];
  const q = name ? decodeURIComponent(name.replace(/\+/g, " ")) : final.searchParams.get("q");
  if (!q) return null;
  const at = final.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  return { text: q, ...(at ? { lat: Number(at[1]), lng: Number(at[2]) } : {}) };
}

/** La recherche Google est-elle active (clé mise dans Vercel) ? Sinon l'éditeur propose seulement la capture d'écran. */
export async function GET() {
  return NextResponse.json({ on: Boolean(KEY()) });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { data: row } = await supabase.from("sites").select("id").eq("id", id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  if (!KEY()) return NextResponse.json({ error: "La connexion à Google arrive très bientôt. En attendant, vous pouvez recopier vos avis plus bas.", off: true }, { status: 503 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Écrivez le nom de votre commerce et sa ville." }, { status: 400 });

  try {
    if ("query" in parsed.data) {
      let text = parsed.data.query;
      let bias: object | undefined;
      if (/^https?:\/\//i.test(text)) {
        const link = await fromMapsLink(text);
        if (!link) return NextResponse.json({ error: "Ce lien n'a pas marché. Écrivez plutôt le nom de votre commerce et sa ville." }, { status: 400 });
        text = link.text;
        if (link.lat !== undefined) bias = { circle: { center: { latitude: link.lat, longitude: link.lng }, radius: 2000 } };
      }
      const r = await fetch(`${API}/places:searchText`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY(), "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress" },
        body: JSON.stringify({ textQuery: text, languageCode: "fr", regionCode: "FR", pageSize: 5, ...(bias ? { locationBias: bias } : {}) }),
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) throw new Error(`Google ${r.status} ${await r.text()}`);
      const j = (await r.json()) as { places?: { id: string; displayName?: { text?: string }; formattedAddress?: string }[] };
      const places: GooglePlace[] = (j.places ?? []).map((p) => ({ id: p.id, name: p.displayName?.text ?? "", address: p.formattedAddress ?? "" }));
      if (!places.length) return NextResponse.json({ error: "Google ne trouve pas ce commerce. Essayez avec le nom exact et la ville." }, { status: 404 });
      return NextResponse.json({ places });
    }

    const placeId = parsed.data.placeId;
    const r = await fetch(`${API}/places/${encodeURIComponent(placeId)}?languageCode=fr&regionCode=FR`, {
      headers: { "X-Goog-Api-Key": KEY(), "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,reviews" },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`Google ${r.status} ${await r.text()}`);
    const p = (await r.json()) as {
      id: string; displayName?: { text?: string }; rating?: number; userRatingCount?: number;
      reviews?: { rating?: number; text?: { text?: string }; originalText?: { text?: string }; authorAttribution?: { displayName?: string }; relativePublishTimeDescription?: string }[];
    };
    const reviews: GoogleReview[] = (p.reviews ?? [])
      .map((v) => ({
        name: (v.authorAttribution?.displayName ?? "").trim().slice(0, 60),
        text: (v.originalText?.text ?? v.text?.text ?? "").replace(/\s+/g, " ").trim().slice(0, 400),
        stars: Math.min(5, Math.max(1, Math.round(v.rating ?? 5))),
        when: v.relativePublishTimeDescription ?? "",
      }))
      .filter((v) => v.name && v.text);
    return NextResponse.json({
      google: { placeId: p.id, name: (p.displayName?.text ?? "").slice(0, 120), rating: Math.round((p.rating ?? 0) * 10) / 10, count: p.userRatingCount ?? 0, at: new Date().toISOString() },
      googleUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(p.id)}`,
      reviews,
    });
  } catch (err) {
    console.error("Avis Google", err);
    return NextResponse.json({ error: "Google n'a pas répondu. Réessayez dans un instant." }, { status: 502 });
  }
}
