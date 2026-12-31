"use client";

import { useCallback, useEffect, useState } from "react";
import { CAP_CENTS, FILM_CENTS, IMAGE_CENTS, type TradeVideo } from "@/lib/site/trade-videos";

const dollars = (c: number) => `${(c / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2 })} $`;
const WAIT: Partial<Record<TradeVideo["step"], string>> = {
  image: "L'IA prépare l'image du burger. Compte environ une minute.",
  depart: "L'IA prépare le début de la vidéo.",
  lancement: "L'IA lance la vidéo.",
  video: "L'IA tourne la vidéo. Compte 2 à 4 minutes.",
};

/** « Vidéo burger » : une seule vidéo, faite par l'IA de SiteClic, pour tous les sites de burgers. */
export function TradeVideos({ initial }: { initial: TradeVideo[] }) {
  const [rows, setRows] = useState(initial);
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const spent = rows.reduce((t, r) => t + r.cost_cents, 0);
  const row = rows[0];
  const waiting = row ? WAIT[row.step] : undefined;
  const canImage = spent + IMAGE_CENTS <= CAP_CENTS;
  const canFilm = spent + FILM_CENTS <= CAP_CENTS;

  const call = useCallback(async (body?: object) => {
    const res = await fetch("/api/proprietaire/videos-metier", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" }).catch(() => null);
    const d = await res?.json().catch(() => null);
    if (d?.rows) setRows(d.rows);
    setMsg(res?.ok ? "" : d?.error ?? "Pas de connexion. Réessaie dans un instant.");
  }, []);

  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => void call(), 6000);
    return () => clearInterval(t);
  }, [waiting, call]);

  async function send(body: object) {
    setSending(true);
    await call(body);
    setSending(false);
  }

  const main = "w-full rounded-full bg-clic py-3 text-sm font-medium text-onclic disabled:opacity-40";
  const second = "w-full rounded-full border border-line py-3 text-sm font-medium disabled:opacity-40";

  return (
    <div id="video-burger" className="scroll-mt-6 rounded-2xl border border-clic/40 bg-card p-4">
      <p className="font-medium">Vidéo burger</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">Une seule vidéo, faite par l&apos;IA de SiteClic, pour tous les sites de burgers. Elle n&apos;est payée qu&apos;une fois.</p>

      {row?.last_url && row.step !== "pret" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.last_url} alt="Image du burger faite par l'IA" width={1920} height={1080} className="mt-4 aspect-video w-full rounded-xl object-cover" />
      )}
      {row?.step === "pret" && <video src={row.src} poster={row.first_url} controls playsInline muted className="mt-4 aspect-video w-full rounded-xl object-cover" />}

      <div className="mt-4 space-y-2">
        {waiting && <p role="status" className="flex items-center gap-3 rounded-xl bg-cream p-3 text-sm"><span aria-hidden className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-clic border-t-transparent" />{waiting} Garde cette page ouverte.</p>}
        {row?.step === "erreur" && <p className="text-sm">La vidéo n&apos;a pas marché cette fois. Tu peux recommencer.</p>}
        {row?.step === "pret" && <p className="text-sm">La vidéo est prête. Dis-le à Claude : il la vérifie, puis il la met sur les sites.</p>}
        {row?.step === "choix" && <button type="button" disabled={sending || !canFilm} onClick={() => send({ film: row.id })} className={main}>Ce burger me plaît, faire la vidéo ({dollars(FILM_CENTS)})</button>}
        {!waiting && (
          <button type="button" disabled={sending || !canImage} onClick={() => send({ trade: "burger" })} className={!row || row.step === "erreur" ? main : second}>
            {!row || row.step === "erreur" ? "Faire l'image du burger" : "Faire un autre burger"} ({dollars(IMAGE_CENTS)})
          </button>
        )}
      </div>
      {msg && <p role="alert" className="mt-2 text-sm">{msg}</p>}
      <p className="mt-3 text-xs text-muted">Dépensé : {dollars(spent)} sur {dollars(CAP_CENTS)} au maximum. Au-delà, rien ne part.</p>
    </div>
  );
}
