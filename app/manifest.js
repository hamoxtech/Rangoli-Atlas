import { SITE, THEME_COLOR } from "@/constants/site";

export default function manifest() {
  return {
    name: SITE.name,
    short_name: SITE.shortName,
    description: SITE.description,
    id: "/",
    lang: "en-IN",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: THEME_COLOR,
    theme_color: THEME_COLOR,
    categories: ["lifestyle", "education", "entertainment"],
    // Long-press menu on the installed app icon.
    shortcuts: [
      { name: "Explore designs", short_name: "Explore", url: "/designs", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Saved designs", short_name: "Saved", url: "/favourites", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
