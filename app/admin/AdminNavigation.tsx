"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Ikon from "@/components/Ikon";
import { ADMIN_BEREICHE, adminSeiteZu, type AdminZaehler } from "@/lib/admin-menue";

type Zaehler = Partial<Record<AdminZaehler, number>>;

/** Seitenleiste des Admin-Bereichs: Bereiche nach lib/admin-menue.ts, unten Server und System. Am Handy oben als aufklappbares Menü. */
export function AdminNavigation({ zaehler, anzahl }: { zaehler: Zaehler; anzahl: Record<string, number> }) {
  const pfad = usePathname();
  const aktiv = adminSeiteZu(pfad);
  const eintrag = (b: (typeof ADMIN_BEREICHE)[number]) => {
    const n = b.zaehler ? (zaehler[b.zaehler] ?? 0) : 0;
    const hier = aktiv?.bereich.name === b.name;
    return (
      <Link key={b.name} href={b.href} className={hier ? "aktiv" : undefined} aria-current={hier ? "page" : undefined}>
        <span className="admin-leiste-name">
          <Ikon name={b.symbol} groesse={18} />
          {b.name}
        </span>
        {n > 0 ? <span className="admin-zahl">{n}</span> : anzahl[b.name] !== undefined ? <span className="admin-anzahl">{anzahl[b.name]}</span> : null}
      </Link>
    );
  };
  const liste = (
    <nav className="admin-leiste" aria-label="Admin-Menü">
      <div className="admin-gruppe">{ADMIN_BEREICHE.filter((b) => !b.unten).map(eintrag)}</div>
      <div className="admin-gruppe admin-unten">{ADMIN_BEREICHE.filter((b) => b.unten).map(eintrag)}</div>
    </nav>
  );
  return (
    <>
      <div className="admin-leiste-gross">{liste}</div>
      <details className="admin-leiste-klein">
        <summary>Admin{aktiv && aktiv.bereich.href !== "/admin" ? ` › ${aktiv.bereich.name}` : ""}</summary>
        {liste}
      </details>
    </>
  );
}

/** Kopf jeder Admin-Seite: Brotkrume, Überschrift (außer auf Detailseiten), „+ Neu“ und Tabs des Bereichs */
export function AdminKopf({ zaehler, neu }: { zaehler: Zaehler; neu: React.ReactNode }) {
  const pfad = usePathname();
  const aktiv = adminSeiteZu(pfad);
  const bereich = aktiv?.bereich;
  const tabs = bereich && bereich.seiten.length > 1 ? bereich.seiten : null;
  return (
    <header className="admin-kopf">
      <div className="admin-kopf-zeile">
        <div className="stapel" style={{ gap: 2, minWidth: 0 }}>
          <p className="brotkrumen klein">
            <Link href="/admin">Admin</Link>
            {bereich && bereich.href !== "/admin" && (
              <>
                <span aria-hidden> / </span>
                <Link href={bereich.href}>{bereich.name}</Link>
              </>
            )}
          </p>
          {!aktiv?.detail && <h1>{pfad === "/admin/suche" ? "Suche" : bereich?.href === "/admin" || !bereich ? "Übersicht" : tabs ? (aktiv?.seite.name === tabs[0].name ? bereich.name : aktiv?.seite.name) : bereich.name}</h1>}
        </div>
        {neu}
      </div>
      {tabs && !aktiv?.detail && (
        <nav className="admin-tabs" aria-label={`${bereich?.name}: Bereiche`}>
          {tabs.map((t) => {
            const n = t.zaehler ? (zaehler[t.zaehler] ?? 0) : 0;
            const hier = aktiv?.seite.href === t.href;
            return (
              <Link key={t.href} href={t.href} className={hier ? "aktiv" : undefined} aria-current={hier ? "page" : undefined}>
                {t.name}
                {n > 0 && <span className="admin-zahl">{n}</span>}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
