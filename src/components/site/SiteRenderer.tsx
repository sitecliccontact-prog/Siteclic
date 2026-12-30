import { BackCloses } from "@/components/site/BackCloses";
import type { CSSProperties } from "react";
import { EventDialog, EventSeats, JobDialog, NewsletterForm } from "./SiteOptions";
import { dateLong } from "@/lib/site/dates";
import { bookingEnabled, faqItems, priceCents, promoLive, socialUrl, soldOutToday, specialIsFresh, upcomingSpecialHours, type SiteContent } from "@/lib/site/schema";
import { BeforeAfter, PhotoGallery, PromoCode, PromoCountdown, ReviewForm, ShareButton } from "./SiteMore";
import { AssistantWidget, AutoFilm, BookingDialog, SiteMotion, SiteVideo } from "./SiteClient";
import { AddToBasket, GiftDialog, OrderDialog, VisitBeacon, type MenuItem } from "./SiteShop";
import { AppointmentDialog } from "./SiteBook";
import { variantOf } from "@/lib/site/compose";
import { SessionAgenda } from "./SiteAgenda";
import { liveSessions } from "@/lib/site/sessions";
import { OpenBadge } from "./OpenBadge";
import { DEFAULT_ZONES } from "@/lib/site/festive";
import type { CinemaPick, CinemaScene } from "./CinemaHero";
import { CINEMA_CSS } from "./cinema-css";
import type { Flavor } from "./FlavorShow";
import { FLAVOR_COLORS } from "@/lib/site/flavors";
import { isOwnVideo, pickIntro } from "@/lib/site/cinema-intros";
import { BirthdayForm, HappyBanner, RequestDialog } from "./SiteNew";
import { CinemaHero, ComposeStudio, ComposeTeaser, FestiveBackdrop, FestiveRain, FestiveScene, FlavorShow, PizzaStudio, PizzaTeaser, Showcase, VideoFilm, WheelGame } from "./lazy";
import { IdeasBox, TourViewer } from "./SiteNew";
import { THEMES } from "./themes";
import { applyLook, isDark, isHex, reliefCss } from "@/lib/site/colors";
import { siteFloor } from "@/lib/site/floor";
import { payRule } from "@/lib/site/pay-rule";
import { LANG_NAMES, tr, type Lang } from "@/lib/site/i18n";
import { parseDays } from "@/lib/site/open-now";
import { BackToTop } from "./BackToTop";
import { formatPhone } from "@/lib/site/phone-format";
import { responsive } from "@/lib/site/photo-sizes";
import { Front, Gallery as DGallery, House, Offer, Sign, Visit, type Ctx } from "./devanture/Devanture";
import { DEVANTURE_CSS } from "./devanture/css";
import { kindOf, servicesInOffer } from "./devanture/kind";
import { LOOKS } from "./devanture/look";

