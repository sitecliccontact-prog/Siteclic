/* Recherche d'une entreprise dans l'annuaire officiel et gratuit de l'État (recherche-entreprises.api.gouv.fr, sans clé),
   pour remplir les mentions légales toutes seules : le commerçant tape juste son nom ou son SIRET. */

export type CompanyHit = { company: string; form: string; siret: string; address: string; director: string; city: string };

/** Formes juridiques les plus courantes (code INSEE → nom lisible). */
const FORMS: Record<string, string> = {
  "1000": "Entreprise individuelle",
  "5410": "SARL", "5422": "SARL", "5426": "SARL", "5430": "SARL", "5431": "SARL", "5432": "SARL", "5442": "SARL", "5443": "SARL", "5451": "SARL", "5453": "SARL", "5454": "SARL", "5455": "SARL", "5458": "SARL", "5459": "SARL", "5460": "SARL", "5499": "SARL",
  "5498": "EURL",
  "5505": "SA", "5510": "SA", "5515": "SA", "5520": "SA", "5522": "SA", "5525": "SA", "5530": "SA", "5531": "SA", "5532": "SA", "5542": "SA", "5543": "SA", "5546": "SA", "5547": "SA", "5551": "SA", "5552": "SA", "5553": "SA", "5554": "SA", "5555": "SA", "5558": "SA", "5559": "SA", "5560": "SA", "5599": "SA",
  "5710": "SAS", "5720": "SASU",
  "5202": "SNC", "5306": "SCS", "5308": "SCA",
  "6540": "SCI", "6541": "SCI", "6542": "SCI", "6543": "SCI", "6544": "SCI",
  "6589": "Société civile", "6599": "Société civile",
  "9220": "Association", "9230": "Association", "9210": "Association",
};

const SMALL = new Set(["de", "des", "du", "la", "le", "les", "et", "en", "sur", "sous", "à", "au", "aux", "d", "l"]);
/** « 12 RUE DES ECOLES » → « 12 Rue des Ecoles » (petits mots en minuscules, sauf en tête). */
const cap = (s: string) => s.toLowerCase().replace(/(^|[\s'’-])(\p{L}+)/gu, (_m, a: string, w: string) =>
  a + (a !== "" && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)));

type Dirigeant = { nom?: string | null; prenoms?: string | null; denomination?: string | null; qualite?: string | null; type_dirigeant?: string };
type Raw = {
  nom_complet?: string; nom_raison_sociale?: string | null; nature_juridique?: string | null; etat_administratif?: string;
  siege?: { siret?: string; adresse?: string; libelle_commune?: string; etat_administratif?: string };
  dirigeants?: Dirigeant[];
};

function toHit(r: Raw): CompanyHit | null {
  const siret = r.siege?.siret ?? "";
  if (!/^\d{14}$/.test(siret)) return null;
  const form = FORMS[r.nature_juridique ?? ""] ?? "";
  const company = cap((r.nom_complet || r.nom_raison_sociale || "").trim());
  const d = (r.dirigeants ?? []).find((x) => x.type_dirigeant === "personne physique" && x.nom);
  const director = d ? `${cap((d.prenoms ?? "").split(" ")[0] ?? "")} ${cap(d.nom ?? "")}`.trim() + (d.qualite ? ` (${d.qualite.toLowerCase()})` : "") : "";
  return { company, form, siret, address: cap(r.siege?.adresse ?? ""), director, city: cap(r.siege?.libelle_commune ?? "") };
}

/** Cherche par nom (+ ville éventuelle) ou par SIRET/SIREN. Seulement les entreprises encore ouvertes. */
export async function lookupCompany(query: string): Promise<CompanyHit[]> {
  const q = query.trim().slice(0, 120);
  if (q.length < 2) return [];
  const digits = q.replace(/\s/g, "");
  const term = /^\d{9}(\d{5})?$/.test(digits) ? digits : q;
  const url = `https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(term)}&per_page=6&etat_administratif=A`;
  const res = await fetch(url, { headers: { accept: "application/json" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`annuaire ${res.status}`);
  const data = (await res.json()) as { results?: Raw[] };
  return (data.results ?? []).map(toHit).filter((h): h is CompanyHit => Boolean(h)).slice(0, 5);
}
