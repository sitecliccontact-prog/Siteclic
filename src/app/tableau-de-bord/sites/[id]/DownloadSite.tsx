"use client";

import Link from "next/link";
import { useState } from "react";
import { makeZip, type ZipEntry } from "@/lib/zip";

type Prepared = { name: string; slug: string; html: string; files: { url: string; name: string }[]; content: unknown; error?: string };

const README = (name: string) => `${name} : votre site, téléchargé depuis SiteClic
=====================================================

Ce dossier contient tout votre site. Il vous appartient.

- index.html : la page de votre site. Ouvrez-la pour la voir.
- photos/, videos/, polices/ : les images, vidéos et polices du site.
- contenu-du-site.json : tous vos textes, prix, horaires et réglages (lisible par n'importe quel développeur).

Pour mettre ce site en ligne ailleurs, donnez simplement ce dossier à votre nouvel hébergeur ou à un développeur :
c'est une page web classique, qui fonctionne sans SiteClic.

Remarque : la réservation, les commandes et l'assistant IA ont besoin des serveurs SiteClic.
Dans cette copie, ils sont remplacés par vos coordonnées (téléphone, adresse, e-mail).
`;

/** « Télécharger mon site » : le site entier dans un fichier .zip (promesse des conditions de vente). */
export function DownloadSite({ id }: { id: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [step, setStep] = useState("");
  const [error, setError] = useState("");

  async function go() {
    setState("busy");
    setError("");
    setStep("Préparation de la page…");
    const res = await fetch(`/api/sites/${id}/telecharger`, { cache: "no-store" }).catch(() => null);
    const d: Prepared | null = await res?.json().catch(() => null);
    if (!res?.ok || !d?.html) {
      setError(d?.error || "Téléchargement impossible. Vérifiez votre connexion.");
      setState("idle");
      return;
    }
    let html = d.html;
    const entries: ZipEntry[] = [];
    let i = 0;
    for (const f of d.files) {
      i++;
      setStep(`Récupération des photos… ${i}/${d.files.length}`);
      const blob = await fetch(f.url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      if (!blob) continue; // gardée en lien Internet si elle ne peut pas être récupérée
      entries.push({ name: f.name, data: new Uint8Array(blob) });
      html = html.split(f.url).join(f.name).split(f.url.replace(/&/g, "&amp;")).join(f.name);
    }
    setStep("Création du fichier…");
    entries.unshift(
      { name: "index.html", data: html },
      { name: "contenu-du-site.json", data: JSON.stringify(d.content, null, 2) },
      { name: "LISEZ-MOI.txt", data: README(d.name) },
    );
    const zip = makeZip(entries.map((e) => ({ ...e, name: `${d.slug}/${e.name}` })));
    const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${d.slug}-site.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setState("done");
  }

  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="font-medium">Télécharger mon site</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Votre site vous appartient. Récupérez-le en entier (page, photos, textes) dans un fichier .zip, à tout moment, même si vous arrêtez SiteClic.{" "}
        <Link href="/cgv#telecharger" className="underline underline-offset-2">Nos engagements</Link>
      </p>
      <button onClick={go} disabled={state === "busy"}
        className="mt-3 w-full rounded-full border border-line py-2.5 text-sm font-medium hover:border-clic disabled:opacity-50">
        {state === "busy" ? step : state === "done" ? "Téléchargé ✓ Télécharger à nouveau" : "Télécharger mon site (.zip)"}
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}
