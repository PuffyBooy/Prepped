"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_MENUE, adminSeiteZu, type AdminZaehler } from "@/lib/admin-menue";

/** Seitenleiste des Admin-Bereichs: vier Gruppen. Am Handy oben als aufklappbares Menü. */
export function AdminNavigation({ zaehler }: { zaehler: Partial<Record<AdminZaehler, number>> }) {
  const pfad = usePathname();
  const aktiv = adminSeiteZu(pfad);
  const liste = (
    <nav className="admin-leiste" aria-label="Admin-Menü">
      {ADMIN_MENUE.map((g) => (
        <div key={g.name} className="admin-gruppe">
          <p className="admin-gruppe-name">{g.name}</p>
          {g.seiten.map((s) => {
            const n = s.zaehler ? zaehler[s.zaehler] ?? 0 : 0;
            const hier = aktiv?.seite.href === s.href;
            return (
              <Link key={s.href} href={s.href} className={hier ? "aktiv" : undefined} aria-current={hier ? "page" : undefined}>
                <span>{s.name}</span>
                {n > 0 && <span className="admin-zahl">{n}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
  return (
    <>
      <div className="admin-leiste-gross">{liste}</div>
      <details className="admin-leiste-klein">
        <summary>
          Menü{aktiv ? ` · ${aktiv.gruppe.name} › ${aktiv.seite.name}` : ""}
        </summary>
        {liste}
      </details>
    </>
  );
}

/** Kopf jeder Admin-Seite: Gruppe als Brotkrume, Seitenname als Überschrift */
export function AdminKopf() {
  const pfad = usePathname();
  const aktiv = adminSeiteZu(pfad);
  return (
    <header className="admin-kopf">
      <p className="brotkrumen klein">
        <Link href="/admin">Admin</Link>
        {aktiv && aktiv.seite.href !== "/admin" && (
          <>
            <span aria-hidden> / </span>
            <span>{aktiv.gruppe.name}</span>
          </>
        )}
      </p>
      <h1>{aktiv && aktiv.seite.href !== "/admin" ? aktiv.seite.name : "Admin"}</h1>
    </header>
  );
}