/** Affiche le site d'un client à partir de son contenu. */
export function SiteRenderer({ content, credit = false, slug, siteId, lang = "fr", legalHref, design }: { /** « devanture » : enseigne, vitrine et objet du métier. Sans rien : la mise en page d'origine. */ design?: "devanture"; content: SiteContent; credit?: boolean; slug?: string; siteId?: string; lang?: Lang; /** Adresse complète de la page mentions légales (site hébergé ailleurs). */ legalHref?: string }) {
  const T = (fr: string) => tr(lang, fr);
  const kind = design === "devanture" ? kindOf(content) : null;
  const look = kind ? LOOKS[kind] : null;
  const t = look ? { ...THEMES.galerie, ...look, displayWeight: 400, displayTracking: kind === "boulange" ? "-0.015em" : "0em" } : THEMES[content.theme] ?? THEMES.bistrot;
  const c = look ? look.colors : applyLook(t.colors, content.look);
  const accent2 = isHex(content.look?.accent2) ? content.look.accent2 : "";
  const relief = content.look?.relief ?? "aucun";
  const style = {
    "--accent2": accent2 || c.accent,
    "--btn-bg": accent2 ? `linear-gradient(120deg, ${c.accent}, ${accent2})` : c.accent,
    "--bg": c.bg, "--surface": c.surface, "--ink": c.ink, "--muted": c.muted, "--line": c.line,
    "--accent": c.accent, "--on-accent": c.onAccent, "--band": c.band, "--on-band": c.onBand,
    "--display": t.display, "--body": t.body,
    "--dw": t.displayWeight, "--dt": t.displayTracking,
    "--radius": t.radius, "--btn-radius": t.btnRadius,
    backgroundColor: c.bg, color: c.ink, fontFamily: `${t.body}, system-ui, sans-serif`,
  } as CSSProperties;

  const { brand, hero, about, highlights, offer, hours, contact, closing } = content;
  const photos = (content.photos ?? []).filter((u) => /^https?:\/\//.test(u));
  const heroPhoto = photos[0];
  const aboutPhoto = photos[1];
  const gallery = photos.slice(aboutPhoto ? 2 : 1, 8);
  const phoneHref = contact.phone ? `tel:${contact.phone.replace(/[^\d+]/g, "")}` : undefined;
  const phoneShown = formatPhone(contact.phone);
  const booking = bookingEnabled(content);
  const appts = content.appointments?.enabled && content.appointments.services.length ? content.appointments : null;
  const sessions = liveSessions(content);
  const ctaHref = appts ? "#rendez-vous" : booking ? "#reserver" : sessions ? "#agenda" : phoneHref ?? "#infos";
  // Texte du bouton principal. Jamais de bouton vide, ni de « Nous appeler » sans numéro.
  const rawCta = (hero.cta ?? "").trim();
  const callCta = /appel|t[ée]l[ée]phon|\bcall\b|phone/i.test(rawCta);
  const ctaLabel = appts
    ? (rawCta && !callCta ? rawCta : T("Prendre rendez-vous"))
    : booking
      ? (rawCta && !callCta ? rawCta : T("Réserver une table"))
      : sessions
        ? (rawCta && !callCta ? rawCta : T("Réserver un créneau"))
      : phoneHref
        ? rawCta || T("Nous appeler")
        : rawCta && !callCta ? rawCta : "";
  // Annonce / fermeture exceptionnelle : affichée jusqu'à la date choisie (incluse).
  const todayParis = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const notice = content.notice?.text && (!content.notice.until || content.notice.until >= todayParis) ? content.notice : null;
  const shop = content.shop?.enabled ? content.shop : null;
  const shopItems: MenuItem[] = (shop?.products ?? []).flatMap((p, i) => {
    const price = priceCents(p.price);
    return price ? [{ key: `p-${i}`, cat: "", name: p.name, price }] : [];
  });
  const loyalty = content.loyalty?.enabled ? content.loyalty : null;
  const events = (content.events ?? []).filter((e) => e.date >= todayParis);
  const jobs = content.jobs?.enabled && content.jobs.items.length ? content.jobs.items : null;
  const newsletter = content.newsletter?.enabled ? content.newsletter : null;
  const allergens = content.allergens ?? {};
  const special = specialIsFresh(content) ? content.special : null;
  const instagram = socialUrl("instagram", content.links?.instagram);
  const facebook = socialUrl("facebook", content.links?.facebook);
  const whatsapp = whatsappUrl(content.links?.whatsapp, brand.name, lang);
  const query = encodeURIComponent(`${brand.name} ${contact.address}`);
  const mapsHref = contact.address ? `https://www.google.com/maps/search/?api=1&query=${query}` : undefined;
  const mapEmbed = contact.address ? `https://www.google.com/maps?q=${query}&output=embed` : undefined;
  const cats = offer.categories.filter((cat) => cat.items.length);
  const hasOffer = cats.length > 0;
  const hasInfos = hours.length > 0 || contact.address || contact.phone || contact.email || Boolean(content.practical?.items.length || content.practical?.access.trim());
  // Commande à emporter : les plats de la carte qui ont un prix.
  const menuItems: MenuItem[] = offer.categories.flatMap((cat, ci) => cat.items.flatMap((it, ii) => {
    const price = priceCents(it.price);
    return price ? [{ key: `${ci}-${ii}`, cat: cat.name, name: it.name, price }] : [];
  }));
  const ordering = Boolean(content.order?.enabled && menuItems.length);
  const orderOnline = Boolean(content.order?.online && content.order?.account);
  // Option « Compose ta pizza » : paiement réglé comme la commande à emporter.
  const pizza = content.pizza?.enabled && content.pizza.toppings.length && content.pizza.bases.length ? content.pizza : null;
  // Option « Compose ton… » (burger, poké, plat, gâteau, bouquet, coupe) : même circuit de commande.
  const compose = content.compose?.enabled && content.compose.items.length ? content.compose : null;
  const gift = content.gift?.enabled && content.gift.account ? content.gift : null;
  const reviewsRaw = content.reviews && (content.reviews.items.length || content.reviews.googleUrl) ? content.reviews : null;
  const reviews = reviewsRaw ?? (content.askReviews && slug ? { title: undefined, googleUrl: "", items: [] } : null);
  // Langues disponibles : français + chaque traduction faite (anglais, espagnol, allemand, italien).
  const langs: Lang[] = ["fr", ...(["en", "es", "de", "it"] as const).filter((l) => Boolean(content.translations?.[l]))];
  const faq = faqItems(content);
  const promo = promoLive(content, todayParis);
  const team = content.team?.enabled ? content.team.members.filter((m) => m.name.trim()) : [];
  const showcase = content.showcase?.enabled && content.showcase.items.some((it) => it.title.trim() && it.photos.length) ? content.showcase : null;
  const beforeAfter = content.beforeAfter?.enabled ? content.beforeAfter.items.filter((b) => b.before && b.after) : [];
  const practical = content.practical && (content.practical.items.length || content.practical.access.trim()) ? content.practical : null;
  const askReviews = Boolean(content.askReviews && slug);
  // Nouvelles options du 04/12.
  const happy = content.happy?.enabled && content.happy.text.trim() && content.happy.days.length ? content.happy : null;
  const cakes = content.cakes?.enabled ? content.cakes : null;
  const groups = content.groups?.enabled ? content.groups : null;
  const plans = content.plans?.enabled && content.plans.items.length ? content.plans.items : null;
  const stay = content.stay?.enabled ? content.stay : null;
  const quote = content.quote?.enabled ? content.quote : null;
  const wheel = content.wheel?.enabled && content.wheel.prizes.length >= 2 ? content.wheel.prizes : null;
  const birthday = content.birthday?.enabled ? content.birthday : null;
  const news = (content.news ?? []).slice(0, 6);
  // Options du 04/12 (soir).
  const tonight = content.tonight && content.tonight.date === todayParis ? content.tonight : null;
  const soldOut = new Set(soldOutToday(content, todayParis));
  const pairings = content.pairings ?? {};
  const business = content.business?.enabled ? content.business : null;
  const ideas = content.ideas?.enabled ? content.ideas : null;
  const tour = content.tour?.enabled ? content.tour.rooms.filter((r) => r.photo) : [];
  const payOnline = Boolean(slug && content.payAccount && (content.payTable?.enabled || content.tips?.enabled));
  const asking = Boolean(cakes || groups || plans || stay || quote || business);
  /* Jury-500 n°316 : le gros bouton de la barre du bas (téléphone) suit le métier :
     Rendez-vous pour une coiffeuse, Réserver pour un resto, Commander pour une boutique ou une pizzeria, Devis pour un artisan. */
  const dockMain: { href: string; label: string } | null = appts ? { href: "#rendez-vous", label: "Rendez-vous" }
    : booking ? { href: "#reserver", label: "Réserver" }
    : sessions ? { href: "#agenda", label: "Réserver" }
    : shop && shopItems.length ? { href: "#boutique", label: "Commander" }
    : ordering ? { href: "#commander", label: "Commander" }
    : pizza ? { href: "#composer", label: "Commander" }
    : compose ? { href: "#compose", label: "Commander" }
    : quote ? { href: "#demande-devis", label: "Devis" }
    : null;
  // Horaires des fêtes : les 60 prochains jours ; celui d'aujourd'hui remplace les horaires habituels dans le bandeau.
  const specialHours = upcomingSpecialHours(content, todayParis);
  const todayHours = specialHours.find((h) => h.date === todayParis);
  // Jury-500 n°147 : la ligne d'horaires d'aujourd'hui est mise en avant (gras + petit point).
  const todayDow = new Date(`${todayParis}T12:00:00Z`).getUTCDay();
  const isTodayRow = (days: string) => !todayHours && parseDays(days).includes(todayDow);
  const holidayLabel = (iso: string) => lang !== "fr"
    ? new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`))
    : dateLong(iso);
  // Décor de fêtes : où le commerçant l'a voulu (fond de page, photo du haut, 2e photo, galerie).
  const festiveOn = Boolean(content.festive && content.festive !== "off");
  const zones = new Set(festiveOn ? (content.festiveZones?.length ? content.festiveZones : DEFAULT_ZONES) : []);
  const festiveAll = zones.has("fond");
  // Mode cinéma : il faut au moins 2 photos (une d'ouverture + une scène).
  const cinemaOn = content.cinema?.enabled ? content.cinema : null;
  const cinemaIntro = cinemaOn ? pickIntro(cinemaOn.intro, [brand.name, brand.tagline, hero.eyebrow, hero.title, offer.title].join(" "), cinemaOn.aiIntro) : null;
  // Film « vidéo seule » : la vraie vidéo en haut, les photos restent dans la galerie (choix par défaut s'il y a une vidéo).
  // « Défilé des saveurs » : les produits choisis (sinon les produits de la carte avec les photos, dans l'ordre).
  const flavors: Flavor[] = cinemaOn?.film === "gouts"
    ? (cinemaOn.flavors?.length
      ? cinemaOn.flavors.filter((f) => f.name.trim() && photos.includes(f.photo))
      : cats.flatMap((cat) => cat.items).filter((it) => it.name.trim()).slice(0, Math.min(6, photos.length))
        .map((it, k) => ({ name: it.name, text: it.description, price: it.price, photo: photos[k], color: "" })))
      .map((f, k) => ({ ...f, color: f.color || FLAVOR_COLORS[k % FLAVOR_COLORS.length] }))
    : [];
  const flavorShow = flavors.length >= 2;
  const videoFilm = cinemaOn && !flavorShow && cinemaIntro && cinemaOn.film !== "photos" ? cinemaIntro : null;
  const cinema = cinemaOn && !flavorShow && !videoFilm && photos.length >= 2 ? cinemaOn : null;
  const cinemaScenes: CinemaScene[] = [];
  let cinemaPicks: CinemaPick[] = [];
  let cinemaPicksPhoto = "";
  if (cinema) {
    cinemaScenes.push({ photo: photos[0], kicker: hero.eyebrow || brand.name, title: hero.title, text: hero.subtitle });
    const chapters = highlights.filter((h) => h.title.trim()).length
      ? highlights.filter((h) => h.title.trim()).map((h) => ({ title: h.title, text: h.text }))
      : [{ title: about.title, text: about.paragraphs[0] ?? "" }];
    const room = Math.min(3, photos.length - 1, chapters.length);
    for (let i = 0; i < room; i++) {
      const clip = cinema.clips?.[i];
      cinemaScenes.push({ photo: photos[i + 1], kicker: brand.name, title: chapters[i].title, text: chapters[i].text, clip: isOwnVideo(clip) ? clip : undefined });
    }
    cinemaPicks = cats.flatMap((cat) => cat.items).filter((it) => it.name.trim())
      .sort((a, b) => Number(Boolean(b.price.trim())) - Number(Boolean(a.price.trim())))
      .slice(0, 4).map((it) => ({ name: it.name, text: it.description, price: it.price }));
    cinemaPicksPhoto = photos[room + 1] ?? photos[photos.length - 1];
  }
  const cls = [
    "site", t.fontClasses,
    t.btnCaps ? "is-caps" : "", t.ornament ? "is-orn" : "",
    t.heroAlign === "center" ? "is-center" : "is-left",
    heroPhoto && !kind ? "has-photo" : "no-photo",
    relief !== "aucun" ? `rl rl-${relief}` : "",
    isDark(c.bg) ? "is-dark" : "is-light",
    accent2 ? "has-grad" : "",
    festiveAll ? "has-fx" : "",
    cinema?.look === "magazine" ? "is-cine-mag" : "",
    ...(kind ? [`dv dv-${kind === "commerce" ? "boulange dv-commerce" : kind}`] : []),
  ].join(" ");
  const d: Ctx | null = kind ? {
    content, kind, photos, lang, special: specialHours, today: todayDow, soldOut, T, img: responsive,
    cta: ctaLabel ? { href: ctaHref, label: ctaLabel } : null,
    phone: phoneHref ? { href: phoneHref, shown: phoneShown } : undefined, maps: mapsHref,
  } : null;
  const plainHero = !flavorShow && !videoFilm && !cinema;

  const ornament = t.ornament ? (
    <span className="s-orn" aria-hidden><i /><b /><i /></span>
  ) : null;

  return (
    <div className={cls} style={style}>
      <style>{SITE_CSS}</style>
      {d && <style>{DEVANTURE_CSS}</style>}
      {relief !== "aucun" && <style>{reliefCss(relief, content.look?.custom)}</style>}
      {cinema && <style>{CINEMA_CSS}</style>}
      {festiveAll && <FestiveBackdrop mode={content.festive} />}
      {festiveAll && <FestiveRain mode={content.festive} />}

      {/* Navigation */}
      {d && <Sign c={d} glyph={look!.glyph} />}
      {!d && <header className="s-nav">
        <a href="#top" className="s-brand">{brand.name}</a>
        <nav className="s-links">
          <a href="#maison">{T("La maison")}</a>
          {showcase && <a href="#vitrine">{showcase.kind === "biens" ? T("Nos biens") : T("Nos réalisations")}</a>}
          {hasOffer && <a href="#offre">{shortTitle(offer.title)}</a>}
          {hasInfos && <a href="#infos">{T("Infos pratiques")}</a>}
        </nav>
        {langs.length > 1 && slug && (
          <span className="s-langs">
            {langs.filter((l) => l !== lang).map((l) => (
              <a key={l} href={l === "fr" ? `/s/${slug}` : `/s/${slug}/${l}`} className="s-lang" hrefLang={l} title={LANG_NAMES[l]}>{l.toUpperCase()}</a>
            ))}
          </span>
        )}
        {ctaLabel && <a href={ctaHref} className="s-btn s-btn-line s-btn-sm">{ctaLabel}</a>}
      </header>}

      {notice && (
        <div className="s-notice" role="status"><span className="s-live" aria-hidden />{notice.text}</div>
      )}
      {tonight && (
        <a href={booking ? "#reserver" : phoneHref ?? "#infos"} className="s-notice s-tonight" role="status">
          <span className="s-live" aria-hidden /><span><b>{T("Ce soir, il reste des tables")}</b>{tonight.text ? ` · ${tonight.text}` : ""}</span><span aria-hidden>→</span>
        </a>
      )}
      {happy && <HappyBanner happy={happy} label={T("Happy hour")} lang={lang} />}
      {jobs && (
        <a href="#recrutement" className="s-hiring"><b>{T("On recrute")}</b> {jobs.map((j) => j.title).join(" · ")} <span aria-hidden>→</span></a>
      )}

      {/* Accroche */}
      {flavorShow ? (
        <FlavorShow items={flavors} brand={brand.name} cta={ctaLabel ? { label: ctaLabel, href: ctaHref } : null}
          labels={{ skip: T("Passer l'intro"), next: T("Suivant") }} mode={cinemaOn?.play ?? "auto"} />
      ) : videoFilm ? (
        <VideoFilm src={videoFilm.src} poster={videoFilm.poster} brand={brand.name} words={videoFilm.labels ?? []} marks={videoFilm.marks}
          title={hero.title} text={hero.subtitle} cta={ctaLabel ? { label: ctaLabel, href: ctaHref } : null}
          labels={{ skip: T("Passer l'intro"), scroll: T("Faites défiler"), replay: T("Revoir") }} mode={cinemaOn?.play ?? "auto"} />
      ) : cinema ? (
        <CinemaHero look={cinema.look} transition={cinema.transition} speed={cinema.speed} intro={cinemaIntro}
          giant={cinema.giant === "aucun" ? null : cinema.giant === "perso" ? cinema.giantText : ""} brand={brand.name} scenes={cinemaScenes} picks={cinemaPicks}
          picksTitle={offer.title || T("La carte")} picksPhoto={cinemaPicksPhoto}
          cta={ctaLabel ? { label: ctaLabel, href: ctaHref } : null}
          labels={{ scroll: T("Faites défiler"), skip: T("Passer l'intro"), more: T("Voir la suite") }}>
          {content.festive && content.festive !== "off" && <FestiveScene mode={content.festive} lang={lang} photo />}
        </CinemaHero>
      ) : d ? <Front c={d} /> : heroPhoto ? (
        <section id="top" className="s-hero-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroPhoto} {...responsive(heroPhoto, "100vw")} alt={brand.name} referrerPolicy="no-referrer" fetchPriority="high" />
          <div className="s-hero-shade" />
          {zones.has("haut") && <FestiveScene mode={content.festive} lang={lang} photo rain={!festiveAll} />}
          <div className="s-wrap s-hero-photo-inner">
            {hero.eyebrow && <p className="s-eyebrow s-on-photo">{hero.eyebrow}</p>}
            <h1 className="s-display s-h1">{hero.title}</h1>
            <div className="s-hero-foot">
              <p className="s-lead">{hero.subtitle}</p>
              {ctaLabel && <a href={ctaHref} className="s-btn">{ctaLabel}</a>}
            </div>
          </div>
        </section>
      ) : (
        <section id="top" className="s-hero">
          {zones.has("haut") && <FestiveScene mode={content.festive} lang={lang} rain={!festiveAll} />}
          <div className="s-wrap">
            {hero.eyebrow && <p className="s-eyebrow s-rise">{hero.eyebrow}</p>}
            {ornament}
            <h1 className="s-display s-h1 s-rise">{hero.title}</h1>
            <div className="s-hero-foot s-rise">
              <p className="s-lead">{hero.subtitle}</p>
              <div className="s-actions">
                {ctaLabel && <a href={ctaHref} className="s-btn">{ctaLabel}</a>}
                {hasOffer && <a href="#offre" className="s-link">{linkLabel(offer.title)}</a>}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Bandeau d'informations essentielles */}
      {!(d && plainHero) && (contact.address || hours.length > 0 || contact.phone) && (
        <div className="s-strip">
          <div className="s-wrap s-strip-grid">
            {contact.address && (
              <a href={mapsHref} target="_blank" rel="noreferrer" className="s-strip-item">
                <span>{T("Adresse")}</span>{contact.address}
              </a>
            )}
            {hours.length > 0 && (
              <a href="#infos" className="s-strip-item">
                <span>{T("Horaires")}</span>
                <OpenBadge hours={hours} lang={lang} special={specialHours} />
                {todayHours ? `${T("Aujourd'hui")} · ${todayHours.time}` : `${hours[0].days} · ${hours[0].time}`}
              </a>
            )}
            {contact.phone && (
              <a href={phoneHref} className="s-strip-item">
                <span>{T("Téléphone")}</span>{phoneShown}
              </a>
            )}
          </div>
        </div>
      )}

      {/* Menu du jour */}
      {special && (
        <section className="s-special" id="menu-du-jour" aria-label={special.title}>
          <div className="s-wrap">
            <div className="s-special-card" data-r>
              <div className="s-special-head">
                <p className="s-eyebrow"><i className="s-live" aria-hidden />{T("Aujourd'hui")} · {dayLabel(special.date)}</p>
                <h2 className="s-display s-special-title">{special.title}</h2>
              </div>
              <div className="s-special-text">
                {special.text.split(/\n+/).filter((l) => l.trim()).map((l, i) => <p key={i}>{l}</p>)}
              </div>
              {booking && <a href="#reserver" className="s-link">{T("Réserver une table")}</a>}
            </div>
          </div>
        </section>
      )}

      {/* Offre du moment */}
      {promo && (
        <section className="s-promo" id="offre-du-moment" aria-label={promo.title}>
          <div className="s-wrap">
            <div className="s-promo-card" data-r>
              <div className="s-promo-head">
                <p className="s-eyebrow"><i className="s-live" aria-hidden />{T("Offre du moment")}</p>
                <h2 className="s-display s-promo-title">{promo.title}</h2>
                {promo.text && <p className="s-promo-text">{promo.text}</p>}
              </div>
              <div className="s-promo-side">
                <PromoCountdown until={promo.until} lang={lang} />
                <small>{lang !== "fr" ? "Until" : "Jusqu'au"} {dateLong(promo.until)}</small>
                {promo.code && <PromoCode code={promo.code} lang={lang} />}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Vitrine : réalisations ou biens immobiliers */}
      {showcase && <Showcase data={showcase} brand={brand.name} phone={contact.phone} email={contact.email} whatsapp={content.links?.whatsapp} lang={lang} />}

      {d && hasOffer && (
        <Offer c={d}>
            {(ordering || pizza || compose) && (
              <div className="s-order-cta" data-r>
                {ordering && <a href="#commander" className="s-btn">{T("Commander à emporter")}</a>}
                {pizza && <a href="#composer" className={ordering ? "s-btn s-btn-line" : "s-btn"}>{lang !== "fr" ? "Build my pizza" : "Composer ma pizza"}</a>}
                {compose && <a href="#compose" className={ordering || pizza ? "s-btn s-btn-line" : "s-btn"}>{lang !== "fr" ? variantOf(compose).en : variantOf(compose).title.replace(/^Compose (ton|ta|tes)/, (_m, d: string) => `Composer ${({ ton: "mon", ta: "ma", tes: "mes" } as Record<string, string>)[d]}`)}</a>}
              </div>
            )}
        </Offer>
      )}

      {/* La maison */}
      {d ? <House c={d} /> : (
      <section id="maison" className="s-section">
        <div className={`s-wrap s-about ${aboutPhoto ? "with-photo" : ""}`}>
          <div className="s-about-head" data-r>
            <p className="s-eyebrow">{T("La maison")}</p>
            <h2 className="s-display s-h2">{about.title}</h2>
            {aboutPhoto && (
              zones.has("photo2") ? (
                <div className="fx-photo-frame" data-r>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={aboutPhoto} {...responsive(aboutPhoto)} alt={about.title || brand.name} loading="lazy" referrerPolicy="no-referrer" className="s-about-img" />
                  <FestiveScene mode={content.festive} lang={lang} small rain={!festiveAll} />
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={aboutPhoto} {...responsive(aboutPhoto)} alt={about.title || brand.name} loading="lazy" referrerPolicy="no-referrer" className="s-about-img" data-r />
              )
            )}
          </div>
          <div className="s-prose" data-r>
            {about.paragraphs.map((p, i) => (
              <p key={i} className={i === 0 ? "s-display s-lede" : ""}>{p}</p>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Vidéo de présentation */}
      {content.video?.enabled && (
        <section className="s-film" aria-label="Vidéo de présentation">
          <div className="s-wrap">
            <p className="s-eyebrow s-film-eyebrow" data-r>{T("En images")}</p>
            <div data-r>
              {content.video.url ? (
                <SiteVideo src={content.video.url} />
              ) : (
                <AutoFilm photos={photos} clips={content.video.clips ?? []} brand={brand.name}
                  sign={hero.eyebrow || contact.address.split(",").at(-1)?.trim() || ""}
                  lines={[hero.title, ...highlights.map((h) => h.title), about.title].filter(Boolean).slice(0, 5)} />
              )}
            </div>
          </div>
        </section>
      )}

      {/* Ce qui nous distingue */}
      {!d && highlights.length > 0 && (
        <section className="s-values">
          <div className="s-marquee" aria-hidden>
            <div className="s-marquee-track">
              {[0, 1].map((k) => (
                <span key={k}>
                  {highlights.map((h, i) => (
                    <span key={i} className="s-display">{h.title}<em>✦</em></span>
                  ))}
                  {highlights.map((h, i) => (
                    <span key={`b${i}`} className="s-display">{h.title}<em>✦</em></span>
                  ))}
                </span>
              ))}
            </div>
          </div>
          <div className="s-wrap s-values-list">
            {highlights.slice(0, 4).map((h, i) => (
              <div key={i} className="s-value" data-r style={{ "--d": `${i * 90}ms` } as CSSProperties}>
                <h3 className="s-display">{h.title}</h3>
                <p>{h.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Galerie */}
      {d && <DGallery c={d} photos={kind === "salon" ? photos.slice(3) : gallery} />}
      {!d && gallery.length > 0 && (
        <section className={`s-gallery ${zones.has("galerie") ? "fx-gallery" : ""}`} aria-label="Photos">
          {zones.has("galerie") && <FestiveScene mode={content.festive} lang={lang} small rain={!festiveAll} />}
          <PhotoGallery name={brand.name} photos={gallery.slice(0, 6)} className={`s-gallery-grid n${Math.min(gallery.length, 6)}`} lang={lang} />
        </section>
      )}

      {/* Notre équipe */}
      {team.length > 0 && (
        <section id="equipe" className="s-section s-team">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("Les visages de la maison")}</p>
              <h2 className="s-display s-h2">{T("Notre équipe")}</h2>
            </div>
            <div className={`s-team-grid n${Math.min(team.length, 4)}`}>
              {team.map((m, i) => (
                <figure key={i} className="s-member" data-r style={{ "--d": `${(i % 4) * 90}ms` } as CSSProperties}>
                  {m.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.photo} {...responsive(m.photo, "(max-width: 700px) 50vw, 25vw")} alt={m.name} loading="lazy" referrerPolicy="no-referrer" />
                  ) : <div className="s-member-ph s-display" aria-hidden>{m.name.trim().slice(0, 1)}</div>}
                  <figcaption><b className="s-display">{m.name}</b>{m.role && <span>{m.role}</span>}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Offre */}
      {!d && hasOffer && (
        <section id="offre" className="s-section s-surface">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <h2 className="s-display s-h2">{offer.title}</h2>
              {offer.intro && <p className="s-lead">{offer.intro}</p>}
            </div>
            <div className={`s-menu ${cats.length === 1 ? "single" : ""}`}>
              {cats.map((cat, i) => (
                <div key={i} className="s-cat" data-r style={{ "--d": `${i * 120}ms` } as CSSProperties}>
                  <h3 className="s-cat-title">{cat.name}</h3>
                  <ul>
                    {cat.items.map((it, j) => (
                      <li key={j} className={soldOut.has(it.name) ? "is-out" : undefined}>
                        <div className="s-item-row">
                          <span className="s-item-name s-display">{it.name}</span>
                          {soldOut.has(it.name) && <span className="s-out">{T("Épuisé")}</span>}
                          {it.price && <><span className="s-dots" /><span className="s-price">{it.price}</span></>}
                        </div>
                        {it.description && <p className="s-item-desc">{it.description}</p>}
                        {pairings[it.name] && <p className="s-pairing"><i aria-hidden>◆</i> {T("Accord")} : {pairings[it.name]}</p>}
                        {allergens[it.name]?.length ? <p className="s-allergens">{T("Allergènes")} : {allergens[it.name].join(", ")}</p> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {Object.keys(allergens).length > 0 && <p className="s-allergen-note">{T("Allergènes indiqués à titre d'information. En cas d'allergie, parlez-en à notre équipe.")}</p>}
            {(ordering || pizza || compose) && (
              <div className="s-order-cta" data-r>
                {ordering && <a href="#commander" className="s-btn">{T("Commander à emporter")}</a>}
                {pizza && <a href="#composer" className={ordering ? "s-btn s-btn-line" : "s-btn"}>{lang !== "fr" ? "Build my pizza" : "Composer ma pizza"}</a>}
                {compose && <a href="#compose" className={ordering || pizza ? "s-btn s-btn-line" : "s-btn"}>{lang !== "fr" ? variantOf(compose).en : variantOf(compose).title.replace(/^Compose (ton|ta|tes)/, (_m, d: string) => `Composer ${({ ton: "mon", ta: "ma", tes: "mes" } as Record<string, string>)[d]}`)}</a>}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Compose ta pizza */}
      {pizza && <PizzaTeaser settings={pizza} lang={lang} ornament={ornament} />}
      {compose && <ComposeTeaser settings={compose} lang={lang} ornament={ornament} brand={brand.name} />}
      {/* Visite de la salle */}
      {tour.length > 0 && (
        <section id="visite" className="s-section">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("Comme si vous y étiez")}</p>
              <h2 className="s-display s-h2">{T("Visitez la maison")}</h2>
            </div>
            <div data-r><TourViewer rooms={tour} lang={lang} /></div>
          </div>
        </section>
      )}

      {/* Avis clients */}
      {reviews && (
        <section id="avis" className="s-section s-reviews" aria-label={reviews.title?.trim() || T("Ils en parlent")}>
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <h2 className="s-display s-h2">{reviews.title?.trim() || T("Ils en parlent")}</h2>
            </div>
            {reviews.items.length > 0 && (
              <div className="s-review-grid">
                {reviews.items.map((r, i) => (
                  <figure key={i} className="s-review" data-r style={{ "--d": `${i * 90}ms` } as CSSProperties}>
                    <span className="s-stars" aria-label={`${r.stars} sur 5`}>{"★".repeat(r.stars)}<i>{"★".repeat(5 - r.stars)}</i></span>
                    <blockquote className="s-display">« {r.text} »</blockquote>
                    <figcaption>{r.name}</figcaption>
                  </figure>
                ))}
              </div>
            )}
            {reviews.items.length > 0 && <p style={{ marginTop: 18, fontSize: 12, color: "var(--muted)", textAlign: "center" }}>{T("Avis relus et publiés par l'établissement, sans vérification d'achat.")}</p>}
            {(askReviews || (reviews.googleUrl && /^https:\/\//.test(reviews.googleUrl))) && (
              <div className="s-order-cta s-rv-cta">
                {askReviews && <ReviewForm slug={slug} brand={brand.name} lang={lang} />}
                {reviews.googleUrl && /^https:\/\//.test(reviews.googleUrl) && <a href={reviews.googleUrl} target="_blank" rel="noreferrer" className="s-link">{T("Laisser un avis Google")}</a>}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Avant / Après */}
      {beforeAfter.length > 0 && (
        <section id="avant-apres" className="s-section s-ba-sec">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("Nos réalisations")}</p>
              <h2 className="s-display s-h2">{T("Avant, après")}</h2>
            </div>
            <div className={`s-ba-grid n${Math.min(beforeAfter.length, 3)}`}>
              {beforeAfter.map((b, i) => <BeforeAfter key={i} before={b.before} after={b.after} caption={b.caption} lang={lang} />)}
            </div>
          </div>
        </section>
      )}

      {/* Prise de rendez-vous */}
      {appts && !(d && servicesInOffer(content)) && (
        <section id="prestations" className="s-section s-rdv">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("Sur rendez-vous")}</p>
              <h2 className="s-display s-h2">{T(servicesTitle(content))}</h2>
            </div>
            <ul className="s-rdv-list" data-r>
              {appts.services.map((sv, i) => (
                <li key={i}><span className="s-display">{sv.name}</span><small>{sv.minutes} min</small><b>{sv.price}</b></li>
              ))}
            </ul>
            <div className="s-order-cta" data-r><a href="#rendez-vous" className="s-btn">{T("Prendre rendez-vous")}</a></div>
          </div>
        </section>
      )}

      {/* Agenda en ligne : créneaux et places restantes */}
      {sessions && (
        <section id="agenda" className="s-section s-sessions">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("Réservation en ligne")}</p>
              <h2 className="s-display s-h2">{sessions.title.trim() || T("Réservez votre créneau")}</h2>
            </div>
            <SessionAgenda slug={slug} brand={brand.name} sessions={sessions} lang={lang} />
          </div>
        </section>
      )}

      {/* Événements et soirées */}
      {events.length > 0 && (
        <section id="evenements" className="s-section s-events">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("À l'agenda")}</p>
              <h2 className="s-display s-h2">{T("Nos soirées et événements")}</h2>
            </div>
            <div className="s-event-list">
              {events.map((ev, i) => {
                const d = new Date(`${ev.date}T12:00:00Z`);
                return (
                  <article key={ev.id} className="s-event" data-r style={{ "--d": `${i * 90}ms` } as CSSProperties}>
                    <div className="s-event-date" aria-label={dateLong(ev.date)}>
                      <small>{new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" }).format(d).replace(".", "")}</small>
                      <b className="s-display">{d.getUTCDate()}</b>
                      <small>{new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" }).format(d).replace(".", "")}</small>
                    </div>
                    <div className="s-event-body">
                      <h3 className="s-display">{ev.title}</h3>
                      <p className="s-event-meta">{ev.time.replace(":", "h")}{ev.price ? ` · ${ev.price}` : ""}{ev.seats ? <> · <span data-seats={ev.id}>{T("Places limitées")}</span></> : null}</p>
                      {ev.description && <p className="s-event-desc">{ev.description}</p>}
                    </div>
                    <a href={`#evenement-${ev.id}`} className="s-btn s-btn-sm">{T("Réserver ma place")}</a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Mini-boutique */}
      {shop && shopItems.length > 0 && (
        <section id="la-boutique" className="s-section s-shop">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{shop.delivery ? T("Retrait ou livraison") : T("À retirer sur place")}</p>
              <h2 className="s-display s-h2">{T("La boutique")}</h2>
            </div>
            <div className="s-shop-grid">
              {shop.products.map((p, i) => priceCents(p.price) ? (
                <article key={i} className="s-product" data-r style={{ "--d": `${(i % 3) * 90}ms` } as CSSProperties}>
                  {p.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.photo} {...responsive(p.photo, "(max-width: 700px) 100vw, 33vw")} alt={p.name} loading="lazy" referrerPolicy="no-referrer" />
                  ) : <div className="s-product-ph" aria-hidden>{p.name.slice(0, 1)}</div>}
                  <div className="s-product-body">
                    <h3 className="s-display">{p.name}</h3>
                    {p.description && <p>{p.description}</p>}
                    <div className="s-product-foot"><b>{p.price}</b><AddToBasket itemKey={`p-${i}`} label={T("Ajouter")} /></div>
                  </div>
                </article>
              ) : null)}
            </div>
          </div>
        </section>
      )}

      {/* Carte de fidélité */}
      {loyalty && slug && (
        <section className="s-section s-loyal">
          <div className="s-wrap">
            <div className="s-loyal-card" data-r>
              <div>
                <p className="s-eyebrow">{T("Carte de fidélité")}</p>
                <h2 className="s-display s-h2">{loyalty.reward}</h2>
                <p className="s-loyal-text">{lang !== "fr" ? `On your ${loyalty.goal}th visit. ` : `À votre ${loyalty.goal}e visite. `}{T("Votre carte reste sur votre téléphone. Un tampon à chaque visite, avec le code donné en caisse.")}</p>
              </div>
              <div className="s-loyal-dots" aria-hidden>{Array.from({ length: loyalty.goal }, (_, k) => <i key={k} className={k < 3 ? "on" : ""} />)}</div>
              <a href={`/s/${slug}/fidelite`} className="s-btn">{T("Ouvrir ma carte")}</a>
            </div>
          </div>
        </section>
      )}

      {/* Offres d'emploi */}
      {jobs && (
        <section id="recrutement" className="s-section s-jobs">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("On recrute")}</p>
              <h2 className="s-display s-h2">{T("Rejoignez l'équipe")}</h2>
            </div>
            <div className="s-job-list">
              {jobs.map((j, i) => (
                <article key={i} className="s-job" data-r>
                  <div>
                    <h3 className="s-display">{j.title}{j.kind && <small>{j.kind}</small>}</h3>
                    {j.text && <p>{j.text}</p>}
                  </div>
                  <a href={`#postuler-${i}`} className="s-btn s-btn-sm">{T("Postuler")}</a>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter / SMS */}
      {newsletter && (
        <section className="s-section s-news">
          <div className="s-wrap">
            <div className="s-news-card" data-r>
              <div>
                <p className="s-eyebrow">{T("Restez informé")}</p>
                <h2 className="s-display s-h2">{T("Nos nouvelles, en avant-première")}</h2>
                <p className="s-news-text">{T("Nouveaux plats, soirées, offres réservées aux habitués. Rarement, jamais trop.")}</p>
              </div>
              <NewsletterForm slug={slug} brand={brand.name} perk={newsletter.perk} lang={lang} />
            </div>
          </div>
        </section>
      )}

      {/* Séjour (gîte, chambres d'hôtes) */}
      {stay && (
        <section id="sejour" className="s-section s-surface">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("Voir les disponibilités")}</p>
              <h2 className="s-display s-h2">{T("Séjourner chez nous")}</h2>
              {stay.text && <p className="s-lead">{stay.text}</p>}
            </div>
            <div className="s-plan-grid">
              {(stay.rooms.length ? stay.rooms : [{ name: "", price: "", guests: 2 }]).map((r, i) => (
                <article key={i} className="s-plan" data-r style={{ "--d": `${(i % 3) * 90}ms` } as CSSProperties}>
                  {r.name && <h3 className="s-display">{r.name}</h3>}
                  {r.price && <p className="s-plan-price"><b>{r.price}</b> {T("par nuit")}</p>}
                  <p className="s-plan-text">{r.guests} {lang !== "fr" ? "guests" : r.guests > 1 ? "personnes" : "personne"}</p>
                  <a href={`#demande-sejour${r.name ? `:${r.name}` : ""}`} className="s-btn s-btn-sm">{T("Réserver")}</a>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Gâteaux sur commande */}
      {cakes && (
        <section id="gateaux" className="s-section">
          <div className="s-wrap">
            <div className="s-news-card" data-r>
              <div>
                <p className="s-eyebrow">{T("Gâteaux sur commande")}</p>
                <h2 className="s-display s-h2">{cakes.text || (lang !== "fr" ? "Made for your celebrations" : "Pour toutes vos fêtes")}</h2>
                {cakes.sizes.length > 0 && <ul className="s-ask-list">{cakes.sizes.map((z) => <li key={z.label}><span>{z.label}</span>{z.price && <b>{z.price}</b>}</li>)}</ul>}
                {cakes.flavors.length > 0 && <p className="s-news-text">{cakes.flavors.join(" · ")}</p>}
              </div>
              <div className="s-ask-side">
                <a href="#demande-gateau" className="s-btn">{T("Commander mon gâteau")}</a>
                {cakes.leadDays > 0 && <small>{lang !== "fr" ? `Order ${cakes.leadDays} day${cakes.leadDays > 1 ? "s" : ""} ahead` : `À commander ${cakes.leadDays} jour${cakes.leadDays > 1 ? "s" : ""} à l'avance`}</small>}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Abonnements */}
      {plans && (
        <section id="abonnements" className="s-section s-surface">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <h2 className="s-display s-h2">{T("Nos abonnements")}</h2>
            </div>
            <div className="s-plan-grid">
              {plans.map((pl, i) => (
                <article key={i} className="s-plan" data-r style={{ "--d": `${(i % 3) * 90}ms` } as CSSProperties}>
                  <h3 className="s-display">{pl.name}</h3>
                  <p className="s-plan-price"><b>{pl.price}</b> {pl.rhythm}</p>
                  {pl.text && <p className="s-plan-text">{pl.text}</p>}
                  <a href={`#demande-abonnement:${pl.name} · ${pl.price} ${pl.rhythm}`} className="s-btn s-btn-sm">{T("Je m'abonne")}</a>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Groupes et devis */}
      {(groups || quote || business) && (
        <section className="s-section">
          <div className="s-wrap s-ask-grid">
            {business && (
              <div className="s-news-card s-ask-card" id="entreprises" data-r>
                <div>
                  <p className="s-eyebrow">{T("Pour les entreprises")}</p>
                  <h2 className="s-display s-h2">{T("Plateaux repas, buffets, petits-déjeuners")}</h2>
                  <p className="s-news-text">{business.text || T("Réunions, séminaires, fêtes d'équipe : commandez en ligne, facture au nom de votre entreprise.")}</p>
                </div>
                <a href="#demande-entreprise" className="s-btn">{T("Commander pour mon équipe")}</a>
              </div>
            )}
            {groups && (
              <div className="s-news-card s-ask-card" id="groupes" data-r>
                <div>
                  <p className="s-eyebrow">{lang !== "fr" ? `From ${groups.min} guests` : `À partir de ${groups.min} personnes`}</p>
                  <h2 className="s-display s-h2">{T("Privatisation et groupes")}</h2>
                  {groups.text && <p className="s-news-text">{groups.text}</p>}
                </div>
                <a href="#demande-groupe" className="s-btn">{T("Demander un devis")}</a>
              </div>
            )}
            {quote && (
              <div className="s-news-card s-ask-card" id="devis" data-r>
                <div>
                  <p className="s-eyebrow">{T("Votre projet")}</p>
                  <h2 className="s-display s-h2">{T("Demander un devis")}</h2>
                  {quote.services.length > 0 && <p className="s-news-text">{quote.services.join(" · ")}</p>}
                  {quote.zone && <p className="s-news-text">{quote.zone}</p>}
                </div>
                <a href="#demande-devis" className="s-btn">{T("Demander un devis")}</a>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Roue de la chance */}
      {wheel && (
        <section id="jeu" className="s-section s-surface">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <p className="s-eyebrow">{T("Tentez votre chance")}</p>
              <h2 className="s-display s-h2">{lang !== "fr" ? "One spin, one gift" : "Un tour, un cadeau"}</h2>
            </div>
            <div data-r><WheelGame slug={slug} brand={brand.name} prizes={wheel} lang={lang} /></div>
          </div>
        </section>
      )}

      {/* Cadeau d'anniversaire */}
      {birthday && (
        <section className="s-section s-news">
          <div className="s-wrap">
            <div className="s-news-card" data-r>
              <div>
                <p className="s-eyebrow">🎂</p>
                <h2 className="s-display s-h2">{T("Un cadeau pour votre anniversaire")}</h2>
                <p className="s-news-text">{birthday.offer ? `${birthday.offer}.` : ""} {lang !== "fr" ? "Leave your birthday (day and month only), we'll take care of the rest." : "Laissez le jour et le mois (jamais l'année), on s'occupe du reste."}</p>
              </div>
              <BirthdayForm slug={slug} brand={brand.name} lang={lang} />
            </div>
          </div>
        </section>
      )}

      {/* Boîte à idées */}
      {ideas && (
        <section id="idees" className="s-section s-news">
          <div className="s-wrap">
            <div className="s-news-card" data-r>
              <div>
                <p className="s-eyebrow">{T("Votre avis compte")}</p>
                <h2 className="s-display s-h2">{T("La boîte à idées")}</h2>
                <p className="s-news-text">{T("Dites-nous ce qui vous ferait plaisir. C'est anonyme, et on lit tout.")}</p>
              </div>
              <IdeasBox slug={slug} question={ideas.question} choices={ideas.choices} lang={lang} />
            </div>
          </div>
        </section>
      )}

      {/* Actualités */}
      {news.length > 0 && (
        <section id="actualites" className="s-section">
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <h2 className="s-display s-h2">{T("Actualités")}</h2>
            </div>
            <div className="s-news-list">
              {news.map((a, i) => (
                <details key={a.id} className="s-article" data-r style={{ "--d": `${(i % 3) * 90}ms` } as CSSProperties}>
                  <summary>
                    <small>{dateLong(a.date)}</small>
                    <span className="s-display">{a.title}</span>
                    <em>{a.text.split(/\n+/)[0].slice(0, 160)}{a.text.length > 160 ? "…" : ""}</em>
                  </summary>
                  {a.text.split(/\n+/).filter((l) => l.trim()).map((l, k) => <p key={k}>{l}</p>)}
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Questions fréquentes */}
      {faq.length > 0 && (
        <section className="s-section s-faq" aria-label={T("Questions fréquentes")}>
          <div className="s-wrap">
            <div className="s-head" data-r>
              {ornament}
              <h2 className="s-display s-h2">{T("Questions fréquentes")}</h2>
            </div>
            <div className="s-faq-list" data-r>
              {faq.map((f, i) => (
                <details key={i} className="s-faq-item">
                  <summary className="s-display">{f.q}<span aria-hidden>+</span></summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Infos pratiques */}
      {d && hasInfos && <Visit c={d}>{mapEmbed && <div className="s-map"><span>{contact.address}</span><iframe src={mapEmbed} title={`Plan d'accès : ${brand.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>}</Visit>}
      {!d && hasInfos && (
        <section id="infos" className="s-section">
          <div className="s-wrap">
            <div className="s-head s-head-left" data-r>
              <p className="s-eyebrow">{T("Infos pratiques")}</p>
              <h2 className="s-display s-h2">{T("Venir nous voir")}</h2>
            </div>
            <div className="s-infos" data-r>
              {hours.length > 0 && (
                <div className="s-info">
                  <h3 className="s-info-title">{T("Horaires")}</h3>
                  <OpenBadge hours={hours} lang={lang} special={specialHours} />
                  <dl>
                    {hours.map((h, i) => (
                      <div key={i} className={`s-hours-row${isTodayRow(h.days) ? " is-today" : ""}`}>
                        <dt>{isTodayRow(h.days) && <i className="s-today-dot" aria-label={T("Aujourd'hui")} />}{h.days}</dt>
                        <dd className={/ferm/i.test(h.time) ? "closed" : ""}>{h.time}</dd>
                      </div>
                    ))}
                  </dl>
                  {specialHours.length > 0 && (
                    <div className="s-holidays">
                      <h4>{T("Horaires des fêtes")}</h4>
                      <dl>
                        {specialHours.map((h) => (
                          <div key={h.date} className="s-hours-row">
                            <dt><span className="s-hol-day">{holidayLabel(h.date)}</span>{h.label && <small>{h.label}</small>}</dt>
                            <dd className={/ferm|closed/i.test(h.time) ? "closed" : ""}>{lang !== "fr" && /^ferm/i.test(h.time.trim()) ? "Closed" : h.time}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>
              )}
              {contact.address && (
                <div className="s-info">
                  <h3 className="s-info-title">{T("Adresse")}</h3>
                  <p className="s-info-big s-display">{contact.address}</p>
                  {mapsHref && <a href={mapsHref} target="_blank" rel="noreferrer" className="s-link">{T("Itinéraire")}</a>}
                </div>
              )}
              {(contact.phone || contact.email || whatsapp) && (
                <div className="s-info">
                  <h3 className="s-info-title">{T("Contact")}</h3>
                  {contact.phone && <a href={phoneHref} className="s-info-big s-display s-nowrap">{phoneShown}</a>}
                  {contact.email && <a href={`mailto:${contact.email}`} className="s-info-mail">{contact.email}</a>}
                  {whatsapp && (
                    <a href={whatsapp} target="_blank" rel="noreferrer" className="s-wa">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" /></svg>
                      {T("Écrire sur WhatsApp")}
                    </a>
                  )}
                </div>
              )}
            </div>
            {practical && (
              <div className="s-practical" data-r>
                <h3 className="s-info-title">{T("Services et accès")}</h3>
                {practical.items.length > 0 && (
                  <ul className="s-chips">{practical.items.map((it) => <li key={it}><i aria-hidden>✓</i>{T(it)}</li>)}</ul>
                )}
                {practical.access.trim() && <p className="s-access">{practical.access}</p>}
              </div>
            )}
            {mapEmbed && (
              <div className="s-map" data-r>
                <span>{contact.address}</span>
                <iframe src={mapEmbed} title={`Plan d'accès : ${brand.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Invitation finale */}
      <section className="s-band">
        <div className="s-wrap s-band-inner" data-r>
          {ornament}
          <h2 className="s-display s-h2">{closing.title}</h2>
          {/* Réservation en ligne activée : la phrase de fin ne dit plus « par téléphone » seulement. */}
          {closing.text && <p>{content.appointments?.enabled || content.booking?.enabled ? closing.text.replace(/((?:réserv|rendez-vous)[^.!?]{0,20}?) par téléphone/i, "$1 en ligne ou par téléphone") : closing.text}</p>}
          {ctaLabel && <a href={ctaHref} className="s-btn s-btn-inv">{ctaLabel}</a>}
          {gift && <a href="#cadeau" className="s-link s-gift-link">{T("Offrir une carte cadeau")}</a>}
          {slug && <ShareButton brand={brand.name} lang={lang} className="s-link s-gift-link s-share" />}
        </div>
      </section>

      <footer className="s-footer">
        <div className="s-wrap">
          {!d && <p className="s-wordmark s-display">{brand.name}</p>}
          <div className="s-footer-row">
            <span>{brand.tagline}</span>
            <span>{contact.address}{contact.address && phoneShown ? " · " : ""}{phoneShown && <span className="s-nowrap">{phoneShown}</span>}</span>
          </div>
          {(instagram || facebook || whatsapp) && (
            <div className="s-social">
              {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className="s-link">WhatsApp</a>}
              {instagram && <a href={instagram} target="_blank" rel="noreferrer" className="s-link">Instagram</a>}
              {facebook && <a href={facebook} target="_blank" rel="noreferrer" className="s-link">Facebook</a>}
            </div>
          )}
          {/* Jury-500 n°164 */}
          <p className="s-copy">© {todayParis.slice(0, 4)} {brand.name}</p>
          {slug && (
            <p className="s-legal-links">
              {payOnline && <a href={`/s/${slug}/payer`}>{content.payTable?.enabled ? T("Payer l'addition") : T("Laisser un pourboire")}</a>}
              <a href={legalHref ?? `/s/${slug}/mentions-legales`}>{T("Mentions légales")}</a>
            </p>
          )}
          {credit && (
            <p className="s-credit">
              <a href={`https://siteclic.vercel.app/?ref=${encodeURIComponent(slug ?? "site")}`} target="_blank" rel="noopener">
                <span className="s-credit-mark" aria-hidden="true">✦</span> {T("Site créé avec SiteClic")} <span className="s-credit-cta">· {T("Créez le vôtre")} →</span>
              </a>
            </p>
          )}
        </div>
      </footer>

      {/* Barre d'action sur téléphone */}
      {(dockMain || phoneHref || mapsHref) && (
        <div className="s-dock">
          {dockMain && <a href={dockMain.href} className="s-dock-main">{T(dockMain.label)}</a>}
          {phoneHref && <a href={phoneHref} className={dockMain ? "" : "s-dock-main"}>{T("Appeler")}</a>}
          {mapsHref && <a href={mapsHref} target="_blank" rel="noreferrer">{T("Itinéraire")}</a>}
        </div>
      )}

      <SiteMotion />
      <BackCloses />
      <BackToTop label={T("Retour en haut")} />
      <VisitBeacon slug={slug} />
      {ordering && <OrderDialog slug={slug} brand={brand.name} items={menuItems} online={orderOnline} lang={lang} />}
      {pizza && <PizzaStudio slug={slug} brand={brand.name} settings={pizza} online={Boolean(ordering && orderOnline)} lang={lang} />}
      {compose && <ComposeStudio slug={slug} brand={brand.name} settings={compose} online={Boolean(content.order?.enabled && orderOnline)} lang={lang} />}
      {shop && shopItems.length > 0 && <OrderDialog slug={slug} brand={brand.name} items={shopItems} online={Boolean(shop.account)} lang={lang} shop={{ delivery: shop.delivery, deliveryNote: shop.deliveryNote }} />}
      {events.length > 0 && <><EventSeats slug={slug} events={events} lang={lang} /><EventDialog slug={slug} brand={brand.name} events={events} lang={lang} /></>}
      {jobs && <JobDialog slug={slug} brand={brand.name} jobs={jobs} lang={lang} />}
      {appts && <AppointmentDialog slug={slug} brand={brand.name} appts={appts} lang={lang} hours={content.hours} special={content.specialHours} />}
      {asking && <RequestDialog slug={slug} brand={brand.name} content={content} lang={lang} />}
      {gift && <GiftDialog slug={slug} brand={brand.name} amounts={gift.amounts} lang={lang} />}
      {(content.assistant?.enabled || booking) && (
        <AssistantWidget demo={!slug && !siteId} slug={slug} siteId={siteId} brand={brand.name} booking={booking} special={Boolean(special)}
          launcher={content.assistant?.enabled ?? false} voiceKind={content.assistant?.voice ?? "femme"} lang={lang} />
      )}
      {booking && <BookingDialog demo={!slug && !siteId} slug={slug} brand={brand.name} phone={phoneShown} phoneHref={phoneHref}
        floor={siteFloor(content)} guarantee={payRule(content, !slug)} fullDay={content.waitlist?.fullDay || ""} lang={lang} reminders={Boolean(content.reminders?.enabled)}
        hours={{ hours: content.hours, specialHours: content.specialHours, notice: content.notice, booking: content.booking }} />}
    </div>
  );
}

/** Lien WhatsApp à partir d'un numéro français (06…, +33 6…) ou international. */
function whatsappUrl(raw: string | undefined, brand: string, lang: Lang) {
  let n = (raw ?? "").replace(/[^\d+]/g, "");
  if (!n) return null;
  if (n.startsWith("+")) n = n.slice(1);
  else if (n.startsWith("00")) n = n.slice(2);
  else if (/^0[1-9]\d{8}$/.test(n)) n = `33${n.slice(1)}`;
  if (!/^\d{8,15}$/.test(n)) return null;
  const hello = lang !== "fr" ? `Hello ${brand}, ` : `Bonjour ${brand}, `;
  return `https://wa.me/${n}?text=${encodeURIComponent(hello)}`;
}

function dayLabel(iso: string) {
  try {
    return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date(iso));
  } catch {
    return "";
  }
}

function shortTitle(s: string) {
  return s.length > 22 ? "Notre offre" : s;
}
function linkLabel(title: string) {
  const s = shortTitle(title);
  return `Voir ${s.charAt(0).toLowerCase()}${s.slice(1)}`;
}

const SITE_CSS = `
.site{container-type:inline-size;--pad:clamp(22px,5.5cqi,72px);position:relative;min-height:100%;-webkit-font-smoothing:antialiased;line-height:1.6;font-size:16px;overflow-x:clip}
.site *{box-sizing:border-box}
.site a{color:inherit;text-decoration:none}
.site img{display:block}
.site .s-wrap{max-width:1240px;margin:0 auto;padding:0 var(--pad)}
.site .s-display{font-family:var(--display),Georgia,serif;font-weight:var(--dw);letter-spacing:var(--dt);line-height:1.04}
.site .s-eyebrow{font-size:11.5px;letter-spacing:.24em;text-transform:uppercase;color:var(--accent);font-weight:600;margin:0 0 22px}

/* Boutons et liens */
.site .s-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;border-radius:var(--btn-radius);background:var(--btn-bg,var(--accent));color:var(--on-accent);font-weight:600;padding:16px 28px;font-size:15px;transition:transform .25s,filter .25s,background .25s,color .25s;white-space:nowrap;border:1px solid var(--accent)}
.site.is-caps .s-btn{text-transform:uppercase;letter-spacing:.16em;font-size:12px;padding:18px 30px}
.site .s-btn:hover{transform:translateY(-1px);filter:brightness(1.07)}
.site .s-btn-sm{padding:10px 18px;font-size:13px}
.site.is-caps .s-btn-sm{padding:11px 18px;font-size:10.5px}
.site .s-btn-line{background:transparent;color:var(--ink);border-color:color-mix(in srgb,var(--ink) 35%,transparent)}
.site .s-btn-line:hover{background:var(--ink);color:var(--bg);filter:none}
.site .s-btn-inv{background:var(--on-band);color:var(--band);border-color:var(--on-band)}
.site .s-link{display:inline-flex;align-items:center;gap:10px;font-weight:600;font-size:15px;border-bottom:1px solid color-mix(in srgb,var(--ink) 35%,transparent);padding-bottom:4px;transition:border-color .25s,color .25s}
.site .s-link::after{content:"→";transition:transform .25s}
.site .s-link:hover{border-color:var(--accent);color:var(--accent)}
.site .s-link:hover::after{transform:translateX(3px)}
.site.is-caps .s-link{text-transform:uppercase;letter-spacing:.16em;font-size:12px}

/* Ornement façon carte de restaurant */
.site .s-orn{display:flex;align-items:center;gap:12px;color:var(--accent);margin:0 0 26px}
.site .s-orn i{display:block;width:44px;height:1px;background:currentColor;opacity:.7}
.site .s-orn b{display:block;width:7px;height:7px;transform:rotate(45deg);border:1px solid currentColor}
.site.is-center .s-hero .s-orn,.site .s-head .s-orn,.site .s-band .s-orn{justify-content:center}

/* Navigation */
.site .s-nav{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:28px;padding:18px var(--pad);background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid color-mix(in srgb,var(--line) 70%,transparent)}
.site .s-brand{font-family:var(--display),serif;font-weight:var(--dw);font-size:23px;letter-spacing:var(--dt);line-height:1.1;margin-right:auto}
.site .s-links{display:none;gap:32px;font-size:14px;color:var(--muted)}
.site .s-links a{transition:color .2s}
.site .s-links a:hover{color:var(--ink)}
.site .s-nav .s-btn{display:none}
@container (min-width:860px){.site .s-links{display:flex}.site .s-nav .s-btn{display:inline-flex}}
.site.has-photo .s-nav{position:absolute;left:0;right:0;background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none;border-bottom-color:rgba(255,255,255,.18);color:#fff}
.site.has-photo .s-nav .s-links{color:rgba(255,255,255,.8)}
.site.has-photo .s-nav .s-btn-line{color:#fff;border-color:rgba(255,255,255,.5)}

/* Accueil sans photo : typographique */
.site .s-hero{padding:clamp(72px,12cqi,168px) 0 clamp(64px,9cqi,128px);position:relative}
.site .s-h1{font-size:clamp(46px,9.6cqi,138px);margin:0;text-wrap:balance}
.site.is-center .s-hero{text-align:center}
.site.is-center .s-hero .s-h1{max-width:15ch;margin:0 auto}
.site.is-left .s-hero .s-h1{max-width:13ch}
.site .s-lead{font-size:clamp(17px,1.55cqi,20px);color:var(--muted);max-width:52ch;margin:0;line-height:1.65}
.site .s-hero-foot{display:flex;flex-direction:column;gap:32px;margin-top:clamp(32px,4.5cqi,56px)}
.site.is-center .s-hero .s-hero-foot{align-items:center}
.site .s-actions{display:flex;flex-wrap:wrap;align-items:center;gap:28px}
.site.is-center .s-hero .s-actions{justify-content:center}
@container (min-width:900px){
  .site.is-left .s-hero .s-hero-foot{flex-direction:row;align-items:flex-end;justify-content:space-between;gap:64px;border-top:1px solid var(--line);padding-top:36px}
}

/* Accueil avec photo : pleine largeur */
.site .s-hero-photo{position:relative;min-height:max(600px,min(62cqi,900px));display:flex;align-items:flex-end;color:#fff;overflow:hidden}
.site .s-hero-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.02);animation:s-zoom 1.6s cubic-bezier(.2,.7,.2,1) both}
.site .s-hero-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45) 0%,rgba(0,0,0,0) 26%,rgba(0,0,0,.05) 45%,rgba(0,0,0,.72) 100%)}
.site .s-hero-photo-inner{position:relative;width:100%;padding-top:140px;padding-bottom:clamp(40px,6cqi,80px)}
.site .s-hero-photo .s-h1{max-width:14ch;color:#fff}
.site .s-hero-photo .s-lead{color:rgba(255,255,255,.82)}
.site .s-on-photo{color:rgba(255,255,255,.85)}
.site .s-hero-photo .s-hero-foot{margin-top:28px}
@container (min-width:900px){.site .s-hero-photo .s-hero-foot{flex-direction:row;align-items:flex-end;justify-content:space-between;gap:64px}}
@keyframes s-zoom{from{transform:scale(1.08);opacity:.6}to{transform:scale(1.02);opacity:1}}

/* Bandeau infos */
.site .s-strip{border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.site .s-strip-grid{display:grid}
@container (min-width:760px){.site .s-strip-grid{grid-template-columns:repeat(3,1fr)}}
.site .s-strip-item{display:flex;flex-direction:column;gap:6px;padding:22px 0;font-size:15px;border-bottom:1px solid var(--line);transition:color .2s}
.site .s-strip-item:last-child{border-bottom:0}
.site .s-open{display:inline-flex;align-items:center;gap:8px;width:fit-content;font-weight:600;font-size:13px;letter-spacing:0;text-transform:none;padding:5px 11px 5px 9px;border-radius:999px;background:color-mix(in srgb,var(--ink) 7%,transparent)}
.site .s-faq-list{max-width:820px;margin:0 auto;border-top:1px solid var(--line)}
.site .s-faq-item{border-bottom:1px solid var(--line)}
.site .s-faq-item summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:20px;padding:22px 0;font-size:clamp(19px,2.4cqi,24px);line-height:1.25}
.site .s-faq-item summary::-webkit-details-marker{display:none}
.site .s-faq-item summary span{color:var(--accent);font-size:26px;font-weight:300;transition:transform .3s;flex-shrink:0}
.site .s-faq-item[open] summary span{transform:rotate(45deg)}
.site .s-faq-item p{margin:0 0 24px;color:var(--muted);max-width:680px}
.site .s-cal{display:flex;flex-direction:column;gap:10px;margin:18px 0 6px;padding:14px 16px;border:1px solid var(--line);border-radius:calc(var(--radius) * .6)}
.site .s-cal>span{font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);font-weight:600}
.site .s-cal>div{display:flex;flex-wrap:wrap;gap:8px}
.site .s-info .s-open{margin:-4px 0 14px}
.site .s-wa{display:inline-flex;align-items:center;gap:8px;margin-top:12px;font-weight:600;font-size:15px}
.site .s-wa svg{width:18px;height:18px}
.site .s-open i{width:8px;height:8px;border-radius:50%;background:#9a9a9a}
.site .s-open.is-open i{background:#2fb36b;box-shadow:0 0 0 4px rgba(47,179,107,.18);animation:s-pulse 2.4s ease-in-out infinite}
.site .s-open.is-soon i{background:#e0a21b;box-shadow:0 0 0 4px rgba(224,162,27,.18)}
@keyframes s-pulse{50%{box-shadow:0 0 0 7px rgba(47,179,107,0)}}
@media (prefers-reduced-motion:reduce){.site .s-open.is-open i{animation:none}}
.site .s-strip-item:hover{color:var(--accent)}
.site .s-strip-item span{font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);font-weight:600}
@container (min-width:760px){.site .s-strip-item{padding:26px 28px;border-bottom:0;border-left:1px solid var(--line)}.site .s-strip-item:first-child{border-left:0;padding-left:0}}

/* Sections */
.site .s-section{padding:clamp(88px,11cqi,160px) 0}
.site .s-surface{background:var(--surface)}
.site .s-h2{font-size:clamp(38px,5.6cqi,76px);margin:0;text-wrap:balance}
.site .s-head{max-width:760px;margin:0 auto clamp(48px,6cqi,80px);text-align:center}
.site .s-head .s-lead{margin:22px auto 0}
.site .s-head-left{text-align:left;margin-left:0}

/* La maison */
.site .s-about{display:grid;gap:40px}
@container (min-width:900px){.site .s-about{grid-template-columns:.9fr 1.1fr;gap:clamp(56px,8cqi,120px);align-items:start}.site .s-about-head{position:sticky;top:110px}}
.site .s-about-img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:var(--radius);margin-top:40px}
.site .s-prose p{font-size:clamp(16.5px,1.4cqi,18px);margin:0 0 22px;max-width:58ch;color:var(--muted)}
.site .s-prose .s-lede{font-size:clamp(25px,2.7cqi,36px);line-height:1.3;color:var(--ink);margin-bottom:36px;letter-spacing:calc(var(--dt) / 2);max-width:none}

/* Valeurs */
.site .s-values{border-top:1px solid var(--line);padding-bottom:clamp(56px,8cqi,112px)}
.site .s-marquee{overflow:hidden;border-bottom:1px solid var(--line);padding:clamp(22px,3cqi,34px) 0;mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.site .s-marquee-track{display:flex;width:max-content;animation:s-marquee 38s linear infinite}
.site .s-marquee-track>span{display:flex}
.site .s-marquee .s-display{font-size:clamp(30px,4.4cqi,58px);white-space:nowrap;padding-right:.6em;font-style:italic;display:inline-flex;align-items:center;gap:.6em}
.site .s-marquee em{font-style:normal;font-size:.4em;color:var(--accent)}
@keyframes s-marquee{to{transform:translateX(-50%)}}
.site .s-values-list{display:grid;gap:0;margin-top:clamp(32px,5cqi,64px)}
@container (min-width:860px){.site .s-values-list{grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:48px}}
.site .s-value{padding:26px 0;border-bottom:1px solid var(--line)}
@container (min-width:860px){.site .s-value{border-bottom:0;border-top:1px solid var(--ink);padding:28px 0 0}}
.site .s-value h3{font-size:clamp(23px,2.2cqi,28px);margin:0 0 10px}
.site .s-value p{color:var(--muted);margin:0;max-width:40ch}

/* Galerie */
.site .s-film{padding:0 0 clamp(72px,9cqi,140px)}
.site .s-film .s-wrap{max-width:1240px}
.site .s-film-eyebrow{margin-bottom:18px}
.site .s-film-frame{position:relative;overflow:hidden;border-radius:var(--radius);background:#0b0b0b;aspect-ratio:4/5;isolation:isolate}
@container (min-width:700px){.site .s-film-frame{aspect-ratio:16/9}}
.site .s-film-frame video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.site .s-film-sound{position:absolute;right:14px;bottom:14px;width:44px;height:44px;border-radius:999px;display:grid;place-items:center;color:#fff;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.25);backdrop-filter:blur(8px);cursor:pointer}
.site .s-af-slide{position:absolute;inset:0;opacity:0;transition:opacity 1.1s ease}
.site .s-af-slide.on{opacity:1;z-index:1}
.site .s-af-slide img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.04);transition:transform 6s linear}
.site .s-af-slide.on img{transform:scale(1.16) translate(-1.5%,-1%)}
.site .s-af-slide:nth-child(even).on img{transform:scale(1.16) translate(1.5%,1%)}
.site .s-af-slide.plain{background:radial-gradient(120% 90% at 20% 10%,color-mix(in srgb,var(--accent) 45%,#111),#0b0b0b 70%)}
.site .s-af-slide.plain:nth-child(even){background:radial-gradient(110% 90% at 85% 85%,color-mix(in srgb,var(--accent) 40%,#111),#0b0b0b 70%)}
.site .s-af-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,rgba(0,0,0,0) 30%,rgba(0,0,0,.15) 55%,rgba(0,0,0,.72) 100%)}
.site .s-af-slide.end .s-af-shade{background:rgba(0,0,0,.62)}
.site .s-af-cap{position:absolute;left:clamp(18px,4cqi,48px);right:clamp(18px,4cqi,48px);bottom:clamp(22px,5cqi,56px);margin:0;color:#fff;font-size:clamp(26px,5.2cqi,64px);line-height:1.02;letter-spacing:var(--dt);font-weight:var(--dw);max-width:18ch;opacity:0;transform:translateY(18px);transition:opacity .8s ease .35s,transform .9s cubic-bezier(.2,.7,.2,1) .35s;text-wrap:balance}
.site .s-af-slide.on .s-af-cap{opacity:1;transform:none}
.site .s-af-end{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:10px;color:#fff;padding:24px}
.site .s-af-end p{margin:0;font-size:clamp(34px,7cqi,92px);line-height:1;letter-spacing:var(--dt);font-weight:var(--dw);opacity:0;transform:scale(.94);transition:opacity 1s ease .3s,transform 1.4s cubic-bezier(.2,.7,.2,1) .3s}
.site .s-af-end span{font-size:12px;letter-spacing:.24em;text-transform:uppercase;opacity:0;transition:opacity 1s ease .9s}
.site .s-af-slide.on .s-af-end p{opacity:1;transform:none}
.site .s-af-slide.on .s-af-end span{opacity:.8}
.site .s-af-bars{position:absolute;z-index:2;left:14px;right:14px;top:14px;display:flex;gap:6px}
.site .s-af-bars i{flex:1;height:2px;border-radius:2px;background:rgba(255,255,255,.3);overflow:hidden;position:relative}
.site .s-af-bars i::after{content:"";position:absolute;inset:0;background:#fff;transform-origin:left;transform:scaleX(0)}
.site .s-af-bars i.done::after{transform:scaleX(1)}
.site .s-af-bars i.run::after{animation:s-af-run var(--af-d,4.2s) linear forwards}
.site .s-af-slide video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.02);transition:transform 6s ease-out}
.site .s-af-slide.on video{transform:scale(1.08)}
@keyframes s-af-run{to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.site .s-af-slide img,.site .s-af-slide.on img{transition:none;transform:none}}
.site .s-gallery{padding:0 var(--pad) clamp(88px,11cqi,160px)}
.site .s-gallery-grid{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 calc(var(--pad) * -1);padding:0 var(--pad);scrollbar-width:none}
.site .s-gallery-grid::-webkit-scrollbar{display:none}
.site .s-gallery-grid img{flex:0 0 78%;aspect-ratio:4/5;object-fit:cover;border-radius:var(--radius);scroll-snap-align:center}
@container (min-width:860px){
  .site .s-gallery-grid{display:grid;max-width:1240px;margin:0 auto;padding:0;overflow:visible;grid-template-columns:repeat(4,1fr);grid-auto-rows:clamp(180px,20cqi,300px);gap:16px}
  .site .s-gallery-grid img{width:100%;height:100%;aspect-ratio:auto}
  .site .s-gallery-grid img:first-child{grid-column:span 2;grid-row:span 2}
  .site .s-gallery-grid.n1{grid-template-columns:1fr}.site .s-gallery-grid.n1 img{grid-column:auto;grid-row:span 2}
  .site .s-gallery-grid.n2{grid-template-columns:1.4fr 1fr}.site .s-gallery-grid.n2 img{grid-column:auto;grid-row:span 2}
  .site .s-gallery-grid.n3 img:first-child{grid-column:span 2}.site .s-gallery-grid.n3 img:not(:first-child){grid-column:span 2}
  .site .s-gallery-grid.n4 img:last-child{grid-column:span 2}
  .site .s-gallery-grid.n6 img:nth-child(6){grid-column:span 2}
}

/* Carte / offre */
.site .s-menu{display:grid;gap:56px;max-width:1080px;margin:0 auto}
@container (min-width:900px){.site .s-menu{grid-template-columns:1fr 1fr;gap:72px 96px}.site .s-menu.single{grid-template-columns:1fr;max-width:640px}}
.site .s-cat-title{font-size:11.5px;letter-spacing:.24em;text-transform:uppercase;color:var(--accent);font-weight:600;margin:0 0 6px;display:flex;align-items:center;gap:16px}
.site .s-cat-title::after{content:"";flex:1;height:1px;background:var(--line)}
.site .s-cat ul{list-style:none;margin:0;padding:0}
.site .s-cat li{padding:20px 0}
.site .s-cat li+li{border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent)}
.site .s-item-row{display:flex;align-items:baseline;gap:14px}
.site .s-item-name{font-size:clamp(20px,1.9cqi,23px);line-height:1.25}
.site .s-dots{flex:1;min-width:24px;border-bottom:1px dotted color-mix(in srgb,var(--ink) 40%,transparent);transform:translateY(-5px)}
.site .s-price{font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--accent)}
.site .s-item-desc{color:var(--muted);margin:6px 0 0;font-size:15px;max-width:48ch}

/* Infos pratiques */
.site .s-infos{display:grid;gap:0;border-top:1px solid var(--ink)}
@container (min-width:860px){.site .s-infos{grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:56px}}
.site .s-info{padding:28px 0;border-bottom:1px solid var(--line)}
@container (min-width:860px){.site .s-info{border-bottom:0;padding:32px 0 0}}
.site .s-info-title{font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);font-weight:600;margin:0 0 18px}
.site .s-info dl{margin:0}
.site .s-hours-row{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px dashed var(--line)}
.site .s-hours-row:last-child{border-bottom:0}
.site .s-hours-row dt{font-weight:500}
.site .s-hours-row dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}
.site .s-hours-row dd.closed{color:var(--muted);font-style:italic}
.site .s-hours-row.is-today dt,.site .s-hours-row.is-today dd{font-weight:700;color:var(--ink)}
.site .s-today-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-right:8px;vertical-align:middle}
.site .s-nowrap{white-space:nowrap}
.site .s-totop{position:fixed;left:14px;bottom:calc(env(safe-area-inset-bottom) + 92px);z-index:31;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:color-mix(in srgb,var(--bg) 85%,transparent);color:var(--ink);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:.8;cursor:pointer}
.site .s-totop:hover{opacity:1}
@container (min-width:860px){.site .s-totop{bottom:24px}}
.site .s-copy{margin-top:18px;font-size:12px;opacity:.7}
.site .s-holidays{margin-top:22px;padding:16px 18px 6px;border:1px solid var(--line);border-radius:var(--radius);background:color-mix(in srgb,var(--accent) 7%,transparent)}
.site .s-holidays h4{margin:0 0 4px;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--accent)}
.site .s-hol-day{display:block}.site .s-hol-day::first-letter{text-transform:uppercase}
.site .s-holidays dt small{display:block;font-size:12px;font-weight:400;color:var(--muted)}
.site .s-gallery-grid img{cursor:zoom-in}
.site .s-info-big{display:block;font-size:clamp(24px,2.4cqi,30px);line-height:1.2;margin:0 0 18px}
.site .s-info-mail{color:var(--muted);border-bottom:1px solid var(--line)}
.site .s-map{position:relative;margin-top:clamp(40px,5cqi,64px);height:clamp(260px,32cqi,420px);border-radius:var(--radius);overflow:hidden;background:var(--surface);border:1px solid var(--line)}
.site .s-map span{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:14px;padding:24px;text-align:center}
.site .s-map iframe{position:relative;width:100%;height:100%;border:0;filter:grayscale(1) contrast(1.05);opacity:.92}

/* Invitation finale */
.site .s-band{background:var(--band);color:var(--on-band);padding:clamp(96px,12cqi,176px) 0;text-align:center}
.site .s-band .s-orn{color:currentColor}
.site .s-band-inner{display:flex;flex-direction:column;align-items:center}
.site .s-band .s-h2{max-width:16ch}
.site .s-band p{max-width:50ch;opacity:.72;font-size:18px;margin:24px 0 40px}

/* Pied de page */
.site .s-footer{padding:clamp(64px,8cqi,112px) 0 clamp(96px,10cqi,48px);color:var(--muted);font-size:14px}
.site .s-wordmark{font-size:clamp(52px,12.5cqi,190px);color:var(--ink);margin:0 0 36px;line-height:.92;letter-spacing:calc(var(--dt) * 1.4);overflow-wrap:anywhere}
.site .s-footer-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;border-top:1px solid var(--line);padding-top:24px}
.site .s-credit{margin:22px 0 0;font-size:12.5px;opacity:.85}
.site .s-credit a{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none}
.site .s-credit-mark{color:var(--accent)}
.site .s-credit-cta{font-weight:600}
.site .s-legal-links{margin:22px 0 0;font-size:12px}
.site .s-legal-links a{color:var(--muted);text-decoration:underline;text-underline-offset:3px}
.site .s-legal-links + .s-credit{margin-top:8px}
.site .s-credit a:hover{text-decoration:underline}

/* Barre d'action téléphone */
.site .s-dock{position:sticky;bottom:12px;z-index:30;display:flex;gap:8px;margin:0 12px 12px;padding:6px;border-radius:calc(var(--btn-radius) + 6px);background:color-mix(in srgb,var(--bg) 85%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--line);box-shadow:0 12px 40px rgba(0,0,0,.25)}
.site .s-dock a{flex:1;text-align:center;padding:13px 10px;font-weight:600;font-size:14px;border-radius:var(--btn-radius);white-space:nowrap}
.site.is-caps .s-dock a{text-transform:uppercase;letter-spacing:.14em;font-size:11px}
.site .s-dock-main{background:var(--accent);color:var(--on-accent)}
@container (min-width:860px){.site .s-dock{display:none}}

/* Apparition douce */
.site .s-rise{animation:s-rise .9s cubic-bezier(.2,.7,.2,1) both}
.site .s-h1.s-rise{animation-delay:.08s}
.site .s-hero-foot.s-rise{animation-delay:.18s}
@keyframes s-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.site *,.site *::before,.site *::after{animation:none!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
/* Menu du jour */
.site .s-special{padding:clamp(28px,5cqi,56px) 0 0}
.site .s-special-card{position:relative;display:grid;gap:18px 48px;padding:clamp(26px,4.5cqi,52px);border:1px solid color-mix(in srgb,var(--accent) 45%,var(--line));border-radius:var(--radius);background:var(--surface)}
@container (min-width:760px){.site .s-special-card{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);align-items:start}.site .s-special-card .s-link{grid-column:2}}
.site .s-special-head .s-eyebrow{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.site .s-live{width:8px;height:8px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 60%,transparent);animation:s-pulse 2.2s infinite}
@keyframes s-pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 55%,transparent)}70%{box-shadow:0 0 0 10px transparent}100%{box-shadow:0 0 0 0 transparent}}
.site .s-special-title{font-size:clamp(32px,4.4cqi,56px);margin:0}
.site .s-special-text p{margin:0;padding:12px 0;border-bottom:1px solid var(--line);font-size:17px}
.site .s-special-text p:last-child{border-bottom:0}
.site .s-special-card .s-link{justify-self:start}

/* Apparitions au défilement (seulement si le navigateur les gère) */
.site.motion [data-r]{opacity:0;transform:translateY(26px);transition:opacity .9s cubic-bezier(.2,.7,.2,1) var(--d,0ms),transform 1.1s cubic-bezier(.2,.7,.2,1) var(--d,0ms)}
.site.motion img[data-r]{transform:scale(1.06);clip-path:inset(6% 4% 6% 4% round var(--radius));transition:opacity 1s ease var(--d,0ms),transform 1.6s cubic-bezier(.2,.7,.2,1) var(--d,0ms),clip-path 1.3s cubic-bezier(.2,.7,.2,1) var(--d,0ms)}
.site.motion [data-r].in{opacity:1;transform:none;clip-path:inset(0 0 0 0 round var(--radius))}
.site .s-hero-photo img{will-change:translate}
@media (prefers-reduced-motion:reduce){.site.motion [data-r]{opacity:1;transform:none;clip-path:none;transition:none}.site .s-live{animation:none}}

/* Réservation */
.site .s-modal{position:fixed;inset:0;z-index:200;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:s-fade .25s ease}
@media (min-width:640px){.site .s-modal{align-items:center;padding:24px}}
.site .s-modal-panel{position:relative;width:100%;max-width:480px;max-height:92dvh;overflow:auto;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:calc(var(--radius) + 14px) calc(var(--radius) + 14px) 0 0;padding:30px 24px 26px;animation:s-up .35s cubic-bezier(.2,.7,.2,1)}
@media (min-width:640px){.site .s-modal-panel{border-radius:calc(var(--radius) + 10px);padding:38px 36px 32px}}
@keyframes s-fade{from{opacity:0}}
@keyframes s-up{from{transform:translateY(40px);opacity:0}}
/* Jury-500 n°120 : la croix reste visible même en bas d'un long formulaire. */
.site .s-modal-close{position:sticky;top:0;float:right;margin:-16px -10px 0 8px;z-index:3;width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:22px;line-height:1;cursor:pointer}
.site .s-modal-title{font-size:clamp(28px,7vw,40px);margin:0 0 22px}
.site .s-modal .s-eyebrow{margin-bottom:10px}
.site .s-field{display:block;margin-bottom:14px}
.site .s-field>span{display:block;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:7px}
.site .s-field em{font-style:normal;text-transform:none;letter-spacing:0}
.site .s-field input,.site .s-field textarea,.site .s-field select{width:100%;font:inherit;font-size:16px;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:13px 14px;outline:none;color-scheme:light dark;min-width:0;max-width:100%;-webkit-appearance:none;appearance:none;min-height:50px}
.site .s-field input:focus,.site .s-field textarea:focus{border-color:var(--accent)}
.site .s-field select{background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 20px) 50%,calc(100% - 14px) 50%;background-size:6px 6px;background-repeat:no-repeat;padding-right:36px}
.site .s-field-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
.site .s-floor{position:relative;aspect-ratio:4/3;border:1px solid var(--line);border-radius:var(--radius);background:
  radial-gradient(circle at 1px 1px,color-mix(in srgb,var(--ink) 14%,transparent) 1px,transparent 0) 0 0/18px 18px,var(--surface);overflow:hidden}
.site .s-tbl{position:absolute;transform:translate(-50%,-50%);display:grid;place-content:center;gap:0;text-align:center;border:1.5px solid color-mix(in srgb,var(--ink) 35%,transparent);background:var(--bg);color:var(--ink);font:inherit;cursor:pointer;transition:transform .2s,background .2s,border-color .2s}
.site .s-tbl.is-rond{width:15%;aspect-ratio:1;border-radius:50%}
.site .s-tbl.is-carre{width:16%;aspect-ratio:1;border-radius:8px}
.site .s-tbl.is-long{width:28%;aspect-ratio:2/1;border-radius:10px}
.site .s-tbl b{font-size:12px;line-height:1}.site .s-tbl small{font-size:9px;opacity:.65;line-height:1.2}
.site .s-tbl i{position:absolute;inset:-10px;transform:rotate(var(--a));pointer-events:none}
.site .s-tbl i::before{content:"";position:absolute;left:50%;top:0;width:7px;height:7px;margin-left:-3.5px;border-radius:50%;background:color-mix(in srgb,var(--ink) 30%,transparent)}
.site .s-tbl.is-long i,.site .s-tbl.is-carre i{display:none}
.site .s-tbl:hover:not(:disabled){transform:translate(-50%,-50%) scale(1.06);border-color:var(--accent)}
.site .s-tbl.on{background:var(--accent);color:var(--on-accent);border-color:var(--accent);transform:translate(-50%,-50%) scale(1.08);box-shadow:0 8px 24px color-mix(in srgb,var(--accent) 45%,transparent)}
.site .s-tbl.busy{cursor:not-allowed;background:repeating-linear-gradient(45deg,var(--surface) 0 5px,color-mix(in srgb,var(--ink) 12%,var(--surface)) 5px 10px);opacity:.7}
.site .s-tbl.small{cursor:not-allowed;opacity:.35}
/* Relief du fond (option du commerçant) : motifs dans src/lib/site/colors.ts */
.site.rl-profondeur img,.site.rl-profondeur .s-card,.site.rl-profondeur iframe{box-shadow:0 30px 60px -30px rgba(0,0,0,.55),0 12px 24px -16px rgba(0,0,0,.35)}
.site.rl-profondeur .s-btn{box-shadow:0 14px 30px -12px color-mix(in srgb,var(--accent) 70%,transparent),inset 0 1px 0 rgba(255,255,255,.25)}
.site.has-grad .s-eyebrow{background:linear-gradient(90deg,var(--accent),var(--accent2));-webkit-background-clip:text;background-clip:text;color:transparent}
.site .s-guarantee{display:flex;gap:10px;align-items:flex-start;margin:4px 0 14px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);font-size:13px;line-height:1.5;color:var(--muted);text-transform:none;letter-spacing:0}
.site .s-guarantee b{color:var(--ink)}
.site .s-langs{display:flex;gap:6px;margin-left:auto;margin-right:10px}
.site .s-lang{font-size:12px;letter-spacing:.14em;font-weight:600;padding:6px 10px;border:1px solid var(--line);border-radius:999px}
.site .s-order-cta{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:clamp(32px,5cqi,56px)}
.site .s-reviews .s-review-grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));margin-top:clamp(32px,5cqi,56px)}
.site .s-hiring{display:flex;align-items:center;justify-content:center;gap:8px;padding:9px 20px;border-bottom:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:13px;text-decoration:none;text-align:center}
.site .s-hiring b{white-space:nowrap;color:var(--accent);text-transform:uppercase;letter-spacing:.12em;font-size:11px}
.site .s-allergens{margin:4px 0 0;font-size:12px;color:var(--muted);letter-spacing:.02em}
.site .s-allergen-note{margin:36px auto 0;max-width:640px;text-align:center;font-size:12px;color:var(--muted)}
.site .s-agenda{max-width:860px;margin:clamp(28px,5cqi,48px) auto 0;padding:clamp(16px,3cqi,28px);border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)}
.site .s-agenda-acts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px;margin-bottom:18px}
.site .s-agenda-acts button{display:grid;gap:2px;padding:12px 14px;border:1px solid var(--line);border-radius:calc(var(--radius) - 2px);background:transparent;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.site .s-agenda-acts span{font-weight:600}.site .s-agenda-acts small{font-size:12px;color:var(--muted)}
.site .s-agenda-acts button.on{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.site .s-agenda-one{margin:0 0 16px;font-size:15px;color:var(--muted)}.site .s-agenda-one b{color:var(--ink)}
.site .s-days button:disabled{opacity:.35;cursor:not-allowed}
.site .s-agenda-day{margin:0 0 12px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.site .s-agenda-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.site .s-agenda-grid button{display:grid;justify-items:center;gap:2px;padding:12px 6px;border:1px solid var(--line);border-radius:calc(var(--radius) - 2px);background:var(--bg);color:var(--ink);font:inherit;cursor:pointer;transition:border-color .2s,transform .2s}
.site .s-agenda-grid button:hover:not(:disabled){border-color:var(--accent);transform:translateY(-1px)}
.site .s-agenda-grid b{font-size:17px}.site .s-agenda-grid small{font-size:11.5px;color:var(--accent);font-weight:600}
.site .s-agenda-grid button.is-few small{color:#e0803a}
.site .s-agenda-grid button:disabled{opacity:.4;cursor:not-allowed}.site .s-agenda-grid button:disabled small{color:var(--muted)}
.site .s-agenda-grid.is-loading span{height:58px;border-radius:calc(var(--radius) - 2px);background:color-mix(in srgb,var(--line) 60%,transparent);animation:s-pulse 1.2s ease-in-out infinite alternate}
@keyframes s-pulse{to{opacity:.4}}
.site .s-agenda-empty{margin:8px 0 0;color:var(--muted)}
.site .s-event-list{display:grid;gap:14px;max-width:860px;margin:clamp(28px,5cqi,48px) auto 0}
.site .s-event{display:grid;grid-template-columns:auto 1fr;gap:14px 20px;align-items:center;padding:clamp(16px,3cqi,24px);border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)}
.site .s-event .s-btn{grid-column:1/-1;justify-self:stretch;text-align:center}
@container (min-width:640px){.site .s-event{grid-template-columns:auto 1fr auto}.site .s-event .s-btn{grid-column:auto;justify-self:end}}
.site .s-event-date{display:grid;justify-items:center;min-width:64px;padding:10px 8px;border-radius:calc(var(--radius) - 2px);background:var(--accent);color:var(--on-accent);line-height:1.05}
.site .s-event-date b{font-size:30px}.site .s-event-date small{font-size:11px;text-transform:uppercase;letter-spacing:.1em;opacity:.85}
.site .s-event-body h3{margin:0;font-size:clamp(20px,2.6cqi,26px)}
.site .s-event-meta{margin:4px 0 0;font-size:13px;color:var(--muted)}
.site .s-event-meta span{color:var(--accent);font-weight:600}.site .s-event-meta span.is-full{color:var(--muted);text-decoration:line-through}
.site .s-event-desc{margin:8px 0 0;font-size:15px;line-height:1.55}
.site .s-job-list{display:grid;gap:12px;max-width:760px;margin:clamp(28px,5cqi,48px) auto 0}
.site .s-job{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px 24px;padding:20px 0;border-bottom:1px solid var(--line)}
.site .s-job h3{margin:0;font-size:clamp(20px,2.6cqi,26px);display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.site .s-job h3 small{font-family:var(--body);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);font-weight:600}
.site .s-job p{margin:6px 0 0;color:var(--muted);max-width:52ch;line-height:1.55}
.site .s-news-card{display:grid;grid-template-columns:minmax(0,1fr);gap:24px;padding:clamp(26px,5cqi,48px);border:1px solid var(--line);border-radius:calc(var(--radius) + 8px);background:var(--surface)}
@container (min-width:820px){.site .s-news-card{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:48px}}
.site .s-news-card .s-h2{margin:6px 0 0}
.site .s-tonight{text-decoration:none;gap:8px}
.site .s-out{flex:none;margin-left:8px;padding:2px 9px;border-radius:999px;border:1px solid var(--line);font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.site li.is-out .s-item-name,.site li.is-out .s-price{opacity:.45;text-decoration:line-through;text-decoration-thickness:1px}
.site li.is-out .s-item-desc{opacity:.5}
.site .s-pairing{margin:4px 0 0;font-size:13px;font-style:italic;color:var(--accent)}
.site .s-pairing i{font-style:normal;font-size:9px;vertical-align:2px;margin-right:2px}
.site .s-legal-links{display:flex;flex-wrap:wrap;gap:18px;margin:22px 0 0;font-size:13px}
.site .s-legal-links a{color:var(--muted);text-decoration:underline;text-underline-offset:3px}
.site .s-ideas{display:grid;gap:14px}
.site .s-ideas-poll{border:0;margin:0;padding:0;display:grid;gap:8px}
.site .s-ideas-poll legend{font-size:18px;margin-bottom:8px;padding:0}
.site .s-ideas-choice{display:flex;align-items:center;gap:10px;padding:12px 16px;border:1px solid var(--line);border-radius:calc(var(--radius) + 4px);cursor:pointer;background:var(--bg)}
.site .s-ideas-choice.on{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.site .s-ideas-choice input{accent-color:var(--accent)}
.site .s-tour-stage{position:relative;overflow:hidden;border-radius:calc(var(--radius) + 8px);aspect-ratio:16/9;background:var(--surface)}
.site .s-tour-stage.is-full{width:min(100vw,1400px);height:100dvh;aspect-ratio:auto;border-radius:0}
.site .s-tour-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:s-tour-pan 14s ease-in-out infinite alternate}
@keyframes s-tour-pan{from{transform:scale(1.14) translateX(-4%)}to{transform:scale(1.14) translateX(4%)}}
@media (prefers-reduced-motion:reduce){.site .s-tour-img{animation:none}}
.site .s-tour-name{position:absolute;left:20px;bottom:18px;padding:8px 16px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font-size:18px;backdrop-filter:blur(6px)}
.site .s-tour-arrow{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:28px;line-height:1;cursor:pointer}
.site .s-tour-arrow.l{left:14px}.site .s-tour-arrow.r{right:14px}
.site .s-tour-full{position:absolute;right:14px;top:14px;padding:8px 14px;border-radius:999px;border:0;background:rgba(0,0,0,.5);color:#fff;font-size:13px;cursor:pointer}
.site .s-modal.s-tour-modal{padding:0;background:#000;align-items:center}
.site .s-tour-tabs{display:flex;gap:10px;margin-top:14px;overflow-x:auto;padding-bottom:4px}
.site .s-tour-tabs button{flex:none;display:grid;gap:6px;width:120px;padding:0;border:0;background:none;color:var(--muted);font:inherit;font-size:13px;text-align:left;cursor:pointer}
.site .s-tour-tabs img{width:120px;height:74px;object-fit:cover;border-radius:calc(var(--radius) + 2px);border:2px solid transparent;opacity:.7}
.site .s-tour-tabs button.on{color:var(--ink)}.site .s-tour-tabs button.on img{border-color:var(--accent);opacity:1}
.site .s-news-text{margin:10px 0 0;color:var(--muted);line-height:1.6}
.site .s-happy{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px 10px;padding:10px 20px;background:var(--band);color:var(--on-band);font-size:14px;text-align:center;line-height:1.4}
.site .s-happy b{letter-spacing:.12em;text-transform:uppercase;font-size:12px}
.site .s-happy small{opacity:.7}
.site .s-ask-list{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:8px}
.site .s-ask-list li{display:flex;justify-content:space-between;gap:16px;border-bottom:1px dashed var(--line);padding-bottom:8px}
.site .s-ask-side{display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.site .s-ask-side small{color:var(--muted)}
.site .s-ask-grid{display:grid;gap:20px}
@container (min-width:820px){.site .s-ask-grid{grid-template-columns:repeat(auto-fit,minmax(0,1fr))}.site .s-ask-card{grid-template-columns:minmax(0,1fr)!important}}
.site .s-ask-card{align-content:space-between}
.site .s-ask-card .s-btn{justify-self:start}
.site .s-plan-grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
.site .s-plan{display:flex;flex-direction:column;gap:10px;padding:26px;border:1px solid var(--line);border-radius:calc(var(--radius) + 6px);background:var(--bg)}
.site .s-plan h3{margin:0;font-size:24px}
.site .s-plan-price{margin:0;color:var(--muted)}
.site .s-plan-price b{color:var(--ink);font-size:22px}
.site .s-plan-text{margin:0;color:var(--muted);line-height:1.55;flex:1}
.site .s-plan .s-btn{align-self:flex-start}
.site .s-news-list{display:grid;gap:14px;max-width:760px;margin:0 auto}
.site .s-article{border:1px solid var(--line);border-radius:calc(var(--radius) + 6px);padding:22px 24px;background:var(--surface)}
.site .s-article summary{list-style:none;cursor:pointer;display:grid;gap:6px}
.site .s-article summary::-webkit-details-marker{display:none}
.site .s-article summary small{color:var(--muted);font-size:12px;letter-spacing:.12em;text-transform:uppercase}
.site .s-article summary span{font-size:22px}
.site .s-article summary em{font-style:normal;color:var(--muted);line-height:1.55}
.site .s-article[open] summary em{display:none}
.site .s-article p{line-height:1.7;margin:12px 0 0}
.site .s-wheel-wrap{display:grid;gap:28px;justify-items:center;max-width:560px;margin:0 auto}
.site .s-wheel-box{position:relative;width:min(320px,80vw);aspect-ratio:1}
.site .s-wheel{width:100%;height:100%;border-radius:50%;border:6px solid var(--ink);position:relative;transition:transform 4s cubic-bezier(.15,.85,.2,1);box-shadow:0 20px 50px rgba(0,0,0,.25)}
.site .s-wheel-label{position:absolute;inset:0;display:flex;justify-content:center}
.site .s-wheel-label i{font-style:normal;font-size:12px;font-weight:700;margin-top:18px;max-width:84px;text-align:center;line-height:1.2;color:var(--ink);text-shadow:0 1px 0 rgba(255,255,255,.25)}
.site .s-wheel-label:nth-child(odd) i{color:var(--on-accent)}
.site .s-wheel-pin{position:absolute;top:-14px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:14px solid transparent;border-right:14px solid transparent;border-top:24px solid var(--ink);z-index:2}
.site .s-wheel-won{text-align:center}
.site .s-wheel-wrap .s-news-form{width:100%}
.site .s-bday-row select{flex:1;min-width:0;padding:12px 14px;border:1px solid var(--line);border-radius:var(--btn-radius);background:var(--bg);color:var(--ink);font:inherit}

.site .s-news-row{display:flex;gap:8px;flex-wrap:wrap}
.site .s-news-row .s-btn{flex:1 1 auto}
.site .s-news-row input{flex:1 1 200px;min-width:0;padding:14px 16px;border:1px solid var(--line);border-radius:var(--btn-radius);background:var(--bg);color:var(--ink);font:inherit}
.site .s-news-consent{display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12px;color:var(--muted);line-height:1.5}
.site .s-news-consent input{margin-top:2px;accent-color:var(--accent)}
.site .s-news-perk{margin:10px 0 0;font-size:14px;font-weight:600;color:var(--accent)}
.site .s-news-done{font-size:22px;margin:0}
.site .s-file{display:block;margin:4px 0 14px;padding:14px 16px;border:1px dashed var(--line);border-radius:var(--radius);font-size:14px;color:var(--muted);cursor:pointer}
.site .s-file input{position:absolute;opacity:0;width:1px;height:1px}
.site .s-notice{display:flex;align-items:center;justify-content:center;gap:10px;padding:11px 20px;background:var(--accent);color:var(--on-accent);font-size:14px;font-weight:600;text-align:center;line-height:1.4}
.site .s-notice .s-live{background:currentColor}
.site .s-rdv-list{list-style:none;margin:clamp(28px,5cqi,48px) auto 0;padding:0;max-width:720px;display:grid}
.site .s-rdv-list li{display:grid;grid-template-columns:1fr auto auto;align-items:baseline;gap:16px;padding:18px 0;border-bottom:1px solid var(--line)}
.site .s-rdv-list li span{font-size:clamp(19px,2.4cqi,24px)}
.site .s-rdv-list small{color:var(--muted);font-size:13px}
.site .s-rdv-list b{font-weight:600;min-width:56px;text-align:right}
.site .s-rdv-services{display:grid;gap:8px;margin-bottom:18px}
.site .s-rdv-svc{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);color:var(--ink);text-align:left;font:inherit;cursor:pointer}
.site .s-rdv-svc span{display:grid;gap:2px;font-weight:600}.site .s-rdv-svc small{font-weight:400;color:var(--muted);font-size:12px}
.site .s-rdv-svc.on{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.site .s-chips,.site .s-slots{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}
.site .s-chips button,.site .s-slots button{padding:10px 14px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--ink);font:inherit;font-size:14px;cursor:pointer}
.site .s-slots button{min-width:72px}
.site .s-chips button.on,.site .s-slots button.on,.site .s-days button.on{background:var(--btn-bg);color:var(--on-accent);border-color:transparent}
.site .s-slots button:disabled{opacity:.28;text-decoration:line-through;cursor:not-allowed}
.site .s-days{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:18px;scrollbar-width:none}
.site .s-days button{flex:0 0 auto;display:grid;justify-items:center;gap:1px;width:62px;padding:10px 0;border:1px solid var(--line);border-radius:var(--radius);background:transparent;color:var(--ink);font:inherit;cursor:pointer}
.site .s-days small{font-size:11px;text-transform:capitalize;opacity:.75}.site .s-days b{font-size:20px}
.site .s-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border:1px solid var(--line);border-radius:999px;margin-bottom:14px}
.site .s-seg button{padding:10px;border:0;border-radius:999px;background:transparent;color:var(--muted);font:inherit;font-size:14px;cursor:pointer}
.site .s-seg button.on{background:var(--btn-bg);color:var(--on-accent)}
.site .s-shop-grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));margin-top:clamp(28px,5cqi,52px)}
.site .s-product{border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;background:var(--surface);display:flex;flex-direction:column}
.site .s-product img,.site .s-product-ph{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}
.site .s-product-ph{display:grid;place-items:center;font-family:var(--display),serif;font-size:56px;color:var(--accent);background:linear-gradient(135deg,var(--surface),var(--bg))}
.site .s-product-body{padding:18px 18px 16px;display:flex;flex-direction:column;gap:8px;flex:1}
.site .s-product h3{margin:0;font-size:21px}.site .s-product p{margin:0;color:var(--muted);font-size:14px;line-height:1.55}
.site .s-product-foot{margin-top:auto;padding-top:8px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.site .s-product-foot b{font-size:18px}
.site .s-loyal-card{display:grid;gap:22px;justify-items:start;padding:clamp(28px,5cqi,48px);border-radius:calc(var(--radius) + 10px);background:var(--band);color:var(--on-band);position:relative;overflow:hidden}
.site .s-loyal-card::after{content:"";position:absolute;right:-80px;top:-80px;width:260px;height:260px;border-radius:50%;background:var(--accent);opacity:.18;filter:blur(40px)}
.site .s-loyal-card .s-eyebrow{color:inherit;opacity:.7}.site .s-loyal-card .s-h2{margin:6px 0 0}
.site .s-loyal-text{margin:10px 0 0;opacity:.75;max-width:46ch;line-height:1.6}
.site .s-loyal-dots{display:flex;flex-wrap:wrap;gap:10px}
.site .s-loyal-dots i{width:30px;height:30px;border-radius:50%;border:1.5px dashed currentColor;opacity:.45}
.site .s-loyal-dots i.on{background:var(--accent);border:0;opacity:1}
.site .s-review{margin:0;padding:28px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);display:grid;gap:14px}
.site .s-review blockquote{margin:0;font-size:clamp(19px,2.2cqi,23px);line-height:1.35}
.site .s-review figcaption{font-size:13px;color:var(--muted);letter-spacing:.06em}
.site .s-stars{color:var(--accent);letter-spacing:3px;font-size:15px}
.site .s-stars i{font-style:normal;opacity:.25}
.site .s-gift-link{margin-top:22px;color:inherit;display:inline-block}
.site .s-order-list{display:grid;gap:18px;margin:6px 0 20px;max-height:44vh;overflow:auto;padding-right:4px}
.site .s-order-cat{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--accent);margin:0 0 6px;font-weight:600}
.site .s-order-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}
.site .s-order-item.on .s-order-name{color:var(--ink);font-weight:600}
.site .s-order-name{display:grid;font-size:15px;color:var(--ink);text-transform:none;letter-spacing:0}
.site .s-order-name small{color:var(--muted);font-size:13px}
.site .s-stepper-sm button{width:34px;height:34px}
.site .s-stepper-sm output{min-width:26px}
.site .s-gift-preview{position:relative;aspect-ratio:1.6;border-radius:calc(var(--radius) + 6px);padding:22px;display:grid;align-content:space-between;color:var(--on-accent);background:var(--btn-bg,var(--accent));box-shadow:0 24px 50px -24px color-mix(in srgb,var(--accent) 80%,transparent);margin:4px 0 18px;overflow:hidden}
.site .s-gift-preview::after{content:"";position:absolute;inset:0;background:radial-gradient(80% 60% at 90% 0%,rgba(255,255,255,.28),transparent 60%)}
.site .s-gift-preview span{font-size:20px}
.site .s-gift-preview b{font-size:44px;line-height:1}
.site .s-gift-preview small{font-size:11px;letter-spacing:.24em;text-transform:uppercase;opacity:.8}
.site .s-gift-amounts{display:flex;gap:8px;margin-bottom:16px}
.site .s-gift-amounts button{flex:1;padding:12px 0;border:1px solid var(--line);border-radius:var(--radius);background:transparent;color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
.site .s-gift-amounts button.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent)}
.site .s-floor-zone{position:absolute;left:var(--zx);top:var(--zy);font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);opacity:.8;pointer-events:none;white-space:nowrap}
.site .s-floor-zone.is-out{left:0;right:0;bottom:0;padding:6px 10px;border-top:1px dashed var(--line);background:color-mix(in srgb,var(--accent) 6%,transparent);height:calc(100% - var(--zy))}
.site .s-floor-legend{display:flex;gap:14px;margin-top:8px;font-size:11px;color:var(--muted);text-transform:none;letter-spacing:0}
.site .s-floor-legend span{display:inline-flex;align-items:center;gap:6px}
.site .s-floor-legend i{width:10px;height:10px;border-radius:3px;border:1px solid var(--line);background:var(--bg)}
.site .s-floor-legend .l-on{background:var(--accent);border-color:var(--accent)}
.site .s-floor-legend .l-busy{background:repeating-linear-gradient(45deg,var(--surface) 0 3px,color-mix(in srgb,var(--ink) 25%,var(--surface)) 3px 6px)}
.site .s-floor-pick{margin:6px 0 0;font-size:13px;color:var(--muted);text-transform:none;letter-spacing:0}
.site .s-floor-pick b{color:var(--ink)}
.site .s-floor-pick button{margin-left:6px;border:0;background:none;color:var(--accent);font:inherit;text-decoration:underline;cursor:pointer}
.site .s-stepper{display:flex;align-items:center;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);width:max-content}
.site .s-stepper button{width:48px;height:46px;border:0;background:transparent;color:var(--ink);font-size:20px;cursor:pointer}
.site .s-stepper output{min-width:40px;text-align:center;font-weight:600;font-size:17px}
.site .s-btn-full{width:100%;margin-top:6px;cursor:pointer}
.site .s-btn:disabled{opacity:.6}
.site .s-modal-note{margin:12px 0 0;text-align:center;font-size:13px;color:var(--muted)}
.site .s-modal-demo{margin:10px 0 0;padding:12px 14px;border-radius:var(--radius);border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:14px;line-height:1.5}
.site .s-modal-error{margin:0 0 12px;color:#e5484d;font-size:14px}
.site .s-modal-done{display:grid;gap:18px;justify-items:start;padding-top:8px}
.site .s-modal-done .s-modal-title{margin:0;font-size:clamp(24px,6vw,32px);line-height:1.2}
/* Assistant IA */
.site .s-ai-launch{position:fixed;right:16px;bottom:88px;z-index:60;display:inline-flex;align-items:center;gap:9px;padding:13px 18px 13px 15px;border-radius:999px;border:0;background:var(--ink);color:var(--bg);font:inherit;font-weight:600;font-size:14px;cursor:pointer;box-shadow:0 14px 40px rgba(0,0,0,.3);animation:s-up .6s cubic-bezier(.2,.7,.2,1) 1s both}
.site .s-ai-launch span{display:none}
.site .s-ai-launch{padding:0;width:54px;height:54px;justify-content:center}
@container (min-width:860px){.site .s-ai-launch{bottom:24px;right:24px;width:auto;height:auto;padding:13px 18px 13px 15px}.site .s-ai-launch span{display:inline}}
.site .s-ai-launch.is-preview{position:sticky;float:right;margin:-70px 16px 16px 0;bottom:16px}
.site .s-ai{position:fixed;z-index:210;inset:auto 0 0 0;height:min(88dvh,640px);display:flex;flex-direction:column;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:22px 22px 0 0;box-shadow:0 -20px 60px rgba(0,0,0,.35);animation:s-up .35s cubic-bezier(.2,.7,.2,1);overflow:hidden}
@media (min-width:640px){.site .s-ai{inset:auto 24px 24px auto;width:390px;height:min(80dvh,620px);border-radius:22px}}
.site .s-ai-head{display:flex;align-items:center;gap:12px;padding:16px 16px 14px 20px;border-bottom:1px solid var(--line)}
.site .s-ai-head>div{flex:1;min-width:0}
.site .s-ai-dot{width:10px;height:10px;border-radius:50%;background:#3ecf8e;box-shadow:0 0 0 4px color-mix(in srgb,#3ecf8e 25%,transparent)}
.site .s-ai-title{margin:0;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.site .s-ai-sub{margin:0;font-size:12px;color:var(--muted)}
.site .s-ai-icon{width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:transparent;color:var(--ink);display:grid;place-items:center;font-size:20px;cursor:pointer}
.site .s-ai-icon.on{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.site .s-ai-body{flex:1;overflow-y:auto;padding:18px 16px;display:flex;flex-direction:column;gap:10px}
.site .s-ai-msg{margin:0;max-width:86%;padding:11px 15px;border-radius:18px;font-size:15px;line-height:1.5}
.site .s-ai-msg.bot{background:var(--surface);border:1px solid var(--line);border-bottom-left-radius:6px;align-self:flex-start}
.site .s-ai-msg.me{background:var(--accent);color:var(--on-accent);border-bottom-right-radius:6px;align-self:flex-end}
.site .s-ai-typing{display:flex;gap:5px;padding:15px 16px}
.site .s-ai-typing i{width:6px;height:6px;border-radius:50%;background:var(--muted);animation:s-blink 1.2s infinite}
.site .s-ai-typing i:nth-child(2){animation-delay:.2s}.site .s-ai-typing i:nth-child(3){animation-delay:.4s}
@keyframes s-blink{0%,100%{opacity:.25}50%{opacity:1}}
.site .s-ai-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.site .s-ai-chips button{font:inherit;font-size:13px;padding:8px 13px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}
.site .s-ai-chips button:hover{border-color:var(--accent);color:var(--accent)}
.site .s-ai-error{margin:0;padding:0 16px 6px;font-size:12px;color:#e5484d}
.site .s-ai-form{display:flex;align-items:center;gap:8px;padding:12px;border-top:1px solid var(--line)}
.site .s-ai-form input{flex:1;min-width:0;font:inherit;font-size:16px;padding:12px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);outline:none}
.site .s-ai-form input:focus{border-color:var(--accent)}
.site .s-ai-mic,.site .s-ai-send{width:46px;height:46px;flex-shrink:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;font-size:18px}
.site .s-ai-mic{border:1px solid var(--line);background:transparent;color:var(--ink)}
.site .s-ai-mic.on{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.site .s-ai-send{border:0;background:var(--accent);color:var(--on-accent)}
.site .s-ai-send:disabled{opacity:.35}
.site .s-social{display:flex;gap:28px;margin-top:22px}
.site .s-call-cta{display:flex;align-items:center;gap:14px;width:100%;margin:6px 0 4px;padding:14px 16px;border-radius:var(--radius);border:1px solid var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.site .s-call-cta b{display:block;font-size:16px}
.site .s-call-cta small{display:block;font-size:13px;color:var(--muted);margin-top:2px}
.site .s-call-cta-icon{width:46px;height:46px;flex-shrink:0;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--on-accent);animation:s-ring 2.4s ease-in-out infinite}
@keyframes s-ring{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 45%,transparent)}50%{box-shadow:0 0 0 9px transparent}}
.site .s-modal-or{display:flex;align-items:center;gap:12px;margin:14px 0 6px;font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.14em}
.site .s-modal-or::before,.site .s-modal-or::after{content:"";flex:1;height:1px;background:var(--line)}
.site .s-call{position:fixed;inset:0;z-index:230;display:flex;flex-direction:column;align-items:center;padding:max(48px,env(safe-area-inset-top)) 24px max(36px,env(safe-area-inset-bottom));color:#fff;background:radial-gradient(90% 60% at 50% 38%,color-mix(in srgb,var(--accent) 38%,#0d0d0d),#070707 72%);animation:s-fade .35s ease;text-align:center}
@keyframes s-fade{from{opacity:0}}
.site .s-call-top{margin-bottom:auto}
.site .s-call-brand{margin:0;font-family:var(--display),serif;font-weight:var(--dw);letter-spacing:var(--dt);font-size:28px;line-height:1.1}
.site .s-call-time{margin:8px 0 0;font-size:13px;opacity:.65;font-variant-numeric:tabular-nums;letter-spacing:.04em}
.site .s-call-orb{position:relative;width:150px;height:150px;margin:28px 0 26px;border:0;padding:0;background:none;color:var(--on-accent);cursor:pointer;flex-shrink:0}
.site .s-call-orb span{position:absolute;inset:22px;border-radius:50%;display:grid;place-items:center;background:var(--accent);box-shadow:0 20px 60px color-mix(in srgb,var(--accent) 45%,transparent);transition:transform .4s ease}
.site .s-call-orb i{position:absolute;inset:22px;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--accent) 70%,#fff);opacity:0}
.site .s-call.is-listening .s-call-orb i{animation:s-wave 2s ease-out infinite}
.site .s-call.is-listening .s-call-orb span{transform:scale(calc(1 + var(--lvl,0) * .14));transition:transform .08s linear}
.site .s-call.is-listening .s-call-orb i:nth-child(2){animation-delay:.66s}
.site .s-call.is-listening .s-call-orb i:nth-child(3){animation-delay:1.33s}
@keyframes s-wave{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.9);opacity:0}}
.site .s-call.is-speaking .s-call-orb span{animation:s-talk .9s ease-in-out infinite alternate}
@keyframes s-talk{from{transform:scale(.94)}to{transform:scale(1.07)}}
.site .s-call.is-thinking .s-call-orb span{animation:s-think 1.4s ease-in-out infinite}
@keyframes s-think{0%,100%{opacity:1}50%{opacity:.55}}
.site .s-call-state{margin:0;font-size:13px;letter-spacing:.16em;text-transform:uppercase;opacity:.75}
.site .s-call-line{margin:14px 0 0;max-width:30ch;min-height:4.5em;font-size:18px;line-height:1.45;opacity:.95;display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden}
.site .s-call-error{margin:8px 0 0;font-size:13px;color:#ff8a8a;max-width:32ch}
.site .s-call-actions{margin-top:auto;display:flex;align-items:center;justify-content:center;gap:42px;width:100%}
.site .s-call-small{width:64px;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:none;color:#fff;font:inherit;font-size:12px;opacity:.8;cursor:pointer}
.site .s-call-small svg{width:52px;height:52px;padding:14px;border-radius:50%;background:rgba(255,255,255,.12)}
.site .s-call-ghost{visibility:hidden}
.site .s-call-end{width:72px;height:72px;border-radius:50%;border:0;display:grid;place-items:center;background:#e5484d;color:#fff;cursor:pointer;box-shadow:0 14px 40px rgba(229,72,77,.4)}
.site .s-call-end svg{transform:rotate(135deg)}
@media (prefers-reduced-motion:reduce){.site .s-call-orb i,.site .s-call-orb span,.site .s-call-cta-icon{animation:none!important}}
/* Offre du moment */
.site .s-promo{padding:clamp(20px,3cqi,36px) 0 0}
.site .s-promo-card{position:relative;overflow:hidden;display:grid;gap:22px 48px;padding:clamp(26px,4.5cqi,52px);border-radius:calc(var(--radius) + 6px);background:var(--band);color:var(--on-band);isolation:isolate}
.site .s-promo-card::before{content:"";position:absolute;inset:-40% -10% auto auto;width:60%;aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--on-band) 30%,transparent),transparent);opacity:.35;z-index:-1;filter:blur(10px)}
.site .s-promo-card .s-eyebrow{display:flex;align-items:center;gap:10px;color:inherit;opacity:.85;margin-bottom:14px}
.site .s-promo-card .s-live{background:currentColor}
.site .s-promo-title{font-size:clamp(30px,4.6cqi,58px);margin:0}
.site .s-promo-text{margin:14px 0 0;max-width:52ch;opacity:.82;line-height:1.6}
.site .s-promo-side{display:grid;gap:8px;justify-items:start;align-content:center}
.site .s-promo-side small{opacity:.7;font-size:13px}
.site .s-promo-left{font-family:var(--display),Georgia,serif;font-weight:var(--dw);letter-spacing:var(--dt);font-size:clamp(22px,2.6cqi,30px);font-variant-numeric:tabular-nums}
.site .s-promo-code{margin-top:8px;display:inline-flex;align-items:center;gap:12px;padding:10px 12px 10px 16px;border:1px dashed color-mix(in srgb,var(--on-band) 55%,transparent);border-radius:var(--btn-radius);background:transparent;color:inherit;font:inherit;cursor:pointer}
.site .s-promo-code span{font-size:11px;letter-spacing:.2em;text-transform:uppercase;opacity:.7}
.site .s-promo-code b{font-size:18px;letter-spacing:.12em}
.site .s-promo-code small{padding:6px 10px;border-radius:999px;background:var(--on-band);color:var(--band);font-size:12px;font-weight:600;opacity:1}
@container (min-width:760px){.site .s-promo-card{grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr);align-items:center}.site .s-promo-side{justify-items:end;text-align:right}}

/* Notre équipe */
.site .s-team-grid{display:grid;gap:clamp(14px,2.4cqi,28px);grid-template-columns:repeat(2,minmax(0,1fr));margin-top:clamp(32px,5cqi,56px)}
@container (min-width:760px){.site .s-team-grid.n3{grid-template-columns:repeat(3,minmax(0,1fr))}.site .s-team-grid.n4{grid-template-columns:repeat(4,minmax(0,1fr))}}
.site .s-team-grid.n1{grid-template-columns:minmax(0,340px);justify-content:center}
.site .s-member{margin:0;display:grid;gap:14px}
.site .s-member img,.site .s-member-ph{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:var(--radius);background:var(--surface)}
.site .s-member img{filter:saturate(.92);transition:filter .5s,transform .8s cubic-bezier(.2,.7,.2,1)}
.site .s-member:hover img{filter:saturate(1.05);transform:scale(1.015)}
.site .s-member-ph{display:grid;place-items:center;font-size:clamp(48px,7cqi,84px);color:var(--accent);border:1px solid var(--line)}
.site .s-member figcaption{display:grid;gap:4px}
.site .s-member figcaption b{font-size:clamp(19px,2.2cqi,24px);font-weight:var(--dw)}
.site .s-member figcaption span{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}

/* Avant / Après */
.site .s-ba-grid{display:grid;gap:clamp(16px,2.6cqi,28px);grid-template-columns:minmax(0,1fr);margin-top:clamp(32px,5cqi,56px)}
@container (min-width:760px){.site .s-ba-grid.n2{grid-template-columns:repeat(2,minmax(0,1fr))}.site .s-ba-grid.n3{grid-template-columns:repeat(3,minmax(0,1fr))}.site .s-ba-grid.n1{max-width:720px;margin-inline:auto}}
.site .s-ba{margin:0;display:grid;gap:12px}
.site .s-ba figcaption{font-size:14px;color:var(--muted);text-align:center}
.site .s-ba-frame{position:relative;aspect-ratio:4/5;border-radius:var(--radius);overflow:hidden;background:var(--surface);user-select:none;touch-action:pan-y}
.site .s-ba-frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.site .s-ba-before{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--pos)) 0 0)}
.site .s-ba-line{position:absolute;top:0;bottom:0;left:var(--pos);width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 18px rgba(0,0,0,.35);pointer-events:none}
.site .s-ba-line i{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#fff;color:#111;font-style:normal;font-size:15px;font-weight:700;letter-spacing:-.05em;box-shadow:0 6px 20px rgba(0,0,0,.3)}
.site .s-ba-tag{position:absolute;top:12px;padding:6px 10px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;letter-spacing:.18em;text-transform:uppercase;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);pointer-events:none}
.site .s-ba-tag-l{left:12px}.site .s-ba-tag-r{right:12px}
.site .s-ba-frame input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;-webkit-appearance:none;appearance:none}

/* Avis déposés par les visiteurs */
.site .s-rv-cta{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px 28px}
.site .s-rv-form{width:min(100%,520px);display:grid;gap:10px;text-align:left;padding:22px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)}
.site .s-rv-form input,.site .s-rv-form textarea{padding:13px 15px;border:1px solid var(--line);border-radius:calc(var(--radius) * .6);background:var(--bg);color:var(--ink);font:inherit;resize:vertical}
.site .s-rv-stars{display:flex;gap:4px}
.site .s-rv-stars button{border:0;background:none;font-size:30px;line-height:1;color:color-mix(in srgb,var(--ink) 22%,transparent);cursor:pointer;padding:2px;transition:transform .2s,color .2s}
.site .s-rv-stars button.on{color:var(--accent)}
.site .s-rv-stars button:hover{transform:scale(1.12)}
.site .s-rv-done{font-size:20px;max-width:46ch;margin:0 auto;text-align:center}
.site .s-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}

/* Services et accès */
.site .s-practical{margin-top:clamp(32px,4cqi,48px);padding-top:clamp(24px,3cqi,32px);border-top:1px solid var(--line)}
.site .s-chips{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.site .s-chips li{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border:1px solid var(--line);border-radius:999px;font-size:14px;background:var(--surface)}
.site .s-chips i{font-style:normal;color:var(--accent);font-weight:700}
.site .s-access{margin:16px 0 0;max-width:62ch;color:var(--muted);line-height:1.6}
.site .s-band .s-share{display:inline-flex;margin-top:14px;background:none;border:0;border-bottom:1px solid color-mix(in srgb,currentColor 35%,transparent);font:inherit;font-weight:600;cursor:pointer;padding:0 0 4px}

`;
/** Jury-500 n°319 : le titre des prestations suit le métier (coiffeur, institut, fleuriste, artisan). */
function servicesTitle(c: SiteContent) {
  const who = [c.hero.eyebrow, c.brand.name, c.brand.tagline, c.seo.title].join(" ").toLowerCase();
  if (/coiff|barb|hair|brushing/.test(who)) return "Nos coupes et soins";
  if (/esth[ée]ti|institut|beaut[ée]|ongl|nail|spa\b|massage|cils|sourcil|soin/.test(who)) return "Nos soins";
  if (/fleur|flori|bouquet/.test(who)) return "Nos bouquets";
  if (/plomb|[ée]lectric|menuis|ma[cç]on|peintre|couvreur|carrel|chauffag|serrur|r[ée]novation|d[ée]pann/.test(who)) return "Nos interventions";
  return "Nos prestations";
}
