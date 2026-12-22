import Link from "next/link";

export const BUTTON_BASE =
  "inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap px-5 text-[0.95rem] font-semibold tracking-wide transition-colors";

export const BUTTON_VARIANTS = {
  primary: "bg-terracotta text-white hover:bg-terracotta-strong",
  secondary: "border border-ink/25 text-ink hover:border-ink hover:bg-paper-raised",
  light: "bg-paper text-maroon hover:bg-paper-raised",
  outlineLight: "border border-paper/40 text-paper hover:border-paper",
};

/** A link styled as a button. Use for navigation, never for actions. */
export default function ButtonLink({ href, variant = "primary", className = "", children, ...props }) {
  return (
    <Link href={href} className={`${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${className}`} {...props}>
      {children}
    </Link>
  );
}
