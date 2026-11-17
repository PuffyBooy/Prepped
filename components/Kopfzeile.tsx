import Link from "next/link";
import Abmelden from "@/components/Abmelden";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import Menue from "@/components/Menue";
import Befehle, { type Befehl } from "@/components/nav/Befehle";
import NavLink from "@/components/nav/NavLink";
import SuchKnopf from "@/components/nav/SuchKnopf";
import UntenLeiste from "@/components/nav/UntenLeiste";
import type { AktuellerNutzer } from "@/lib/session";
import Logo from "@/components/Logo";

export type NavPruefung = { id: string; titel: string; artKurz: string; fachName: string; datumKurz: string };

type Props = {
  nutzer: AktuellerNutzer;
  pruefungen: NavPruefung[];
  farbmodus: "light" | "dark" | "auto";
  /** offene Aufgabenblätter (Zahl in der Leiste) */
  offeneAbgaben: number;
  /** Einträge für die Schnellsuche (Strg+K) */
  befehle: Befehl[];
};

/** Liste der kommenden Prüfungen fürs Menü */
function PruefungenListe({ pruefungen }: { pruefungen: NavPruefung[] }) {
  return (
    <>
      {pruefungen.length === 0 && <span className="menue-titel">Keine Prüfung in Sicht</span>}
      {pruefungen.map((p) => (
        <Link key={p.id} href={`/pruefungen/${p.id}`} className="menue-zweizeilig">
          <span>
            {p.fachName}: {p.titel}
          </span>
          <small>
            {p.artKurz} · {p.datumKurz}
          </small>
        </Link>
      ))}
      <Link href="/pruefungen" className="menue-mehr">
        Alle Prüfungen →
      </Link>
    </>
  );
}

/** Was es sonst noch gibt (kleines Menü „Mehr“ bzw. am Handy das Blatt „Mehr“) */
export function mehrLinks(rolle: AktuellerNutzer["rolle"]) {
  if (rolle === "mitglied")
    return [
      { href: "/merkzettel", text: "⭐ Merkzettel" },
      { href: "/chats", text: "🗂 Tutor-Chats" },
      { href: "/wuensche", text: "💡 Stoff wünschen" },
      { href: "/fragen", text: "🙋 Frage an die Lehrkraft" },
      { href: "/mitschriften", text: "📤 Mitschrift hochladen" },
    ];
  return [
    { href: "/unterricht/stoff", text: "🧱 Stoff & Seiten" },
    { href: "/unterricht/termine", text: "📅 Termine" },
    { href: "/unterricht/einreichungen", text: "📥 Einreichungen" },
    { href: "/unterricht/rueckmeldungen", text: "💡 Wünsche & Fragen" },
    { href: "/unterricht/einladungen", text: "✉️ Einladungen" },
    { href: "/tutor", text: "💬 Tutor" },
    { href: "/merkzettel", text: "⭐ Merkzettel" },
  ];
}

/** Die wichtigsten Ziele – Schüler: Kurse und Abgaben; Lehrkräfte: Unterricht (dort ist alles drin) */
export function hauptZiele(rolle: AktuellerNutzer["rolle"], offeneAbgaben: number) {
  const ziele: { href: string; text: string; symbol: string; zahl?: number }[] = [{ href: "/", text: "Heute", symbol: "☀️" }];
  if (rolle === "mitglied") {
    ziele.push({ href: "/kurse", text: "Kurse", symbol: "📚" }, { href: "/abgaben", text: "Abgaben", symbol: "✅", zahl: offeneAbgaben });
  } else {
    ziele.push({ href: "/unterricht", text: "Unterricht", symbol: "🏫" });
  }
  ziele.push({ href: "/pruefungen", text: "Prüfungen", symbol: "📅" });
  if (rolle === "mitglied") ziele.push({ href: "/tutor", text: "Tutor", symbol: "💬" });
  if (rolle === "admin") ziele.push({ href: "/admin", text: "Admin", symbol: "⚙️" });
  return ziele;
}

/** Personen-Symbol: wird am Handy statt des Benutzernamens angezeigt (Platz sparen). */
function PersonSymbol() {
  return (
    <svg className="konto-symbol" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </svg>
  );
}

/**
 * Die Leiste ganz oben – nur das Wichtigste, der Rest steckt im kleinen Menü „Mehr“.
 * Schüler:     Heute · Kurse · Abgaben · Prüfungen ▾ · Tutor · Mehr ▾
 * Lehrkräfte:  Heute · Unterricht · Prüfungen ▾ (· Admin) · Mehr ▾
 * Handy: oben Logo · Suche · Hell/Dunkel · Konto, unten dieselben Ziele als Leiste.
 */
export default function Kopfzeile({ nutzer, pruefungen, farbmodus, offeneAbgaben, befehle }: Props) {
  const ziele = hauptZiele(nutzer.rolle, offeneAbgaben);
  const mehr = mehrLinks(nutzer.rolle);
  return (
    <>
      <header className="kopf">
        <div className="kopf-innen">
          <Link href="/" className="logo" aria-label="Zur Startseite">
            <Logo groesse={30} />
          </Link>

          <nav className="kopf-nav nav-breit" aria-label="Hauptmenü">
            {ziele.map((z) =>
              z.href === "/pruefungen" ? (
                <Menue key={z.href} titel="Prüfungen">
                  <div className="menue-liste breit">
                    <PruefungenListe pruefungen={pruefungen} />
                  </div>
                </Menue>
              ) : (
                <NavLink key={z.href} href={z.href}>
                  {z.text}
                  {z.zahl ? (
                    <b className="zaehler" title={`${z.zahl} offen`}>
                      {z.zahl}
                    </b>
                  ) : null}
                </NavLink>
              ),
            )}
            <Menue titel="Mehr" klein>
              <div className="menue-liste">
                {mehr.map((m) => (
                  <Link key={m.href} href={m.href}>
                    {m.text}
                  </Link>
                ))}
              </div>
            </Menue>
          </nav>

          <div className="kopf-abstand" />

          <span className="nav-breit">
            <SuchKnopf breit />
          </span>
          <span className="nav-schmal">
            <SuchKnopf />
          </span>

          <FarbmodusKnopf start={farbmodus} />

          <Menue
            titel={
              <>
                <span className={nutzer.vorname ? "konto-name" : "mono konto-name"}>{nutzer.vorname || nutzer.benutzername}</span>
                <PersonSymbol />
              </>
            }
            label={`Konto: ${nutzer.benutzername}`}
          >
            <div className="menue-liste rechts">
              <span className="menue-titel">
                {nutzer.benutzername} · {nutzer.rolle === "admin" ? "Admin" : nutzer.rolle === "lehrkraft" ? "Lehrkraft" : "Schüler:in"}
              </span>
              <Link href="/konto">👤 Konto &amp; Darstellung</Link>
              <div className="menue-trenner" />
              <Abmelden />
            </div>
          </Menue>
        </div>
      </header>
      <div className="nav-schmal-block">
        <UntenLeiste ziele={ziele.filter((z) => z.href !== "/admin")} mehr={nutzer.rolle === "admin" ? [{ href: "/admin", text: "⚙️ Admin" }, ...mehr] : mehr} />
      </div>
      <Befehle eintraege={befehle} />
    </>
  );
}
