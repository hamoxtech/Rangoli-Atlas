import Image from "next/image";

/**
 * Square artwork frame. Artwork is SVG (a few KB, sharp at any size), so it
 * is served as-is rather than resized; width/height reserve space to avoid
 * layout shift, and off-screen images load lazily unless `eager`.
 * Use fit="contain" where nothing may be cropped. Placeholder images get a visible label so they are
 * never mistaken for real designs.
 */
export default function ArtworkImage({ image, sizes, preload = false, eager = false, fit = "cover", className = "" }) {
  return (
    <div className={`relative aspect-square overflow-hidden bg-paper-deep ${className}`}>
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={sizes}
        preload={preload}
        loading={preload || eager ? "eager" : "lazy"}
        decoding="async"
        unoptimized
        className={`size-full ${fit === "contain" ? "object-contain" : "object-cover"}`}
      />
      {image.placeholder && (
        <span className="absolute top-2 left-2 bg-ink/80 px-2 py-0.5 text-[0.7rem] font-semibold tracking-wider text-paper uppercase">
          Placeholder
        </span>
      )}
    </div>
  );
}
