import { BRAND_MARK } from "@/constants/brand-mark";

/**
 * Rangoli Atlas mark: a five-dot sikku kolam, one line forming four petals
 * that point like a compass rose, with a mustard centre. Geometry comes from
 * scripts/generate-brand.mjs, which also draws the app icons from it.
 * It is a logo, not a catalogued design.
 */
export default function LogoMark({ className = "size-8", title }) {
  const [cx, cy] = BRAND_MARK.centre;
  return (
    <svg
      viewBox={BRAND_MARK.viewBox}
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path
        d={BRAND_MARK.path}
        fill="none"
        stroke="var(--terracotta)"
        strokeWidth={BRAND_MARK.strokeWidth}
        strokeLinejoin="round"
      />
      {BRAND_MARK.dots.map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={BRAND_MARK.dotRadius}
          fill={x === cx && y === cy ? "var(--mustard)" : "currentColor"}
        />
      ))}
    </svg>
  );
}
