import { NextResponse } from "next/server";
// Only slugs are needed here, so this reads the JSON directly instead of
// going through lib/data.js (which validates and indexes everything).
import designs from "@/data/designs.json";

const SLUGS = new Set(designs.map((design) => design.slug));

/**
 * Real 404s for design URLs that don't exist. With Cache Components, unknown
 * /kolam/<slug> paths are rendered at request time and the not-found page
 * streams with a 200 status (plus noindex). Rewriting them to a path no
 * route matches makes Next.js serve its static not-found page with a 404.
 */
export function proxy(request) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (SLUGS.has(slug)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/__not-found", request.url));
}

export const config = {
  matcher: "/kolam/:slug",
};
