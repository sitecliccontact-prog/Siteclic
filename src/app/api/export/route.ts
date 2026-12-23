import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/* Export Excel (fichier CSV lisible par Excel, Google Sheets, Numbers) : réservations, commandes ou inscrits. */

type Row = Record<string, unknown>;
const KINDS = {
  reservations: { table: "reservations", file: "reservations", cols: "site_id, day, time, name, phone, people, status, kind, service, table_label, message, created_at" },
  commandes: { table: "orders", file: "commandes", cols: "site_id, created_at, name, phone, pickup, items, total, status, note" },
  inscrits: { table: "subscribers", file: "inscrits", cols: "site_id, contact, kind, created_at" },
} as const;

/** Une cellule : guillemets doublés, et pas de formule (=, +, -, @) qui s'exécuterait dans Excel. */
function cell(v: unknown) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const paris = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
const euros = (c: number) => (c / 100).toFixed(2).replace(".", ",");

export async function GET(request: Request) {
  const quoi = new URL(request.url).searchParams.get("quoi") as keyof typeof KINDS | null;
  const kind = quoi && KINDS[quoi];
  if (!kind) return NextResponse.json({ error: "Export inconnu." }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });

  const [{ data: sites }, { data, error }] = await Promise.all([
    supabase.from("sites").select("id, name"),
    supabase.from(kind.table).select(kind.cols).order("created_at", { ascending: false }).limit(5000),
  ]);
  if (error) return NextResponse.json({ error: "Pas encore activé dans Supabase." }, { status: 503 });
  const names = Object.fromEntries((sites ?? []).map((s) => [s.id, s.name as string]));
  const rows = (data ?? []) as unknown as Row[];

  let head: string[];
  let lines: unknown[][];
  if (quoi === "reservations") {
    head = ["Site", "Jour", "Heure", "Nom", "Téléphone", "Personnes", "Statut", "Type", "Prestation", "Table", "Message", "Reçue le"];
    lines = rows.filter((r) => r.status !== "a_payer").map((r) => [names[r.site_id as string], r.day, r.time, r.name, r.phone, r.people, r.status, r.kind === "rdv" ? "Rendez-vous" : "Table", r.service, r.table_label, r.message, paris(r.created_at as string)]);
  } else if (quoi === "commandes") {
    head = ["Site", "Reçue le", "Nom", "Téléphone", "Retrait", "Articles", "Total (€)", "Statut", "Note"];
    lines = rows.map((r) => {
      const items = Array.isArray(r.items) ? (r.items as { name?: string; qty?: number }[]).map((i) => `${i.qty ?? 1} × ${i.name ?? ""}`).join(", ") : "";
      return [names[r.site_id as string], paris(r.created_at as string), r.name, r.phone, r.pickup, items, euros(Number(r.total) || 0), r.status, r.note];
    });
  } else {
    head = ["Site", "Contact", "Type", "Inscrit le"];
    lines = rows.map((r) => [names[r.site_id as string], r.contact, r.kind === "sms" ? "SMS" : "E-mail", paris(r.created_at as string)]);
  }
  // Point-virgule + BOM : Excel en français ouvre le fichier directement avec les accents.
  const csv = "﻿" + [head, ...lines].map((l) => l.map(cell).join(";")).join("\r\n");
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="siteclic-${kind.file}-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
