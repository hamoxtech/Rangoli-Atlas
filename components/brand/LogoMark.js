const DOTS = [8, 16, 24].flatMap((y) => [8, 16, 24].map((x) => [x, y]));

/**
 * Brand mark: a 3×3 dot grid with a single line around the centre.
 * It is a logo, not a catalogued Kolam design.
 */
export default function LogoMark({ className = "size-8", title }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {DOTS.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.6" fill="currentColor" />
      ))}
      <path
        d="M16 11.75Q20.25 11.75 20.25 16Q20.25 20.25 16 20.25Q11.75 20.25 11.75 16Q11.75 11.75 16 11.75Z"
        fill="none"
        stroke="var(--terracotta)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
