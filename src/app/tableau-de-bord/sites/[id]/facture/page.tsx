import type { Metadata } from "next";
import { printSite } from "@/lib/site/print-site";
import { createClient } from "@/lib/supabase/server";
import { InvoiceEditor } from "./InvoiceEditor";

export const metadata: Metadata = { title: "Facture · SiteClic" };
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ demande?: string }> };

/** Facture pour une commande d'entreprise (option « Commandes des entreprises »), avec les mentions légales du commerçant. */
export default async function InvoicePage({ params, searchParams }: Props) {
  const { id } = await params;
  const { demande } = await searchParams;
  const { content: c } = await printSite(id);
  let r: { name: string; service: string; message: string; people: number; day: string; email: string } | null = null;
  if (demande && /^[0-9a-f-]{36}$/.test(demande)) {
    const supabase = await createClient();
    const { data } = await supabase.from("reservations").select("name, service, message, people, day, email").eq("id", demande).eq("site_id", id).maybeSingle();
    r = data;
  }
  const [company = "", what = ""] = (r?.service ?? "").split(" · ");
  const siret = r?.message.match(/SIRET : ([\d ]+)/)?.[1]?.trim() ?? "";
  const where = r?.message.match(/Livraison : ([^·]+)/)?.[1]?.trim() ?? "";
  // Identité de l'entreprise : remplie par les mentions légales automatiques (à la mise en ligne), si présentes.
  const g = (c as { legal?: { company?: string; form?: string; siret?: string; vat?: string; address?: string } }).legal;
  return (
    <InvoiceEditor id={id}
      seller={{ name: g?.company || c.brand.name, form: g?.form ?? "", siret: g?.siret ?? "", vat: g?.vat ?? "", address: g?.address || c.contact.address, phone: c.contact.phone, email: c.contact.email }}
      buyer={{ company, contact: r?.name ?? "", siret, address: where, email: r?.email ?? "" }}
      line={{ label: what ? `${what}${r?.day ? ` · ${new Date(`${r.day}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "UTC" })}` : ""}` : "", qty: r?.people ?? 1 }} />
  );
}
