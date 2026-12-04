import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/site/slug";
import { buildStaticPage, relinkFiles, smartLinksScript } from "@/lib/site/static-export";

/* « Héberger mon site moi-même » : le site est envoyé sur le compte Netlify GRATUIT du commerçant.
   Le commerçant est alors l'hébergeur de son site (son compte, son nom) ; SiteClic ne fait que l'y déposer
   avec le code de connexion qu'il nous a donné. Les services intelligents (réservation, assistant…) restent chez SiteClic. */

const API = process.env.NETLIFY_API_URL || "https://api.netlify.com/api/v1";

export type Hosting = {
  site_id: string;
  provider: string;
  token: string;
  remote_id: string | null;
  url: string | null;
  account: string | null;
  file_hashes: Record<string, string> | null;
  last_deploy_at: string | null;
  last_error: string | null;
};

export class HostingError extends Error {
  constructor(message: string, public code: "token" | "netlify" | "site" | "limite") {
    super(message);
  }
}

async function call<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "User-Agent": "SiteClic", ...(init.headers ?? {}) },
    cache: "no-store",
  }).catch(() => null);
  if (!res) throw new HostingError("Netlify ne répond pas. Réessayez dans une minute.", "netlify");
  if (res.status === 401 || res.status === 403) {
    throw new HostingError("Ce code Netlify ne marche pas (ou il a expiré). Créez-en un nouveau et collez-le à nouveau.", "token");
  }
  if (res.status === 429) throw new HostingError("Netlify demande d'attendre un peu (trop d'envois d'affilée). Réessayez dans 2 minutes.", "limite");
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new HostingError(`Netlify a refusé l'envoi (erreur ${res.status}). Réessayez dans une minute.`, "netlify");
    (err as Error & { status?: number; detail?: string }).status = res.status;
    (err as Error & { detail?: string }).detail = text.slice(0, 300);
    throw err;
  }
  return (res.status === 204 ? null : await res.json()) as T;
}

/** Vérifie le code collé par le commerçant et renvoie l'e-mail de son compte Netlify. */
export async function netlifyAccount(token: string) {
  const me = await call<{ email?: string; full_name?: string }>(token, "/user");
  return me?.email || me?.full_name || "votre compte Netlify";
}

/** Crée le « projet » Netlify du site, au nom du commerçant. Adresse : nom-du-commerce.netlify.app */
export async function createNetlifySite(token: string, brand: string) {
  const base = slugify(brand).slice(0, 40);
  for (let attempt = 0; attempt < 4; attempt++) {
    const name = attempt === 0 ? base : `${base}-${randomBytes(2).toString("hex")}`;
    try {
      const site = await call<{ id: string; ssl_url?: string; url?: string }>(token, "/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      return { id: site.id, url: site.ssl_url || site.url || `https://${name}.netlify.app` };
    } catch (err) {
      if ((err as { status?: number }).status === 422) continue; // adresse déjà prise : on en essaie une autre
      throw err;
    }
  }
  throw new HostingError("Impossible de créer l'adresse du site chez Netlify. Réessayez dans une minute.", "netlify");
}

const sha1 = (data: Uint8Array | string) => createHash("sha1").update(data).digest("hex");

/** Fabrique la page du site et l'envoie sur Netlify. Seuls les fichiers nouveaux ou changés sont envoyés. */
export async function deployToNetlify(opts: {
  supabase: SupabaseClient;
  siteId: string;
  slug: string;
  hosting: Hosting;
  origin: string;
  cookie: string;
}) {
  const { supabase, siteId, slug, hosting, origin, cookie } = opts;
  if (!hosting.remote_id) throw new HostingError("Le site n'est pas encore relié à Netlify.", "site");
  const built = await buildStaticPage(origin, `/heberge/${siteId}`, cookie);
  if (!built) throw new HostingError("Préparation du site impossible. Réessayez dans un instant.", "site");

  // Empreinte de chaque photo : gardée d'une fois sur l'autre, pour ne pas tout renvoyer à chaque modification.
  const known: Record<string, string> = { ...(hosting.file_hashes ?? {}) };
  const bytes = new Map<string, Uint8Array>();
  const kept: typeof built.files = [];
  const toFetch = built.files.filter((f) => !known[f.url]);
  for (let i = 0; i < toFetch.length; i += 6) {
    await Promise.all(toFetch.slice(i, i + 6).map(async (f) => {
      const buf = await fetch(f.url, { cache: "no-store" }).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      if (!buf) return;
      const data = new Uint8Array(buf);
      known[f.url] = sha1(data);
      bytes.set(f.url, data);
    }));
  }
  for (const f of built.files) if (known[f.url]) kept.push(f); // une photo introuvable reste en lien Internet

  const html = relinkFiles(built.html, kept).replace(/<\/body>/i, `${smartLinksScript(origin, slug)}</body>`);
  const robots = `User-agent: *\nAllow: /\n`;
  const digest: Record<string, string> = { "/index.html": sha1(html), "/robots.txt": sha1(robots) };
  for (const f of kept) digest[`/${f.name}`] = known[f.url];

  const deploy = await call<{ id: string; required?: string[] }>(hosting.token, `/sites/${hosting.remote_id}/deploys`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ files: digest }),
  });
  const required = new Set(deploy.required ?? []);
  const uploads: { path: string; data: Uint8Array | string }[] = [];
  if (required.has(digest["/index.html"])) uploads.push({ path: "index.html", data: html });
  if (required.has(digest["/robots.txt"])) uploads.push({ path: "robots.txt", data: robots });
  const sent = new Set<string>();
  for (const f of kept) {
    const h = known[f.url];
    if (!required.has(h) || sent.has(h)) continue;
    sent.add(h);
    let data = bytes.get(f.url);
    if (!data) {
      const buf = await fetch(f.url, { cache: "no-store" }).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      if (!buf) continue;
      data = new Uint8Array(buf);
    }
    uploads.push({ path: f.name, data });
  }
  for (let i = 0; i < uploads.length; i += 5) {
    await Promise.all(uploads.slice(i, i + 5).map((u) =>
      call(hosting.token, `/deploys/${deploy.id}/files/${u.path.split("/").map(encodeURIComponent).join("/")}`, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream" },
        body: typeof u.data === "string" ? u.data : Buffer.from(u.data),
      })));
  }

  const now = new Date().toISOString();
  await supabase.from("site_hosting")
    .update({ file_hashes: Object.fromEntries(kept.map((f) => [f.url, known[f.url]])), last_deploy_at: now, last_error: null })
    .eq("site_id", siteId);
  return { url: hosting.url, deployedAt: now, files: uploads.length };
}

/** Lien du bouton « Relier mon compte Netlify » (si l'application SiteClic est enregistrée chez Netlify). */
export function netlifyAuthorizeUrl(origin: string, state: string) {
  const clientId = process.env.NETLIFY_CLIENT_ID;
  if (!clientId) return null;
  const q = new URLSearchParams({ client_id: clientId, response_type: "token", redirect_uri: `${origin}/netlify-retour`, state });
  return `https://app.netlify.com/authorize?${q}`;
}
