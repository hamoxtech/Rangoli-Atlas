"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function isActivePath(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Navigation list that marks the current section with aria-current. */
export default function NavLinks({ items, className = "", linkClassName = "", onNavigate }) {
  const pathname = usePathname();

  return (
    <ul className={className}>
      {items.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`${linkClassName} ${active ? "text-terracotta" : "text-ink hover:text-terracotta"}`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
