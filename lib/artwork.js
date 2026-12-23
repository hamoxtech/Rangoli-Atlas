/**
 * Artwork files: formats, card images and downloads. Pure (no imports), so
 * the validator, the build scripts and the UI share one definition.
 *
 * File naming (checked by the validator): every artwork file lives in
 * /artwork/designs/ and its name starts with the design's slug, e.g.
 *   nine-dot-knot.svg          the artwork (required)
 *   lotus-diya-rangoli.jpg     a photographed colour rangoli
 *   lotus-diya-rangoli-thumb.webp   optional smaller card image
 *   lotus-diya-rangoli-print.png    optional separate download
 */
export const ARTWORK_DIR = "/artwork/designs/";

export const IMAGE_FORMATS = {
  svg: { mime: "image/svg+xml", label: "SVG", vector: true },
  png: { mime: "image/png", label: "PNG", vector: false },
  jpg: { mime: "image/jpeg", label: "JPEG", vector: false },
  jpeg: { mime: "image/jpeg", label: "JPEG", vector: false },
  webp: { mime: "image/webp", label: "WebP", vector: false },
  avif: { mime: "image/avif", label: "AVIF", vector: false },
};

/** Format details from a path's extension, or null if unsupported. */
export function imageFormat(src) {
  const extension = /\.([a-z0-9]+)$/i.exec(src ?? "")?.[1]?.toLowerCase();
  return extension && IMAGE_FORMATS[extension] ? { extension, ...IMAGE_FORMATS[extension] } : null;
}

/** The image shown on cards: the optional thumbnail, else the artwork. */
export function cardImage(design) {
  const { artwork, thumbnail } = design;
  return thumbnail ? { ...thumbnail, alt: artwork.alt } : artwork;
}

/** What the Download button offers: the optional download file, else the artwork. */
export function downloadFor(design) {
  const src = design.download?.src ?? design.artwork.src;
  const format = imageFormat(src);
  return {
    src,
    filename: `${design.slug}.${format.extension}`,
    label: `Download ${format.label}`,
    note: format.vector
      ? "Free to download. SVG files print sharp at any size."
      : "Free to download for personal use and practice.",
  };
}
