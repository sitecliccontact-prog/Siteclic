import { NextResponse } from "next/server";

/* Lien entre le site et l'appli Android (Google Play). Sans lui, l'appli s'ouvre avec une barre d'adresse en haut.
   Empreinte(s) à mettre dans Vercel : ANDROID_SHA256 = « AA:BB:… » (plusieurs séparées par des virgules).
   Elle se trouve dans Play Console → Intégrité de l'appli → Signature de l'appli (« Empreinte du certificat SHA-256 »). */

export const dynamic = "force-dynamic";

export function GET() {
  const prints = (process.env.ANDROID_SHA256 ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
  const body = prints.length
    ? [{
        relation: ["delegate_permission/common.handle_all_urls"],
        target: { namespace: "android_app", package_name: "fr.siteclic.app", sha256_cert_fingerprints: prints },
      }]
    : [];
  return NextResponse.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
