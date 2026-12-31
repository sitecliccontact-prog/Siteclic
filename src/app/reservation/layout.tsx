import type { Viewport } from "next";

/* Pages publiques des commerçants : hors de la palette de SiteClic (voir .site-client dans globals.css). */
export const viewport: Viewport = { themeColor: "#0b0b0d" };

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className="site-client">{children}</div>;
}
