import "server-only";
import type { User } from "@supabase/supabase-js";
import type { createClient } from "@/lib/supabase/server";
import { isTeam } from "@/lib/team";
import { allow, DAY } from "@/lib/rate";

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Petits usages de l'IA inclus (≈ 1 centime) : 20 par jour et par compte. Renvoie un message si la limite est atteinte. */
export async function smallAiBlocked(supabase: Supa, user: User, kind: string): Promise<string | null> {
  if (isTeam(user)) return null;
  const { data, error } = await supabase.rpc("small_ai_hit", { p_kind: kind });
  // Jury-500 n°386 : si le compteur ne répond pas, on ne laisse plus tout passer : 5 essais par jour au plus.
  if (error) {
    console.error("Compteur des petits usages de l'IA indisponible", error);
    return (await allow(`small-ai-secours:${user.id}`, 5, DAY)) ? null : "Vous avez beaucoup utilisé l'IA aujourd'hui. Réessayez demain.";
  }
  return data === false ? "Vous avez beaucoup utilisé l'IA aujourd'hui. Réessayez demain." : null;
}
