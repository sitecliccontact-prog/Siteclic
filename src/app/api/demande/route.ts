import { after, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { notifyOwner, whenLabel } from "@/lib/push";
import { getPublishedSite } from "@/lib/site/published";
import { realPhone } from "@/lib/site/phone-check";
import { allow, HOUR, visitorKey } from "@/lib/rate";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

/* Demandes envoyées depuis le site d'un commerçant (options du 04/12) :
   gâteau personnalisé, groupe / privatisation, séjour (gîte), devis (artisan, avec photos), abonnement,
   commande d'entreprise (option du 04/12 soir).
   Tout arrive dans « Réservations ». Les photos de devis vont dans un dossier privé. */

const KINDS = { gateau: "cakes", groupe: "groups", sejour: "stay", devis: "quote", abonnement: "plans", entreprise: "business" } as const;
type Kind = keyof typeof KINDS;
const LABEL: Record<Kind, string> = { gateau: "Commande de gâteau", groupe: "Demande de groupe", sejour: "Demande de séjour", devis: "Demande de devis", abonnement: "Nouvel abonnement", entreprise: "Commande d'entreprise" };
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

export async function POST(request: Request) {
  const f = await request.formData().catch(() => null);
  if (!f) return NextResponse.json({ error: "Formulaire illisible." }, { status: 400 });
  const slug = str(f, "slug", 60);
  const kind = str(f, "kind", 20) as Kind;
  if (!/^[a-z0-9-]{1,60}$/.test(slug) || !(kind in KINDS)) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  const site = await getPublishedSite(slug);
  const option = site?.content[KINDS[kind]] as { enabled?: boolean } | undefined;
  if (!site?.available || !option?.enabled) return NextResponse.json({ error: "Cette demande n'est plus proposée en ligne. Merci d'appeler." }, { status: 404 });

  const name = str(f, "name", 80), phone = str(f, "phone", 30), email = str(f, "email", 120);
  const day = str(f, "day", 10), dayEnd = str(f, "dayEnd", 10), time = str(f, "time", 5);
  const people = Math.max(1, Math.min(500, Number(f.get("people")) || 1));
  const service = str(f, "service", 200), message = str(f, "message", 1500);
  if (!name || !realPhone(phone)) return NextResponse.json({ error: "Indiquez votre nom et un numéro de téléphone complet." }, { status: 400 });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Cet e-mail ne semble pas valide." }, { status: 400 });
  if ((day && !isDay(day)) || (dayEnd && !isDay(dayEnd)) || (time && !/^[0-2]\d:[0-5]\d$/.test(time))) {
    return NextResponse.json({ error: "Vérifiez la date et l'heure." }, { status: 400 });
  }
  // Jury 29/12 n°10 : limite par visiteur (contre les fausses demandes en rafale).
  if (!(await allow(`demande:${slug}:${visitorKey(request)}`, 8, HOUR))) return NextResponse.json({ error: "Beaucoup de demandes envoyées. Merci d'appeler directement." }, { status: 429 });
  if (kind === "sejour") {
    const nights = day && dayEnd ? Math.round((Date.parse(dayEnd) - Date.parse(day)) / 86400000) : 0;
    const min = site.content.stay?.minNights ?? 1;
    if (nights < min) return NextResponse.json({ error: `Choisissez vos dates d'arrivée et de départ (${min} nuit${min > 1 ? "s" : ""} minimum).` }, { status: 400 });
  }
  if (kind === "gateau" && day) {
    const lead = site.content.cakes?.leadDays ?? 0;
    const first = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(Date.now() + lead * 86400000));
    if (day < first) return NextResponse.json({ error: `Il nous faut ${lead} jour${lead > 1 ? "s" : ""} pour préparer votre gâteau : choisissez une date plus tard.` }, { status: 400 });
  }

  const db = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  // Photos (devis seulement) : 3 au maximum, 6 Mo chacune.
  const photos: string[] = [];
  if (kind === "devis") {
    for (const file of f.getAll("photos").slice(0, 3)) {
      if (!(file instanceof File) || !file.size) continue;
      const ext = TYPES[file.type];
      if (!ext) return NextResponse.json({ error: "Les photos doivent être en JPG, PNG ou WEBP." }, { status: 400 });
      if (file.size > 6 * 1024 * 1024) return NextResponse.json({ error: "Une photo est trop lourde (6 Mo maximum)." }, { status: 400 });
      const path = `${slug}/${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const { error } = await db.storage.from("devis").upload(path, file, { contentType: file.type });
      if (error) {
        console.error("Photo de devis", error);
        return NextResponse.json({ error: "L'envoi des photos a échoué. Réessayez sans photo ou plus tard." }, { status: 503 });
      }
      photos.push(path);
    }
  }

  const { error } = await db.rpc("request_kind", {
    p_slug: slug, p_kind: kind, p_name: name, p_phone: phone, p_email: email,
    p_day: day || null, p_day_end: dayEnd || null, p_time: time, p_people: people, p_service: service, p_message: message, p_photos: photos,
  });
  if (error) {
    const m = error.message ?? "";
    if (m.includes("reservation_trop")) return NextResponse.json({ error: "Beaucoup de demandes aujourd'hui : merci d'appeler directement." }, { status: 429 });
    if (m.includes("demande_invalide")) return NextResponse.json({ error: "Vérifiez les dates, le téléphone et le nombre de personnes." }, { status: 400 });
    console.error("Demande", kind, error);
    return NextResponse.json({ error: "La demande n'est pas passée. Merci d'appeler directement." }, { status: 503 });
  }
  const when = day ? ` · ${dayEnd ? `du ${whenLabel(day)} au ${whenLabel(dayEnd)}` : whenLabel(day, time || undefined)}` : "";
  after(() => notifyOwner(slug, { title: LABEL[kind], body: `${name}${service ? ` · ${service}` : ""}${when}${photos.length ? ` · ${photos.length} photo(s)` : ""}`, url: "/tableau-de-bord/reservations", tag: kind }));
  return NextResponse.json({ ok: true });
}

/** Gîte : nuits déjà réservées (confirmées), sans aucune donnée personnelle. */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return NextResponse.json({ busy: [] });
  const db = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data } = await db.rpc("stay_busy", { p_slug: slug });
  return NextResponse.json({ busy: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
