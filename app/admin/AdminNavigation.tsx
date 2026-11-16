"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const SEITEN = [
  { href: "/admin", name: "Übersicht" },
  { href: "/admin/system", name: "System" },
  { href: "/admin/nutzer", name: "Nutzer" },
  { href: "/admin/einladungen", name: "Einladungen" },
  { href: "/admin/stoff", name: "Stoff" },
  { href: "/unterricht", name: "Kurse & Klassen" },
  { href: "/admin/pruefungen", name: "Prüfungen" },
  { href: "/admin/anfragen", name: "Anfragen" },
  { href: "/admin/wuensche", name: "Wünsche" },
  { href: "/admin/mitschriften", name: "Mitschriften" },
  { href: "/admin/themen", name: "Themen" },
  { href: "/admin/protokoll", name: "Protokoll" },
  { href: "/admin/einstellungen", name: "Einstellungen" },
];

export default function AdminNavigation() {
  const pfad = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin-Bereich">
      {SEITEN.map((s) => (
        <Link key={s.href} href={s.href} className={pfad === s.href ? "aktiv" : undefined}>
          {s.name}
        </Link>
      ))}
    </nav>
  );
}
