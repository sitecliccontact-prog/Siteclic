import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Adresse publique (/s/…) d'un site en ligne, à partir de son numéro interne.
 * Sert quand quelqu'un ouvre un lien privé partagé par erreur (aperçu ou éditeur) :
 * on l'envoie sur le vrai site au lieu d'afficher « 404 ».
 */
export async function publicPathForSite(id: string): Promise<string | null> {
  if (!UUID.test(id)) return null;
  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
    const { data, error } = await supabase.rpc("site_public_slug", { p_id: id });
    if (error || typeof data !== "string" || !/^[a-z0-9-]{1,60}$/.test(data)) return null;
    return `/s/${data}`;
  } catch {
    return null;
  }
}
