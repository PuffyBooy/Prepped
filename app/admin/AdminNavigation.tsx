"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Ikon from "@/components/Ikon";
import { ADMIN_BEREICHE, adminSeiteZu, type AdminBereich, type AdminZaehler } from "@/lib/admin-menue";
import { useSprache } from "@/components/SprachKontext";
import { navName, TEXTE } from "./texte";

type Zaehler = Partial<Record<AdminZaehler, number>>;
type Eintrag = Pick<AdminBereich, "name" | "href" | "symbol" | "zaehler">;

/** Klassen hat in lib/admin-menue.ts keinen eigenen Bereich (Reiter unter Schulen), steht aber in der Leiste unter „Menschen“ */
const KLASSEN: Eintrag = { name: "Klassen", href: "/admin/klassen", symbol: "klassen" };
/** Etappe 6.3: vier Gruppen statt einer langen Liste (Server/System wandern aus dem Abseits in „Technik“) */
const GRUPPEN: { name: string; eintraege: string[] }[] = [
  { name: "Betrieb", eintraege: ["Übersicht", "Postfach"] },
  { name: "Menschen", eintraege: ["Schulen", "Personen", "Klassen"] },
  { name: "Angebot", eintraege: ["Pläne", "KI", "Inhalte", "Medien"] },
  { name: "Technik", eintraege: ["Server", "System"] },
];

function gruppen(): { name: string; eintraege: Eintrag[] }[] {
  const alle = new Map<string, Eintrag>([...ADMIN_BEREICHE.map((b) => [b.name, b] as const), [KLASSEN.name, KLASSEN]]);
  const liste = GRUPPEN.map((g) => ({ name: g.name, eintraege: g.eintraege.map((n) => alle.get(n)).filter((e): e is Eintrag => Boolean(e)) }));
  // ein neuer Bereich ohne Gruppe landet unter „Betrieb“
  const vergeben = new Set(GRUPPEN.flatMap((g) => g.eintraege));
  liste[0].eintraege.push(...ADMIN_BEREICHE.filter((b) => !vergeben.has(b.name)));
  return liste;
}

/** Seitenleiste des Admin-Bereichs in vier Gruppen (Icons links, Zahl rechts). Am Handy eine waagrecht wischbare Pillen-Reihe. */
export function AdminNavigation({ zaehler, anzahl }: { zaehler: Zaehler; anzahl: Record<string, number> }) {
  const pfad = usePathname();
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const aktiv = adminSeiteZu(pfad);
  const inKlassen = pfad === KLASSEN.href || pfad.startsWith(KLASSEN.href + "/");
  const istHier = (e: Eintrag) => (e === KLASSEN ? inKlassen : !inKlassen && aktiv?.bereich.name === e.name);
  const zahl = (e: Eintrag) => {
    const n = e.zaehler ? (zaehler[e.zaehler] ?? 0) : 0;
    return n > 0 ? <span className="admin-zahl">{n}</span> : anzahl[e.name] !== undefined ? <span className="admin-anzahl">{anzahl[e.name]}</span> : null;
  };
  const eintrag = (e: Eintrag) => {
    const hier = istHier(e);
    return (
      <Link key={e.name} href={e.href} className={hier ? "aktiv" : undefined} aria-current={hier ? "page" : undefined}>
        <span className="admin-leiste-name">
          <Ikon name={e.symbol} groesse={18} />
          {navName(e.name, sprache)}
        </span>
        {zahl(e)}
      </Link>
    );
  };
  const liste = gruppen();
  return (
    <>
      <div className="admin-leiste-gross">
        <nav className="admin-leiste" aria-label={t.menue}>
          {liste.map((g) => (
            <div key={g.name} className="admin-gruppe">
              <p className="admin-gruppe-name">{navName(g.name, sprache)}</p>
              {g.eintraege.map(eintrag)}
            </div>
          ))}
        </nav>
      </div>
      <nav className="la-admin-pillen" aria-label={t.menue}>
        {liste
          .flatMap((g) => g.eintraege)
          .map((e) => {
            const hier = istHier(e);
            return (
              <Link key={e.name} href={e.href} className={hier ? "aktiv" : undefined} aria-current={hier ? "page" : undefined}>
                <Ikon name={e.symbol} groesse={16} />
                {navName(e.name, sprache)}
                {e.zaehler && (zaehler[e.zaehler] ?? 0) > 0 && <span className="admin-zahl">{zaehler[e.zaehler]}</span>}
              </Link>
            );
          })}
      </nav>
    </>
  );
}

/** Kopf jeder Admin-Seite: Brotkrume, Überschrift (außer auf Detailseiten), „+ Neu“ und Tabs des Bereichs */
export function AdminKopf({ zaehler, neu, status }: { zaehler: Zaehler; neu: React.ReactNode; status?: { ki: boolean; mail: boolean } }) {
  const pfad = usePathname();
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const aktiv = adminSeiteZu(pfad);
  const bereich = aktiv?.bereich;
  const tabs = bereich && bereich.seiten.length > 1 ? bereich.seiten : null;
  return (
    <header className="admin-kopf">
      <div className="admin-kopf-zeile">
        <div className="stapel" style={{ gap: 2, minWidth: 0 }}>
          <p className="la-kicker brotkrumen">
            <Link href="/admin">{t.admin}</Link>
            {bereich && bereich.href !== "/admin" && (
              <>
                <span aria-hidden> / </span>
                <Link href={bereich.href}>{navName(bereich.name, sprache)}</Link>
              </>
            )}
          </p>
          {!aktiv?.detail && (
            <div className="la-h1-zeile">
              <h1>{navName(pfad === "/admin/suche" ? "Suche" : bereich?.href === "/admin" || !bereich ? "Übersicht" : tabs ? (aktiv?.seite.name === tabs[0].name ? bereich.name : (aktiv?.seite.name ?? "")) : bereich.name, sprache)}</h1>
              {status && pfad === "/admin/ki" && <span className={`abz ${status.ki ? "live" : "warn la-punkt"}`} id="kopf-status">{status.ki ? t.kiAn : t.kiAus}</span>}
              {status && pfad === "/admin/email" && <span className={`abz ${status.mail ? "live" : "warn la-punkt"}`} id="kopf-status">{status.mail ? t.mailAn : t.mailAus}</span>}
            </div>
          )}
        </div>
        {neu}
      </div>
      {tabs && !aktiv?.detail && (
        <nav className="admin-tabs" aria-label={t.tabsLabel(navName(`${bereich?.name}`, sprache))}>
          {tabs.map((t) => {
            const n = t.zaehler ? (zaehler[t.zaehler] ?? 0) : 0;
            const hier = aktiv?.seite.href === t.href;
            return (
              <Link key={t.href} href={t.href} className={hier ? "aktiv" : undefined} aria-current={hier ? "page" : undefined}>
                {navName(t.name, sprache)}
                {n > 0 && <span className="admin-zahl">{n}</span>}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
