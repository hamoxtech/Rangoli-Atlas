import { SITE } from "@/constants/site";

export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/offline", "/favourites"] },
    sitemap: new URL("/sitemap.xml", SITE.url).toString(),
  };
}
