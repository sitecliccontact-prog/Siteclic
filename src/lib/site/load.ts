import "server-only";
import type { Load } from "./assistant";
import type { createClient } from "@/lib/supabase/server";

/** Réservations des 7 prochains jours (sans nom ni téléphone), pour que l'assistant sache ce qui est libre. */
export async function upcomingLoad(supabase: Awaited<ReturnType<typeof createClient>>, slug: string): Promise<Load[]> {
  const days = Array.from({ length: 7 }, (_, k) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(Date.now() + k * 86400000)));
  const rows = await Promise.all(days.map(async (day) => {
    const { data, error } = await supabase.rpc("booking_load", { p_slug: slug, p_day: day });
    if (error || !Array.isArray(data)) return [];
    return (data as { at_time: string; people: number; table_label: string }[]).map((r) => ({ day, time: r.at_time, people: r.people, table: r.table_label }));
  }));
  return rows.flat();
}

/** Réservations d'un jour (sans nom ni téléphone), pour vérifier s'il reste de la place. */
export async function dayLoad(supabase: Awaited<ReturnType<typeof createClient>>, slug: string, day: string) {
  const { data, error } = await supabase.rpc("booking_load", { p_slug: slug, p_day: day });
  if (error || !Array.isArray(data)) return [];
  return (data as { at_time: string; people: number }[]).map((r) => ({ day, time: r.at_time, people: r.people }));
}
