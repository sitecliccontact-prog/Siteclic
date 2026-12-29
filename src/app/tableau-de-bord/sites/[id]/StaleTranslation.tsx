"use client";

import { useMemo, useState } from "react";
import { LANG_LABEL, staleLangs } from "@/lib/site/stamp";
import type { SiteContent } from "@/lib/site/schema";

/* Jury 29/12 (2e passe) n°84 : les textes français ont changé, la version traduite montre encore les anciens. */
export function StaleTranslation({ id, content, toPublish, beforeSend, onDone }: {
  id: string; content: SiteContent; toPublish: boolean; beforeSend: () => Promise<void>; onDone: (t: SiteContent["translations"]) => void;
}) {
  const langs = useMemo(() => staleLangs(content), [content]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lang = langs[0];
  if (!lang) return null;
  async function redo() {
    setBusy(true);
    setError("");
    await beforeSend();
    const res = await fetch(`/api/sites/${id}/traduire?lang=${lang}`, { method: "POST" }).catch(() => null);
    const d = await res?.json().catch(() => null);
    if (res?.ok && d?.content) onDone(d.content.translations);
    else setError(d?.error || "La traduction a échoué. Réessayez.");
    setBusy(false);
  }
  return (
    <div role="status" className="shrink-0 border-b border-line bg-amber-400/10 px-4 py-3 text-sm">
      <p>Votre version {LANG_LABEL[lang]} n&apos;est plus à jour.{toPublish ? " Publiez d'abord vos changements, puis mettez-la à jour ici." : ""}</p>
      {!toPublish && (
        <button type="button" onClick={redo} disabled={busy} className="mt-2 rounded-full border border-line px-4 py-2 font-medium disabled:opacity-50">
          {busy ? "Traduction… (environ 30 secondes)" : "La mettre à jour (1 modification IA)"}
        </button>
      )}
      {error && <p className="mt-2 text-red-300">{error}</p>}
    </div>
  );
}
