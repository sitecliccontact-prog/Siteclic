import "server-only";

/* Fabrique la version « page web classique » d'un site SiteClic : un seul fichier HTML (styles inclus, sans
   les programmes de l'application) + la liste des photos, vidéos et polices à placer à côté.
   Utilisé par « Télécharger mon site » et par « Héberger mon site moi-même ». */

const MEDIA = /\.(jpe?g|png|webp|gif|avif|svg|mp4|webm|mov|woff2?|ttf|otf)(\?|$)/i;

function folderFor(url: string) {
  return /\.(woff2?|ttf|otf)(\?|$)/i.test(url) ? "polices" : /\.(mp4|webm|mov)(\?|$)/i.test(url) ? "videos" : "photos";
}

export type StaticFile = { url: string; name: string };

/** Lit la page `path` de l'application (avec les cookies du client) et la transforme en page autonome. */
export async function buildStaticPage(origin: string, path: string, cookie: string): Promise<{ html: string; files: StaticFile[] } | null> {
  const page = await fetch(`${origin}${path}`, { headers: { cookie }, cache: "no-store" }).catch(() => null);
  if (!page?.ok) return null;
  let html = await page.text();

  // Styles : recopiés dans la page, pour qu'elle s'affiche sans l'application.
  const sheets = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
  for (const tag of sheets) {
    const href = tag.match(/href="([^"]+)"/)?.[1];
    if (!href) continue;
    const abs = new URL(href.replace(/&amp;/g, "&"), origin);
    let css = await fetch(abs, { cache: "no-store" }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
    css = css.replace(/url\((['"]?)([^)'"]+)\1\)/g, (all, q, u: string) =>
      u.startsWith("data:") || u.startsWith("#") ? all : `url(${q}${new URL(u, abs).href}${q})`);
    html = html.replace(tag, `<style>${css.replace(/<\/style/gi, "<\\/style")}</style>`);
  }

  // Programmes de l'application retirés : la page est une simple page, lisible partout.
  html = html
    .replace(/<script(?![^>]*application\/ld\+json)[\s\S]*?<\/script>/gi, "")
    .replace(/<link[^>]+rel="(?:preload|modulepreload|prefetch|preconnect|dns-prefetch)"[^>]*>/gi, "")
    .replace(/<link[^>]+as="script"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="(?:icon|apple-touch-icon|manifest)"[^>]*>/gi, "")
    .replace(/(src|href|poster)="\/(?!\/)/g, `$1="${origin}/`);

  // Photos, vidéos et polices à placer à côté de la page.
  const found = new Set<string>();
  for (const m of html.matchAll(/(?:src|poster)="([^"]+)"/g)) found.add(m[1]);
  for (const m of html.matchAll(/srcset="([^"]+)"/g)) m[1].split(",").forEach((p) => found.add(p.trim().split(/\s+/)[0]));
  for (const m of html.matchAll(/url\((?:&quot;|['"])?([^)'"&]+)(?:&quot;|['"])?\)/g)) found.add(m[1]);
  const files: StaticFile[] = [];
  const count: Record<string, number> = {};
  // Photos et vidéos d'abord, polices ensuite (si la limite est atteinte, ce sont les polices qui restent en lien Internet).
  const urls = [...new Set([...found].map((raw) => raw.replace(/&amp;/g, "&")))]
    .filter((url) => /^https?:\/\//.test(url) && MEDIA.test(url))
    .sort((a, b) => Number(folderFor(a) === "polices") - Number(folderFor(b) === "polices"));
  for (const url of urls) {
    const folder = folderFor(url);
    const ext = url.match(MEDIA)?.[1]?.toLowerCase().replace("jpeg", "jpg") ?? "bin";
    count[folder] = (count[folder] ?? 0) + 1;
    files.push({ url, name: `${folder}/${String(count[folder]).padStart(2, "0")}.${ext}` });
    if (files.length >= 200) break;
  }
  return { html, files };
}

/** Remplace dans la page les adresses Internet des fichiers par leur nom dans le dossier du site. */
export function relinkFiles(html: string, links: StaticFile[]) {
  for (const f of links) html = html.split(f.url).join(f.name).split(f.url.replace(/&/g, "&amp;")).join(f.name);
  return html;
}

/** Petit programme ajouté au site hébergé chez le client : les boutons « intelligents » (réserver, commander,
    assistant, avis…) ouvrent la version SiteClic du site, qui fait le travail. Le reste du site ne dépend de rien. */
export function smartLinksScript(origin: string, slug: string) {
  const base = JSON.stringify(`${origin}/s/${slug}`);
  const api = JSON.stringify(`${origin}/api/visite`);
  const s = JSON.stringify(slug);
  return `<script>(function(){var B=${base};var R=/^#(reserver|rendez-vous|commander|boutique|cadeau|postuler|recrutement|evenement-)/;
try{navigator.sendBeacon&&navigator.sendBeacon(${api},new Blob([JSON.stringify({slug:${s}})],{type:"text/plain"}))}catch(e){}
document.addEventListener("click",function(e){var t=e.target&&e.target.closest?e.target.closest("a[href^='#'],button"):null;if(!t)return;
if(t.tagName==="A"){var h=t.getAttribute("href")||"";if(R.test(h)){e.preventDefault();location.href=B+h}return}
if(t.classList.contains("s-promo-code")){try{navigator.clipboard.writeText(t.textContent.trim())}catch(x){}return}
if(t.classList.contains("s-share")&&navigator.share){e.preventDefault();navigator.share({title:document.title,url:location.href}).catch(function(){});return}
e.preventDefault();location.href=B},true);
document.addEventListener("submit",function(e){e.preventDefault();location.href=B},true);})();</script>`;
}
