import type { CSSProperties } from "react";
import type { SiteContent } from "@/lib/site/schema";
import { OpenBadge } from "../OpenBadge";
import { duration, minutesFor, picks, weekBars, type Kind } from "./kind";

/** Typographie française : apostrophes courbes, espaces insécables avant « ? ! : ; € ». */
const fr = (t: string) => t.replace(/(\p{L})'(?=\p{L})/gu, "$1\u2019").replace(/ ([?!;:€»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
/** « Quai du Port, 83110 Sanary-sur-Mer » → la rue, puis la ville. */
const addressLines = (a: string) => a.split(/,\s*(?=\d{5}\b)/);

export type Ctx = {
  content: SiteContent; kind: Kind; photos: string[]; lang: string;
  cta: { href: string; label: string } | null;
  phone?: { href: string; shown: string }; maps?: string; mapEmbed?: string;
  special: { date: string; time: string }[]; today: number;
  soldOut: Set<string>; T: (s: string) => string;
  img: (url: string, sizes?: string) => { srcSet?: string; sizes?: string };
};

const Photo = ({ c, src, sizes, className, alt, eager }: { c: Ctx; src: string; sizes?: string; className?: string; alt: string; eager?: boolean }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} {...c.img(src, sizes)} alt={alt} className={className} referrerPolicy="no-referrer" {...(eager ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} />
);

/** L'enseigne : le nom du commerce sur toute la largeur, comme au-dessus de la porte. */
export function Sign({ c, glyph }: { c: Ctx; glyph: number }) {
  const { brand, offer, about } = c.content;
  const words = brand.name.trim().split(/\s+/);
  const longest = Math.max(...words.map((w) => w.length));
  // Une seule ligne sur toute la largeur ; un nom long passe sur deux lignes (plus tôt sur téléphone) plutôt qu'en petites lettres.
  const n = brand.name.trim().length;
  return (
    <header className="d-sign" id="top" style={{ "--n": n <= 24 ? Math.max(n, 7) : Math.max(longest, Math.ceil(n * 0.58)), "--m": n <= 14 ? Math.max(n, 7) : Math.max(longest, Math.ceil(n * 0.58)), "--g": glyph } as CSSProperties}>
      <nav className="d-nav" aria-label="Menu">
        {offer.categories.length > 0 && <a href="#offre">{offer.title.length > 22 ? "Notre offre" : offer.title}</a>}
        {about.title && <a href="#maison">{c.T("La maison")}</a>}
        <a href="#infos">{c.T("Venir nous voir")}</a>
        {c.cta && <a href={c.cta.href} className="d-nav-cta">{c.cta.label}</a>}
      </nav>
      <p className="d-name s-display">{brand.name}</p>
    </header>
  );
}

function Now({ c }: { c: Ctx }) {
  const { hours, contact } = c.content;
  return (
    <ul className="d-now">
      {hours.length > 0 && <li><OpenBadge hours={hours} lang={c.lang} special={c.special} sep=", " /></li>}
      {contact.address && <li><a href={c.maps} target="_blank" rel="noreferrer">{contact.address}</a></li>}
      {c.phone && <li><a href={c.phone.href} className="s-nowrap">{c.phone.shown}</a></li>}
    </ul>
  );
}

const Tag = ({ name, price, out, k }: { name: string; price: string; out?: string; k: number }) => (
  <li className={`d-tag${out ? " is-out" : ""}`} style={{ "--k": k } as CSSProperties}><span>{fr(name)}</span><b className="s-display">{out ?? fr(price)}</b></li>
);

/** La vitrine et l'objet du métier. */
export function Front({ c }: { c: Ctx }) {
  const { hero, brand, offer } = c.content;
  const top = picks(c.content);
  const cta = c.cta && <a href={c.cta.href} className="s-btn">{c.cta.label}</a>;
  const photo = c.photos[0] && <Photo c={c} src={c.photos[0]} sizes={c.kind === "resto" ? "100vw" : "(max-width:900px) 100vw, 60vw"} alt={brand.name} className="d-window" eager />;

  if (c.kind === "resto") return (
    <section className={`d-front${c.photos[0] ? "" : " d-bare"}`}>
      {photo}
      <div className="d-slate">
        <h1 className="s-display">{fr(hero.title)}</h1>
        {top.length > 0 && <ul>{top.map((it) => <li key={it.name}><span>{fr(it.name)}</span><b>{fr(it.price)}</b></li>)}</ul>}
        {cta}
      </div>
      <div className="d-pitch"><p>{fr(hero.subtitle)}</p><Now c={c} /></div>
    </section>
  );
  return (
    <section className={`d-front${c.photos[0] ? "" : " d-bare"}`}>
      <div className="d-pitch">
        <h1 className="s-display">{fr(hero.title)}</h1>
        <p>{fr(hero.subtitle)}</p>
        {cta}
        <Now c={c} />
      </div>
      {(c.photos[0] || (c.kind !== "salon" && top.length > 0)) && <div className="d-case">
        {c.kind === "salon"
          ? [c.photos[0], c.photos[2]].filter(Boolean).map((p, i) => <div key={p} className="d-mirror"><Photo c={c} src={p} sizes={i ? "200px" : "400px"} alt={i ? `${brand.name}, le salon` : brand.name} eager={!i} /></div>)
          : photo}
        {c.kind !== "salon" && top.length > 0 && <ul className="d-tags" aria-label={offer.title}>{top.map((it, k) => <Tag key={it.name} name={it.name} price={it.price} k={k} />)}</ul>}
      </div>}
    </section>
  );
}

/** L'offre : la carte, les étagères d'étiquettes, ou le nuancier. */
export function Offer({ c, children }: { c: Ctx; children?: React.ReactNode }) {
  const { offer, allergens = {}, pairings = {} } = c.content;
  const cats = offer.categories.filter((cat) => cat.items.length);
  const longest = Math.max(1, ...cats.flatMap((cat) => cat.items.map((it) => minutesFor(c.content, it.name))));
  const timed = c.kind === "salon" && longest > 1;
  let strand = 0;
  return (
    <section id="offre" className="d-offer">
      <div className="s-wrap">
        <div className="d-head">
          <h2 className="s-display s-h2">{fr(offer.title)}</h2>
          <p>{timed ? "Plus la mèche est longue, plus le rendez-vous dure." : fr(offer.intro)}{timed && offer.intro ? ` ${fr(offer.intro)}` : ""}</p>
        </div>
        <div className="d-cats" style={{ "--cats": Math.min(cats.length, 4), "--shelf": Math.min(5, Math.max(3, ...cats.map((cat) => cat.items.length))) } as CSSProperties}>
          {cats.map((cat) => (
            <div key={cat.name} className="d-cat">
              <h3 className="s-display">{fr(cat.name)}</h3>
              {c.kind === "boulange" || c.kind === "commerce" ? (
                <ul className="d-shelf">
                  {cat.items.map((it, k) => (
                    <li key={it.name} className="d-shelf-item">
                      <ul className="d-tags"><Tag name={it.name} price={it.price} out={c.soldOut.has(it.name) ? c.T("Épuisé") : undefined} k={k} /></ul>
                      {it.description && <p>{fr(it.description)}</p>}
                      {allergens[it.name]?.length ? <p className="d-small">{c.T("Allergènes")} : {allergens[it.name].join(", ")}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="d-list">
                  {cat.items.map((it) => {
                    const min = timed ? minutesFor(c.content, it.name) : 0;
                    return (
                      <li key={it.name} className={c.soldOut.has(it.name) ? "is-out" : undefined}>
                        <div className="d-line"><span className="d-item">{fr(it.name)}</span><b>{c.soldOut.has(it.name) ? c.T("Épuisé") : fr(it.price)}</b></div>
                        {it.description && <p>{fr(it.description)}</p>}
                        {pairings[it.name] && <p className="d-small">{c.T("Accord")} : {pairings[it.name]}</p>}
                        {allergens[it.name]?.length ? <p className="d-small">{c.T("Allergènes")} : {allergens[it.name].join(", ")}</p> : null}
                        {min > 0 && <a href="#rendez-vous" className={`d-strand t${strand++ % 5}`} aria-label={`${it.name}, ${duration(min)}, prendre rendez-vous`}><i style={{ width: `calc((100% - 5.2em) * ${(min / longest).toFixed(3)})` }} /><em>{duration(min)}</em></a>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
        {children}
      </div>
    </section>
  );
}

/** La maison : l'histoire et ce qui la distingue, dites une seule fois. */
export function House({ c }: { c: Ctx }) {
  const { about, highlights, brand } = c.content;
  return (
    <section id="maison" className="d-house">
      {c.photos[1] && <Photo c={c} src={c.photos[1]} sizes="(max-width:900px) 100vw, 45vw" alt={about.title || brand.name} />}
      <div className="d-house-text">
        <h2 className="s-display s-h2">{fr(about.title)}</h2>
        {about.paragraphs.map((p, i) => <p key={i}>{fr(p)}</p>)}
        {highlights.length > 0 && <dl>{highlights.slice(0, 4).map((h) => <div key={h.title}><dt>{fr(h.title)}</dt><dd>{fr(h.text)}</dd></div>)}</dl>}
      </div>
    </section>
  );
}

/** Venir : la semaine en barres, l'adresse et le téléphone. */
export function Visit({ c, children }: { c: Ctx; children?: React.ReactNode }) {
  const { hours, contact } = c.content;
  const week = weekBars(c.content);
  return (
    <section id="infos" className="d-visit">
      <div className="s-wrap">
        <h2 className="s-display s-h2">{c.T("Venir nous voir")}</h2>
        <div className="d-visit-grid">
          {hours.length > 0 && (
            <div className="d-week">
              {week ? (
                <ol>{week.map((d) => (
                  <li key={d.dow} className={`${d.closed ? "is-closed" : ""}${d.dow === c.today ? " is-today" : ""}`} aria-current={d.dow === c.today ? "date" : undefined}>
                    <span>{d.day}</span>
                    <div aria-hidden>{d.bars.map((b, i) => <i key={i} style={{ left: `${b.left}%`, width: `${b.width}%` }} />)}</div>
                    <b>{d.text.map((t) => <span key={t}>{t}</span>)}</b>
                  </li>
                ))}</ol>
              ) : (
                <dl>{hours.map((h) => <div key={h.days}><dt>{h.days}</dt><dd>{h.time}</dd></div>)}</dl>
              )}
            </div>
          )}
          <address>
            {contact.address && <p className="s-display">{addressLines(contact.address).map((l) => <span key={l}>{l}</span>)}</p>}
            {c.phone && <p><a href={c.phone.href} className="s-display s-nowrap">{c.phone.shown}</a></p>}
            {contact.email && <p><a href={`mailto:${contact.email}`}>{contact.email}</a></p>}
            {c.maps && <a href={c.maps} target="_blank" rel="noreferrer" className="s-btn s-btn-line">{c.T("Itinéraire")}</a>}
          </address>
        </div>
        {children}
      </div>
    </section>
  );
}

export function Gallery({ c, photos }: { c: Ctx; photos: string[] }) {
  if (!photos.length) return null;
  return (
    <section className={`d-gallery n${Math.min(photos.length, 3)}`} aria-label="Photos">
      {photos.slice(0, 3).map((p, i) => <Photo key={p} c={c} src={p} sizes="(max-width:900px) 80vw, 40vw" alt={`${c.content.brand.name}, photo ${i + 1}`} />)}
    </section>
  );
}
