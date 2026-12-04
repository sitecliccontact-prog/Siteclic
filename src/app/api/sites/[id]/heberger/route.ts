import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSubscription } from "@/lib/billing/guard";
import { freePublishAllowed } from "@/lib/app-settings";
import { createNetlifySite, deployToNetlify, HostingError, netlifyAccount, type Hosting } from "@/lib/hosting/netlify";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/* « Héberger mon site moi-même » : relier le compte Netlify du commerçant, y envoyer le site, le mettre à jour. */

const Body = z.object({ token: z.string().trim().min(10).max(400).regex(/^[A-Za-z0-9_\-.]+$/).optional() });

function status(h: Partial<Hosting> | null) {
  return {
    connected: Boolean(h?.remote_id),
    url: h?.url ?? null,
    account: h?.account ?? null,
    lastDeployAt: h?.last_deploy_at ?? null,
    lastError: h?.last_error ?? null,
    oauth: Boolean(process.env.NETLIFY_CLIENT_ID),
  };
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { data, error } = await supabase.from("site_hosting").select("remote_id, url, account, last_deploy_at, last_error").eq("site_id", id).maybeSingle();
  if (error && error.code === "42P01") return NextResponse.json({ ...status(null), setup: false });
  return NextResponse.json({ ...status(data), setup: true });
}

/** Relie le compte (si un code est envoyé), met le site en ligne chez SiteClic pour les services, puis l'envoie chez Netlify. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const blocked = await requireSubscription(user);
  if (blocked) return blocked;
  if (!(await freePublishAllowed(user))) {
    return NextResponse.json({ error: "La mise en ligne ouvre très bientôt, avec le paiement en ligne. Votre site est bien enregistré." }, { status: 403 });
  }
  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Ce code ne ressemble pas à un code Netlify. Recopiez-le en entier (bouton « Copy » de Netlify)." }, { status: 400 });

  const { data: site } = await supabase.from("sites").select("id, name, content").eq("id", id).maybeSingle();
  if (!site) return NextResponse.json({ error: "Site introuvable." }, { status: 404 });
  const brand = ((site.content as { brand?: { name?: string } } | null)?.brand?.name || site.name || "mon-site") as string;

  const { data: existing, error: readErr } = await supabase.from("site_hosting").select("*").eq("site_id", id).maybeSingle();
  if (readErr?.code === "42P01") return NextResponse.json({ error: "Cette fonction n'est pas encore activée (code Supabase n°22 à lancer)." }, { status: 503 });
  let hosting = existing as Hosting | null;

  try {
    // 1. Nouveau code collé (ou compte relié en un bouton) : on le vérifie et on l'enregistre.
    const token = parsed.data.token;
    if (token) {
      const account = await netlifyAccount(token);
      const sameToken = hosting?.token === token;
      const row = { site_id: id, user_id: user.id, provider: "netlify", token, account, ...(sameToken ? {} : { remote_id: null, url: null, file_hashes: {} }) };
      const { data, error } = await supabase.from("site_hosting").upsert(row, { onConflict: "site_id" }).select("*").single();
      if (error) throw new HostingError("Enregistrement impossible. Réessayez dans un instant.", "site");
      hosting = data as Hosting;
    }
    if (!hosting) return NextResponse.json({ error: "Collez d'abord votre code Netlify." }, { status: 400 });

    // 2. Le site est publié chez SiteClic (pour la réservation, l'assistant, les avis…).
    const origin = new URL(request.url).origin;
    const cookie = request.headers.get("cookie") ?? "";
    const pub = await fetch(`${origin}/api/sites/${id}/publier`, { method: "POST", headers: { cookie, "x-siteclic-sans-miroir": "1" }, cache: "no-store" }).catch(() => null);
    const pubData = await pub?.json().catch(() => null);
    if (!pub?.ok || !pubData?.slug) return NextResponse.json({ error: pubData?.error || "Préparation impossible. Réessayez dans un instant." }, { status: pub?.status || 500 });

    // 3. Première fois : on crée l'adresse du site sur le compte Netlify du commerçant.
    if (!hosting.remote_id) {
      const created = await createNetlifySite(hosting.token, brand);
      const { data } = await supabase.from("site_hosting").update({ remote_id: created.id, url: created.url, file_hashes: {} }).eq("site_id", id).select("*").single();
      hosting = (data as Hosting) ?? { ...hosting, remote_id: created.id, url: created.url, file_hashes: {} };
    }

    // 4. Envoi du site.
    const done = await deployToNetlify({ supabase, siteId: id, slug: pubData.slug, hosting, origin, cookie });
    return NextResponse.json({ ...status({ ...hosting, last_deploy_at: done.deployedAt, last_error: null }), setup: true });
  } catch (err) {
    const message = err instanceof HostingError ? err.message : "L'envoi n'a pas fonctionné. Réessayez dans une minute.";
    if (!(err instanceof HostingError)) console.error("Hébergement Netlify en panne", err);
    if (hosting) await supabase.from("site_hosting").update({ last_error: message }).eq("site_id", id);
    return NextResponse.json({ error: message, code: err instanceof HostingError ? err.code : "inconnu" }, { status: 502 });
  }
}

/** Délie le compte Netlify : le site reste sur le compte du commerçant, mais SiteClic ne le met plus à jour. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const { error } = await supabase.from("site_hosting").delete().eq("site_id", id);
  if (error) return NextResponse.json({ error: "Impossible pour le moment. Réessayez." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
