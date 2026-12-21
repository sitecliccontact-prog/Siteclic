import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ALLERGENS, bookingEnabled, CINEMA_GIANTS, CINEMA_LOOKS, CINEMA_SPEEDS, CINEMA_TRANSITIONS, isOwnVideo, parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { ownAccount } from "@/lib/billing/connect";
import { SAMPLE_FLOOR } from "@/lib/site/floor";
import { publicPath } from "@/lib/site/slug";
import { createClient } from "@/lib/supabase/server";
import { FESTIVE_MODES, FESTIVE_ZONES } from "@/lib/site/festive";
import { PizzaSettingsSchema } from "@/lib/site/pizza";
import { ComposeSettingsSchema, cleanCompose } from "@/lib/site/compose";
import { CINEMA_INTRO_IDS } from "@/lib/site/cinema-intros";

/* Menu du jour, réservations, assistant, vidéo : visibles tout de suite sur le site en ligne, sans « Publier les modifications ».
   Gratuit (pas d'IA). */

const Body = z.object({
  special: z.object({ title: z.string().trim().max(80), text: z.string().trim().max(1200) }).nullable().optional(),
  booking: z.object({
    enabled: z.boolean().optional(),
    pay: z.object({ mode: z.enum(["aucun", "empreinte", "acompte"]), perPerson: z.number().min(0).max(500) }).optional(),
    maxPerService: z.number().int().min(0).max(2000).optional(),
    groupMax: z.number().int().min(2).max(100).optional(),
    lastBefore: z.number().int().min(0).max(180).optional(),
  }).optional(),
  assistant: z.object({ enabled: z.boolean().optional(), notes: z.string().max(3000).optional(), voice: z.enum(["homme", "femme"]).optional(), know: z.record(z.string().max(30), z.boolean()).optional() }).optional(),
  floor: z.object({
    enabled: z.boolean(),
    tables: z.array(z.object({
      id: z.string().max(20), label: z.string().trim().min(1).max(20), seats: z.number().int().min(1).max(20),
      x: z.number().min(0).max(100), y: z.number().min(0).max(100), shape: z.enum(["rond", "carre", "long"]),
      zone: z.string().max(30).default(""),
    })).max(60),
  }).optional(),
  reviews: z.object({
    title: z.string().trim().max(60).optional(),
    googleUrl: z.string().trim().max(400).refine((u) => !u || /^https:\/\/[^\s]+$/.test(u)),
    items: z.array(z.object({ name: z.string().trim().min(1).max(60), text: z.string().trim().min(1).max(400), stars: z.number().int().min(1).max(5) })).max(12),
  }).optional(),
  order: z.object({ enabled: z.boolean(), online: z.boolean() }).optional(),
  notice: z.object({ text: z.string().trim().min(1).max(200), until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), closed: z.boolean().optional() }).nullable().optional(),
  loyalty: z.object({ enabled: z.boolean(), goal: z.number().int().min(3).max(20), reward: z.string().trim().min(1).max(80) }).optional(),
  appointments: z.object({
    enabled: z.boolean(),
    staff: z.array(z.string().trim().min(1).max(30)).max(10),
    services: z.array(z.object({ name: z.string().trim().min(1).max(60), minutes: z.number().int().min(10).max(480), price: z.string().trim().max(20) })).max(30),
    days: z.array(z.number().int().min(0).max(6)).max(7),
    open: z.string().regex(/^[0-2]\d:[0-5]\d$/),
    close: z.string().regex(/^[0-2]\d:[0-5]\d$/),
  }).optional(),
  waitlist: z.object({ fullDay: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/) }).optional(),
  shop: z.object({
    enabled: z.boolean(),
    delivery: z.boolean(),
    deliveryNote: z.string().trim().max(120),
    products: z.array(z.object({
      name: z.string().trim().min(1).max(60), price: z.string().trim().min(1).max(20), description: z.string().trim().max(200),
      photo: z.string().max(400).refine((u) => !u || isOwnPhotoUrl(u)),
    })).max(30),
  }).optional(),
  events: z.array(z.object({
    id: z.string().regex(/^[a-z0-9]{1,20}$/), title: z.string().trim().min(1).max(80), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^[0-2]\d:[0-5]\d$/), description: z.string().trim().max(400), price: z.string().trim().max(20), seats: z.number().int().min(0).max(2000),
    online: z.boolean().default(false),
  })).max(12).optional(),
  sessions: z.object({
    enabled: z.boolean(),
    title: z.string().trim().max(60),
    activities: z.array(z.object({
      name: z.string().trim().min(1).max(60), minutes: z.number().int().min(5).max(480),
      price: z.string().trim().max(20), seats: z.number().int().min(1).max(200),
    })).max(8),
    days: z.array(z.number().int().min(0).max(6)).max(7),
    open: z.string().regex(/^[0-2]\d:[0-5]\d$/),
    close: z.string().regex(/^[0-2]\d:[0-5]\d$/),
    every: z.number().int().min(10).max(240),
    weeks: z.number().int().min(1).max(8),
    closed: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(60),
    blocked: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2} [0-2]\d:[0-5]\d$/)).max(300),
  }).optional(),
  jobs: z.object({
    enabled: z.boolean(),
    items: z.array(z.object({ title: z.string().trim().min(1).max(60), kind: z.string().trim().max(30), text: z.string().trim().max(500) })).max(6),
  }).optional(),
  newsletter: z.object({ enabled: z.boolean(), perk: z.string().trim().max(100) }).optional(),
  allergens: z.record(z.string().max(120), z.array(z.enum(ALLERGENS)).max(14)).optional(),
  gift: z.object({ enabled: z.boolean(), amounts: z.array(z.number().int().min(10).max(500)).min(1).max(5) }).optional(),
  team: z.object({
    enabled: z.boolean(),
    members: z.array(z.object({
      name: z.string().trim().min(1).max(40), role: z.string().trim().max(60),
      photo: z.string().max(400).refine((u) => !u || isOwnPhotoUrl(u)),
    })).max(12),
  }).optional(),
  beforeAfter: z.object({
    enabled: z.boolean(),
    items: z.array(z.object({
      before: z.string().max(400).refine(isOwnPhotoUrl), after: z.string().max(400).refine(isOwnPhotoUrl),
      caption: z.string().trim().max(80),
    })).max(6),
  }).optional(),
  showcase: z.object({
    enabled: z.boolean(),
    kind: z.enum(["realisations", "biens"]),
    title: z.string().trim().max(80),
    intro: z.string().trim().max(240),
    stats: z.array(z.object({ value: z.string().trim().min(1).max(12), label: z.string().trim().max(40) })).max(4),
    items: z.array(z.object({
      title: z.string().trim().min(1).max(70),
      cat: z.string().trim().max(30), place: z.string().trim().max(60),
      photos: z.array(z.string().max(400).refine(isOwnPhotoUrl)).min(1).max(8),
      price: z.string().trim().max(24), area: z.string().trim().max(24),
      detail: z.string().trim().max(80), text: z.string().trim().max(600), tag: z.string().trim().max(24),
    })).max(24),
  }).optional(),
  promo: z.object({
    title: z.string().trim().min(1).max(80), text: z.string().trim().max(240),
    code: z.string().trim().toUpperCase().max(24).regex(/^[A-Z0-9-]*$/),
    until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }).nullable().optional(),
  practical: z.object({
    items: z.array(z.string().trim().min(1).max(60)).max(20),
    access: z.string().trim().max(300),
  }).optional(),
  askReviews: z.boolean().optional(),
  legal: z.object({
    company: z.string().trim().max(160), form: z.string().trim().max(80),
    siret: z.string().trim().max(20).refine((v) => v === "" || /^\d{14}$/.test(v.replace(/\s/g, ""))),
    address: z.string().trim().max(240), director: z.string().trim().max(120),
  }).optional(),
  festive: z.enum(FESTIVE_MODES).optional(),
  festiveZones: z.array(z.enum(FESTIVE_ZONES)).min(1).max(4).optional(),
  cinema: z.object({
    enabled: z.boolean(), look: z.enum(CINEMA_LOOKS), transition: z.enum(CINEMA_TRANSITIONS).default("auto"),
    speed: z.enum(CINEMA_SPEEDS).default("normale"), giant: z.enum(CINEMA_GIANTS).default("auto"),
    giantText: z.string().trim().max(20).default(""),
    intro: z.enum(CINEMA_INTRO_IDS).default("auto"),
    film: z.enum(["video", "photos", "gouts"]).optional(),
    flavors: z.array(z.object({
      name: z.string().trim().max(40), text: z.string().trim().max(200).default(""), price: z.string().trim().max(20).default(""),
      photo: z.string().trim().max(500), color: z.string().trim().regex(/^(#[0-9a-fA-F]{6})?$/).default(""),
    })).max(8).optional(),
    play: z.enum(["auto", "play", "scroll", "both"]).optional(),
  }).optional(),
  pizza: PizzaSettingsSchema.optional(),
  compose: ComposeSettingsSchema.optional(),
  specialHours: z.array(z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().trim().min(1).max(60),
    label: z.string().trim().max(40).default(""),
  })).max(30).optional(),
  // ---------- Nouvelles options du 04/12/2026 ----------
  reminders: z.object({ enabled: z.boolean(), sms: z.boolean() }).optional(),
  cakes: z.object({
    enabled: z.boolean(),
    sizes: z.array(z.object({ label: z.string().trim().min(1).max(40), price: z.string().trim().max(20) })).max(8),
    flavors: z.array(z.string().trim().min(1).max(40)).max(12),
    leadDays: z.number().int().min(0).max(30),
    deposit: z.number().int().min(0).max(100),
    text: z.string().trim().max(300),
  }).optional(),
  wheel: z.object({ enabled: z.boolean(), prizes: z.array(z.string().trim().min(1).max(40)).max(6) }).optional(),
  birthday: z.object({ enabled: z.boolean(), offer: z.string().trim().max(120) }).optional(),
  winback: z.object({ enabled: z.boolean(), months: z.number().int().min(1).max(12), offer: z.string().trim().max(120) }).optional(),
  news: z.array(z.object({
    id: z.string().regex(/^[a-z0-9]{1,20}$/), title: z.string().trim().min(1).max(100), text: z.string().trim().min(1).max(2500),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), photo: z.string().max(400).refine((u) => !u || isOwnPhotoUrl(u)),
  })).max(12).optional(),
  groups: z.object({ enabled: z.boolean(), min: z.number().int().min(2).max(500), text: z.string().trim().max(300) }).optional(),
  happy: z.object({ enabled: z.boolean(), text: z.string().trim().max(120), days: z.array(z.number().int().min(0).max(6)).max(7), from: z.string().regex(/^[0-2]\d:[0-5]\d$/), to: z.string().regex(/^[0-2]\d:[0-5]\d$/) }).optional(),
  screen: z.object({ enabled: z.boolean() }).optional(),
  feedback: z.object({ enabled: z.boolean() }).optional(),
  plans: z.object({
    enabled: z.boolean(),
    items: z.array(z.object({ name: z.string().trim().min(1).max(60), price: z.string().trim().min(1).max(20), rhythm: z.string().trim().max(30), text: z.string().trim().max(200) })).max(6),
  }).optional(),
  stay: z.object({
    enabled: z.boolean(),
    rooms: z.array(z.object({ name: z.string().trim().min(1).max(60), price: z.string().trim().max(20), guests: z.number().int().min(1).max(30) })).max(10),
    minNights: z.number().int().min(1).max(30),
    text: z.string().trim().max(300),
  }).optional(),
  quote: z.object({ enabled: z.boolean(), services: z.array(z.string().trim().min(1).max(60)).max(12), zone: z.string().trim().max(120) }).optional(),
  phoneAi: z.object({ enabled: z.boolean(), greeting: z.string().trim().max(200) }).optional(),
  // ---------- Options du 04/12/2026 (soir) ----------
  payTable: z.object({ enabled: z.boolean(), tables: z.number().int().min(1).max(200) }).optional(),
  tips: z.object({ enabled: z.boolean(), text: z.string().trim().max(160) }).optional(),
  tonight: z.object({ text: z.string().trim().max(160) }).nullable().optional(),
  soldOut: z.array(z.string().max(120)).max(80).optional(),
  pairings: z.record(z.string().max(120), z.string().trim().max(160)).optional(),
  business: z.object({ enabled: z.boolean(), min: z.number().int().min(1).max(500), text: z.string().trim().max(300), delivery: z.boolean() }).optional(),
  ideas: z.object({ enabled: z.boolean(), question: z.string().trim().max(140), choices: z.array(z.string().trim().min(1).max(60)).max(5) }).optional(),
  tour: z.object({
    enabled: z.boolean(),
    rooms: z.array(z.object({ name: z.string().trim().min(1).max(40), photo: z.string().max(400).refine(isOwnPhotoUrl) })).max(8),
  }).optional(),
  video: z.object({
    enabled: z.boolean(),
    url: z.string().max(400).refine((u) => !u || isOwnVideo(u)),
    clips: z.array(z.string().max(400).refine(isOwnVideo)).max(5).default([]),
  }).optional(),
});

const parisToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

/** Photos envoyées par le commerçant (hébergées chez SiteClic). */
function isOwnPhotoUrl(url: string) {
  return /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/photos\//.test(url);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Texte trop long ou invalide." }, { status: 400 });

  const { data: row } = await supabase.from("sites").select("content, published_content, status, slug").eq("id", id).maybeSingle();
  const content = parseStoredContent(row?.content);
  if (!row || !content) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });

  const patch: Partial<SiteContent> = {};
  if (parsed.data.special !== undefined) {
    const s = parsed.data.special;
    patch.special = s && s.text ? { title: s.title || "Menu du jour", text: s.text, date: new Date().toISOString() } : null;
  }
  if (parsed.data.booking) {
    const b = parsed.data.booking;
    const enabled = b.enabled ?? content.booking?.enabled ?? bookingEnabled(content);
    let pay = content.booking?.pay;
    if (b.pay) {
      // Le compte Stripe vient du compte vérifié du commerçant, jamais du navigateur.
      const acct = b.pay.mode === "aucun" ? null : await ownAccount(user).catch(() => null);
      pay = { mode: b.pay.mode, perPerson: Math.round(b.pay.perPerson), account: acct?.id };
    }
    const maxPerService = b.maxPerService ?? content.booking?.maxPerService;
    const groupMax = b.groupMax ?? content.booking?.groupMax;
    const lastBefore = b.lastBefore ?? content.booking?.lastBefore;
    patch.booking = {
      enabled, ...(pay ? { pay } : {}), ...(maxPerService ? { maxPerService } : {}),
      ...(groupMax ? { groupMax } : {}), ...(lastBefore !== undefined ? { lastBefore } : {}),
    };
    // Première activation : un plan de salle d'exemple, prêt à l'emploi (modifiable ensuite).
    if (b.enabled && !content.floor && !parsed.data.floor) patch.floor = { enabled: true, tables: SAMPLE_FLOOR };
  }
  if (parsed.data.assistant) {
    const a = parsed.data.assistant;
    patch.assistant = {
      enabled: a.enabled ?? content.assistant?.enabled ?? false,
      notes: a.notes ?? content.assistant?.notes ?? "",
      voice: a.voice ?? content.assistant?.voice ?? "femme",
      know: a.know ? { ...content.assistant?.know, ...a.know } : content.assistant?.know,
    };
  }
  if (parsed.data.floor) patch.floor = parsed.data.floor;
  if (parsed.data.video) patch.video = parsed.data.video;
  if (parsed.data.reviews) patch.reviews = parsed.data.reviews;
  if (parsed.data.notice !== undefined) patch.notice = parsed.data.notice;
  if (parsed.data.loyalty) patch.loyalty = parsed.data.loyalty;
  if (parsed.data.appointments) patch.appointments = parsed.data.appointments;
  if (parsed.data.waitlist) patch.waitlist = parsed.data.waitlist;
  if (parsed.data.events) {
    patch.events = [...parsed.data.events].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    // Billets payants : le compte Stripe vient du compte vérifié du commerçant, jamais du navigateur.
    const acct = patch.events.some((e) => e.online) ? await ownAccount(user).catch(() => null) : null;
    patch.ticketAccount = acct?.id;
  }
  // Nouvelles options du 04/12 : enregistrées telles quelles (déjà vérifiées par le schéma).
  const d = parsed.data;
  if (d.reminders) patch.reminders = d.reminders;
  if (d.cakes) patch.cakes = { ...d.cakes, flavors: [...new Set(d.cakes.flavors)] };
  if (d.wheel) patch.wheel = d.wheel;
  if (d.birthday) patch.birthday = d.birthday;
  if (d.winback) patch.winback = d.winback;
  if (d.news) patch.news = [...d.news].sort((a, b) => b.date.localeCompare(a.date));
  if (d.groups) patch.groups = d.groups;
  if (d.happy) patch.happy = d.happy;
  if (d.screen) patch.screen = d.screen;
  if (d.feedback) patch.feedback = d.feedback;
  if (d.plans) patch.plans = d.plans;
  if (d.stay) patch.stay = d.stay;
  if (d.quote) patch.quote = { ...d.quote, services: [...new Set(d.quote.services)] };
  // Le numéro du standard IA est attribué par SiteClic (jamais choisi depuis le navigateur).
  if (d.phoneAi) patch.phoneAi = { enabled: d.phoneAi.enabled, greeting: d.phoneAi.greeting, number: content.phoneAi?.number ?? "" };
  if (parsed.data.sessions) {
    // Les jours fermés et créneaux bloqués déjà passés sont retirés tout seuls.
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
    const x = parsed.data.sessions;
    patch.sessions = {
      ...x,
      days: [...new Set(x.days)],
      closed: [...new Set(x.closed)].filter((d) => d >= today).sort(),
      blocked: [...new Set(x.blocked)].filter((d) => d.slice(0, 10) >= today).sort(),
    };
  }
  // Options du 04/12 (soir).
  if (d.tonight !== undefined) patch.tonight = d.tonight ? { date: parisToday(), text: d.tonight.text } : null;
  if (d.soldOut) patch.soldOut = d.soldOut.length ? { date: parisToday(), items: [...new Set(d.soldOut)] } : null;
  if (d.pairings) patch.pairings = Object.fromEntries(Object.entries(d.pairings).filter(([, v]) => v));
  if (d.business) patch.business = d.business;
  if (d.ideas) patch.ideas = { ...d.ideas, choices: [...new Set(d.ideas.choices)] };
  if (d.tour) patch.tour = d.tour;
  if (d.payTable || d.tips) {
    if (d.payTable) patch.payTable = d.payTable;
    if (d.tips) patch.tips = d.tips;
    // Le compte Stripe vient du compte vérifié du commerçant, jamais du navigateur.
    const on = (d.payTable ?? content.payTable)?.enabled || (d.tips ?? content.tips)?.enabled;
    const acct = on ? await ownAccount(user).catch(() => null) : null;
    patch.payAccount = acct?.id;
  }
  if (parsed.data.jobs) patch.jobs = parsed.data.jobs;
  if (parsed.data.newsletter) patch.newsletter = parsed.data.newsletter;
  if (parsed.data.allergens) patch.allergens = parsed.data.allergens;
  if (parsed.data.team) patch.team = parsed.data.team;
  if (parsed.data.beforeAfter) patch.beforeAfter = parsed.data.beforeAfter;
  if (parsed.data.showcase) patch.showcase = parsed.data.showcase;
  if (parsed.data.promo !== undefined) patch.promo = parsed.data.promo;
  if (parsed.data.practical) patch.practical = { items: [...new Set(parsed.data.practical.items)], access: parsed.data.practical.access };
  if (parsed.data.askReviews !== undefined) patch.askReviews = parsed.data.askReviews;
  if (parsed.data.legal) patch.legal = { ...parsed.data.legal, siret: parsed.data.legal.siret.replace(/\s/g, "") };
  if (parsed.data.festive) patch.festive = parsed.data.festive;
  if (parsed.data.festiveZones) patch.festiveZones = [...new Set(parsed.data.festiveZones)];
  // La vidéo faite par l'IA est écrite seulement par le serveur : on la garde telle quelle.
  // Défilé des saveurs : seulement des photos déjà dans le site.
  if (parsed.data.cinema?.flavors) parsed.data.cinema.flavors = parsed.data.cinema.flavors.filter((f) => f.name && content.photos.includes(f.photo));
  if (parsed.data.cinema) patch.cinema = { ...parsed.data.cinema, aiIntro: content.cinema?.aiIntro, library: content.cinema?.library, clips: content.cinema?.clips, writes: content.cinema?.writes };
  if (parsed.data.pizza) {
    const z0 = parsed.data.pizza;
    const seen = new Set<string>();
    patch.pizza = { ...z0, price: z0.price.trim(), bases: [...new Set(z0.bases)],
      toppings: z0.toppings.filter((t) => !seen.has(t.id) && seen.add(t.id)).map((t) => ({ id: t.id, price: t.price.trim() })) };
  }
  if (parsed.data.compose) patch.compose = cleanCompose(parsed.data.compose);
  if (parsed.data.specialHours) {
    // Un seul horaire par jour ; les jours passés sont retirés.
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
    const byDay = new Map(parsed.data.specialHours.filter((h) => h.date >= today).map((h) => [h.date, h]));
    patch.specialHours = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
  }
  if (parsed.data.shop) {
    const acct = parsed.data.shop.enabled ? await ownAccount(user).catch(() => null) : null;
    patch.shop = { ...parsed.data.shop, account: acct?.id };
  }
  // Commande et cartes cadeaux : le compte Stripe vient du compte vérifié du commerçant, jamais du navigateur.
  if (parsed.data.order || parsed.data.gift) {
    const acct = (parsed.data.order?.online || parsed.data.gift?.enabled) ? await ownAccount(user).catch(() => null) : null;
    if (parsed.data.order) patch.order = { ...parsed.data.order, account: acct?.id };
    if (parsed.data.gift) patch.gift = { enabled: parsed.data.gift.enabled, amounts: [...new Set(parsed.data.gift.amounts)].sort((a, b) => a - b), account: acct?.id };
  }

  const next = { ...content, ...patch };
  const published = parseStoredContent(row.published_content);
  // On ne touche pas à updated_at : ce changement est déjà en ligne, pas besoin de « Publier les modifications ».
  const update: Record<string, unknown> = { content: next };
  if (published) update.published_content = { ...published, ...patch };

  const { error } = await supabase.from("sites").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: "Enregistrement impossible. Réessayez." }, { status: 500 });
  if (row.status === "en_ligne" && row.slug) {
    revalidatePath(publicPath(row.slug));
    for (const l of ["en", "es", "de", "it", "liens", "ecran", "mentions-legales", "payer"]) revalidatePath(`${publicPath(row.slug)}/${l}`);
  }
  return NextResponse.json({ content: next });
}
