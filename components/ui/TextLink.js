import Link from "next/link";
import Icon from "@/components/ui/Icon";

/** Understated "View all →" style link. */
export default function TextLink({ href, children, className = "" }) {
  return (
    <Link
      href={href}
      className={`group inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-terracotta hover:text-terracotta-strong ${className}`}
    >
      {children}
      <Icon name="arrowRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
