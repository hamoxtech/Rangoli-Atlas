/**
 * Artwork files: where originals and public derivatives live, formats, card
 * images, downloads and the watermark rules. Shared by the validator, the
 * image pipeline (scripts/process-images.mjs) and the UI.
 *
 * Originals live outside public/, in assets/source-images/<folder>/, and are
 * never served. The pipeline writes the only files pages use:
 *   /images/<folder>/<slug>.webp            main image (design page, viewer)
 *   /images/thumbnails/<slug>.webp          card image
 *   /images/<folder>/<slug>-print.png|jpg   the Download button's file
 */
import { SITE } from "../constants/site.js";

/** Original source images, relative to the project root. Not served. */
export const SOURCE_ROOT = "assets/source-images/";
/** Source folders; each maps to the public folder of the same name. */
export const SOURCE_FOLDERS = ["kolams", "rangolis", "festivals"];
export const PUBLIC_IMAGE_ROOT = "/images/";
export const THUMBNAIL_FOLDER = "thumbnails";
/** Formats the pipeline reads from assets/source-images. */
export const SOURCE_FORMATS = ["svg", "png", "jpg", "jpeg", "webp", "avif", "tif", "tiff", "gif"];

export const WATERMARK_POSITIONS = ["bottom-right", "bottom-centre", "bottom-left"];
/** text: letters with a soft shadow. outline: a firmer halo, for busy artwork. plate: a faint band behind the letters. */
export const WATERMARK_STYLES = ["text", "outline", "plate"];
export const DEFAULT_WATERMARK = { position: "bottom-right", style: "text" };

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

/** The source folder of a design ("kolams"), from source.file. */
export function sourceFolder(design) {
  return design.source?.file?.split("/")[0];
}

/**
 * The public files the pipeline makes for a design. The download is PNG
 * when the source is vector or has transparency, otherwise JPEG; pass
 * `downloadExtension` once known.
 */
export function derivativePaths(design, downloadExtension = "png") {
  const folder = `${PUBLIC_IMAGE_ROOT}${sourceFolder(design)}/`;
  return {
    main: `${folder}${design.slug}.webp`,
    thumbnail: `${PUBLIC_IMAGE_ROOT}${THUMBNAIL_FOLDER}/${design.slug}.webp`,
    download: `${folder}${design.slug}-print.${downloadExtension}`,
  };
}

/** The public image of an alternate colourway: /images/<folder>/<slug>-<id>.webp. */
export function variantPath(design, variant) {
  return `${PUBLIC_IMAGE_ROOT}${sourceFolder(design)}/${design.slug}-${variant.id}.webp`;
}

/**
 * Whether the Rangoli Atlas watermark may be added to a design's images.
 *
 * - Owned artwork (author Rangoli Atlas, licence "original"): yes, unless
 *   credit.watermark is false.
 * - Anyone else's work: only with credit.watermark: true, recorded when the
 *   artist has agreed in writing. Branding someone's work without consent
 *   would misrepresent who made it.
 * - Licences forbidding modification (NoDerivatives): never.
 * Images that aren't watermarked are still resized and published unaltered.
 */
export function watermarkPolicy(design) {
  const { credit = {} } = design;
  if (/(^|-)ND(-|$)/i.test(credit.license ?? "")) return { apply: false, owned: false, reason: "the licence forbids modification" };
  const owned = credit.author === SITE.name && credit.license === "original";
  if (credit.watermark === false) return { apply: false, owned, reason: "credit.watermark is false" };
  if (owned) return { apply: true, owned, reason: `owned by ${SITE.name}` };
  if (credit.watermark === true) return { apply: true, owned, reason: "the artist's permission is recorded" };
  return { apply: false, owned, reason: "third-party artwork without recorded permission to watermark" };
}

/** Watermark placement and style for a design, with defaults. */
export function watermarkOptions(design) {
  return { ...DEFAULT_WATERMARK, ...(design.source?.watermark ?? {}) };
}

/** The image shown on cards: the thumbnail, else the artwork. */
export function cardImage(design) {
  const { artwork, thumbnail } = design;
  return thumbnail ? { ...thumbnail, alt: artwork.alt } : artwork;
}

/** What the Download button offers: the download file, else the artwork. */
export function downloadFor(design) {
  const file = design.download ?? design.artwork;
  const format = imageFormat(file.src);
  const size = file.width && file.height ? `${file.width} × ${file.height} px ${format.label}. ` : "";
  return {
    src: file.src,
    filename: `${design.slug}.${format.extension}`,
    label: `Download ${format.label}`,
    note: format.vector
      ? "Free to download. SVG files print sharp at any size."
      : `${size}Free to download for personal use and practice.`,
  };
}
