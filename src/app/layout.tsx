import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Celebration } from "@/components/Celebration";
import { HelpWidget } from "@/components/HelpWidget";
import { ServiceWorker } from "@/components/ServiceWorker";
import { AppMode } from "@/components/AppMode";
import { Mesure } from "@/components/Mesure";

const inter = localFont({ src: "./fonts/Inter.woff2", weight: "100 900", variable: "--font-inter", display: "swap" });
/* Titres : Bricolage Grotesque (licence libre OFL), gardée dans le projet. Un dessin français, parent des lettres d'enseigne. */
const bricolage = localFont({ src: "./fonts/BricolageGrotesque.woff2", weight: "200 800", variable: "--font-display-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://siteclic.vercel.app"),
  title: "SiteClic · Votre site en un clic",
  description:
    "Créez le site de votre commerce avec l'IA, ou améliorez celui que vous avez déjà. Modifiez-le simplement en écrivant.",
  applicationName: "SiteClic",
  appleWebApp: { capable: true, title: "SiteClic", statusBarStyle: "black-translucent" },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "SiteClic",
    title: "SiteClic · L'élégance d'une agence. La simplicité d'un clic.",
    description: "Le site de votre commerce, créé en quelques minutes avec l'IA. Modifiez-le simplement en écrivant ou en parlant.",
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className={`${inter.variable} ${bricolage.variable} antialiased`}>
        {children}
        <ServiceWorker />
        <AppMode />
        <Celebration />
        <HelpWidget />
        <Mesure />
      </body>
    </html>
  );
}
