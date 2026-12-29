import { NextResponse } from "next/server";
import { z } from "zod";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { billingEnabled, stripe } from "@/lib/billing/stripe";
import { sendEmail } from "@/lib/email";
import { isTeam } from "@/lib/team";
import { createClient } from "@/lib/supabase/server";
import { notReadyResponse } from "@/lib/not-ready-server";

/* « Mon compte » : préférence e-mails (PATCH) et suppression définitive du compte (DELETE). */

const Prefs = z.object({ emailNotify: z.boolean().optional(), shopName: z.string().trim().min(1).max(80).optional() });

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const parsed = Prefs.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Réglage invalide." }, { status: 400 });
  if (parsed.data.shopName !== undefined) {
    const { error } = await supabase.auth.updateUser({ data: { shop_name: parsed.data.shopName } });
    if (error) return NextResponse.json({ error: "Le nom n'a pas pu être enregistré. Réessayez." }, { status: 503 });
  }
  if (parsed.data.emailNotify === undefined) return NextResponse.json({ ok: true });
  const { error } = await supabase.rpc("set_email_notify", { p_on: parsed.data.emailNotify });
  if (error) {
    console.error("Préférences", error);
    return await notReadyResponse("compte (SQL 18)", 503);
  }
  return NextResponse.json({ ok: true });
}

const Confirm = z.object({ confirm: z.literal("SUPPRIMER") });

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  if (!Confirm.safeParse(await request.json().catch(() => null)).success) {
    return NextResponse.json({ error: "Écrivez SUPPRIMER en majuscules pour confirmer." }, { status: 400 });
  }
  // Sécurité : le compte du propriétaire de SiteClic ne peut pas être supprimé par erreur depuis l'appli.
  if (isTeam(user) && !/\+/.test(user.email ?? "")) {
    return NextResponse.json({ error: "Le compte principal de SiteClic ne peut pas être supprimé depuis l'appli." }, { status: 403 });
  }

  // 1) Arrête les abonnements en cours (plus aucun prélèvement). Les factures restent chez Stripe (obligation comptable).
  if (billingEnabled()) {
    try {
      await cancelSubscriptions(user);
    } catch (e) {
      console.error("Résiliation avant suppression", e);
      return NextResponse.json({ error: "Impossible d'arrêter votre abonnement pour le moment. Réessayez dans un instant." }, { status: 503 });
    }
  }

  // 2) Photos et vidéos envoyées par le commerçant.
  await Promise.all([purge(supabase, "photos", user.id), purge(supabase, "videos", user.id)]).catch(() => null);

  // 3) Le compte et tout ce qui lui appartient (sites, réservations, commandes, inscrits…).
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("Suppression du compte", error);
    return await notReadyResponse("compte (SQL 18)", 503);
  }
  await supabase.auth.signOut({ scope: "local" }).catch(() => null);

  if (user.email) {
    await sendEmail({
      to: user.email,
      subject: "Votre compte SiteClic a été supprimé",
      title: "Votre compte a bien été supprimé.",
      lines: [
        "Vos sites, vos photos et les données de vos clients ont été effacés. Aucun prélèvement ne sera plus fait.",
        "Merci d'avoir essayé SiteClic. Vous pouvez revenir quand vous voulez.",
      ],
    });
  }
  return NextResponse.json({ ok: true });
}

async function cancelSubscriptions(user: User) {
  const id = user.user_metadata?.stripe_customer_id;
  if (typeof id !== "string" || !id.startsWith("cus_")) return;
  const customer = await stripe().customers.retrieve(id);
  if (customer.deleted || customer.metadata?.user_id !== user.id) return;
  const subs = await stripe().subscriptions.list({ customer: id, status: "all", limit: 20 });
  for (const s of subs.data) {
    if (!["canceled", "incomplete_expired"].includes(s.status)) await stripe().subscriptions.cancel(s.id);
  }
}

/** Efface tous les fichiers du dossier <compte>/ d'un espace de stockage (sous-dossiers compris). */
async function purge(supabase: SupabaseClient, bucket: string, prefix: string, depth = 0): Promise<void> {
  if (depth > 3) return;
  const { data } = await supabase.storage.from(bucket).list(prefix, { limit: 1000 });
  if (!data?.length) return;
  const files = data.filter((f) => f.id).map((f) => `${prefix}/${f.name}`);
  const folders = data.filter((f) => !f.id).map((f) => `${prefix}/${f.name}`);
  if (files.length) await supabase.storage.from(bucket).remove(files);
  for (const f of folders) await purge(supabase, bucket, f, depth + 1);
}
