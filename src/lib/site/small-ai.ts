import "server-only";
import type { User } from "@supabase/supabase-js";
import type { createClient } from "@/lib/supabase/server";
import { isTeam } from "@/lib/team";

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Petits usages de l'IA inclus (≈ 1 centime) : 20 par jour et par compte. Renvoie un message si la limite est atteinte. */
export async function smallAiBlocked(supabase: Supa, user: User, kind: string): Promise<string | null> {
  if (isTeam(user)) return null;
  const { data, error } = await supabase.rpc("small_ai_hit", { p_kind: kind });
  if (error) return null; // texte SQL 23 pas encore passé : on laisse faire
  return data === false ? "Vous avez beaucoup utilisé l'IA aujourd'hui. Réessayez demain." : null;
}
