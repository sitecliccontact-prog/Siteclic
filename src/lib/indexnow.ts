import "server-only";
import { APP_URL } from "@/lib/email";
import { publicPath } from "@/lib/site/slug";

/* IndexNow (gratuit) : prévient Bing et les moteurs partenaires qu'un site vient d'être mis en ligne ou modifié.
   La clé n'est pas secrète : le protocole demande qu'elle soit lisible dans public/<clé>.txt. */
const KEY = "69a9ceefaad758dc82c30af8d5564c87";

/** Ne lance jamais d'erreur : un moteur de recherche en panne ne doit pas gêner la mise en ligne. */
export async function pingIndexNow(slug: string) {
  if (process.env.VERCEL_ENV !== "production") return;
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(APP_URL).host, key: KEY, keyLocation: `${APP_URL}/${KEY}.txt`, urlList: [`${APP_URL}${publicPath(slug)}`] }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("IndexNow", res.status);
  } catch (err) {
    console.error("IndexNow injoignable", err);
  }
}
