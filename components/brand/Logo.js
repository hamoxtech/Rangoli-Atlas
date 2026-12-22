import Link from "next/link";
import LogoMark from "@/components/brand/LogoMark";
import { SITE } from "@/constants/site";

export default function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex shrink-0 items-center gap-2 text-ink"
      aria-label={`${SITE.name}, home`}
    >
      <LogoMark className="size-7" />
      <span className="font-display text-[1.65rem] leading-none font-semibold tracking-tight">
        Dot <span className="text-terracotta italic">&amp;</span> Lines
      </span>
    </Link>
  );
}
