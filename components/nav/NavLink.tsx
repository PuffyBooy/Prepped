"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Link in der Leiste: markiert sich selbst, wenn man gerade auf dieser Seite (oder darunter) ist. */
export default function NavLink({ href, children, className = "kopf-link", genau = false }: { href: string; children: React.ReactNode; className?: string; genau?: boolean }) {
  const pfad = usePathname();
  const aktiv = href === "/" || genau ? pfad === href : pfad === href || pfad.startsWith(href + "/");
  return (
    <Link href={href} className={className} aria-current={aktiv ? "page" : undefined}>
      {children}
    </Link>
  );
}
