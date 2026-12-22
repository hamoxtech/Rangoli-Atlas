import Image from "next/image";

/**
 * Square artwork frame. Placeholder images get a visible label so they are
 * never mistaken for real designs.
 */
export default function ArtworkImage({ image, sizes, preload = false, className = "" }) {
  return (
    <div className={`relative aspect-square overflow-hidden bg-paper-deep ${className}`}>
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={sizes}
        preload={preload}
        unoptimized
        className="size-full object-cover"
      />
      {image.placeholder && (
        <span className="absolute top-2 left-2 bg-ink/80 px-2 py-0.5 text-[0.7rem] font-semibold tracking-wider text-paper uppercase">
          Placeholder
        </span>
      )}
    </div>
  );
}
