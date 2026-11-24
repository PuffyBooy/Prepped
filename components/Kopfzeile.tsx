import Link from "next/link";
import Abmelden from "@/components/Abmelden";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import Menue from "@/components/Menue";
import Befehle, { type Befehl } from "@/components/nav/Befehle";
import NavLink from "@/components/nav/NavLink";
import SuchKnopf from "@/components/nav/SuchKnopf";
import UntenLeiste from "@/components/nav/UntenLeiste";
import NavSymbol, { type SymbolName } from "@/components/nav/Symbol";
import { ADMIN_BEREICHE } from "@/lib/admin-menue";
import type { AktuellerNutzer } from "@/lib/session";
import Logo from "@/components/Logo";

export type NavPruefung = { id: string; titel: string; artKurz: string; fachName: string; datumKurz: string };

type Props = {
  nutzer: AktuellerNutzer;
  pruefungen: NavPruefung[];
  farbmodus: "light" | "dark" | "auto";
  /** offene Aufgabenblätter (Zahl in der Leiste) */
  offeneAbgaben: number;
  /** Neues im Postfach (Zahl an der Glocke) */
  postfachNeu: number;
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

/** nurBreit: steht am Handy nicht in der Leiste unten (dort nur vier Plätze), sondern im Blatt „Mehr“ */
export type NavZiel = { href: string; text: string; kurz?: string; symbol: SymbolName; zahl?: number; rest?: boolean; nurBreit?: boolean };

/** Was es sonst noch gibt (kleines Menü „Mehr“ bzw. am Handy das Blatt „Mehr“) */
export function mehrLinks(rolle: AktuellerNutzer["rolle"]): NavZiel[] {
  if (rolle === "mitglied")
    return [
      { href: "/uebungen", text: "Üben: eigene Übungssets & Fehlerheft", kurz: "Üben", symbol: "ueben" },
      { href: "/kurse", text: "Meine Kurse", symbol: "kurse" },
      { href: "/merkzettel", text: "Merkzettel", symbol: "stern" },
      { href: "/chats", text: "Tutor-Chats von Lernseiten", kurz: "Tutor-Chats", symbol: "tutor" },
      { href: "/wuensche", text: "Stoff wünschen", symbol: "wuensche" },
      { href: "/fragen", text: "Frage an die Lehrkraft", kurz: "Frage stellen", symbol: "frage" },
      { href: "/mitschriften", text: "Mitschrift hochladen", kurz: "Mitschrift", symbol: "hochladen" },
      { href: "/hilfe", text: "Hilfe", symbol: "frage" },
    ];
  return [
    { href: "/pruefungen", text: "Prüfungen", symbol: "pruefungen" },
    { href: "/unterricht/termine", text: "Termine & Stoff-Stand", kurz: "Termine", symbol: "termine" },
    { href: "/unterricht/material", text: "Mediathek", symbol: "material" },
    { href: "/unterricht/einreichungen", text: "Einreichungen", symbol: "einreichungen" },
    { href: "/unterricht/rueckmeldungen", text: "Wünsche & Fragen", symbol: "wuensche" },
    { href: "/unterricht/einladungen", text: "Einladungen", symbol: "einladungen" },
    { href: "/faecher", text: "Fächer (Schüler-Sicht)", kurz: "Schüler-Sicht", symbol: "faecher" },
    { href: "/merkzettel", text: "Merkzettel", symbol: "stern" },
    { href: "/hilfe", text: "Hilfe", symbol: "frage" },
  ];
}

const ADMIN_SYMBOL: Record<string, SymbolName> = {
  Übersicht: "uebersicht",
  Fächer: "faecher",
  Klassen: "klassen",
  Kurse: "kurse",
  Personen: "personen",
  Prüfungen: "pruefungen",
  Postfach: "postfach",
  Einstellungen: "einstellungen",
};

/** Admin-Bereiche fürs Blatt „Mehr“ am Handy (gleiche Reihenfolge wie das Admin-Menü) */
export function adminLinks(): NavZiel[] {
  return ADMIN_BEREICHE.map((b) => ({ href: b.href, text: b.name, symbol: ADMIN_SYMBOL[b.name] ?? "einstellungen" }));
}

/**
 * Die wichtigsten Ziele.
 * Schüler:     Start · Tutor · Fächer · Abgaben · Prüfungen (+ Glocke)
 * Lehrkräfte:  Start · Tutor · Meine Kurse · Stoff & Material · Postfach (· Admin)
 * Am Handy unten nur vier: Prüfungen bzw. Postfach wandern ins Blatt „Mehr“ (stehen ohnehin auf der Startseite).
 */
export function hauptZiele(rolle: AktuellerNutzer["rolle"], offeneAbgaben: number, postfachNeu = 0) {
  const ziele: NavZiel[] = [
    { href: "/", text: "Start", symbol: "start" },
    { href: "/tutor", text: "Tutor", symbol: "tutor" },
  ];
  if (rolle === "mitglied") {
    ziele.push(
      // Fach- und Themenseiten (/mathematik/…) gehören für Schüler zu „Fächer“
      { href: "/faecher", text: "Fächer", symbol: "faecher", rest: true },
      { href: "/abgaben", text: "Abgaben", symbol: "abgaben", zahl: offeneAbgaben },
      { href: "/pruefungen", text: "Prüfungen", symbol: "pruefungen", nurBreit: true },
    );
  } else {
    ziele.push(
      { href: "/unterricht", text: "Meine Kurse", kurz: "Kurse", symbol: "kurse" },
      { href: "/unterricht/stoff", text: "Stoff & Material", kurz: "Stoff", symbol: "stoff" },
      { href: "/postfach", text: "Postfach", symbol: "postfach", zahl: postfachNeu, nurBreit: true },
    );
  }
  if (rolle === "admin") ziele.push({ href: "/admin", text: "Admin", symbol: "einstellungen" });
  return ziele;
}

/** Glocke: Postfach mit Zahl (Schüler; Lehrkräfte haben das Postfach in der Leiste) */
function Glocke({ zahl }: { zahl: number }) {
  return (
    <Link href="/postfach" className="glocke" aria-label={zahl ? `Postfach, ${zahl} neu` : "Postfach"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {zahl > 0 && <b className="zaehler">{zahl}</b>}
    </Link>
  );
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
 * Handy: oben Logo · Suche · Glocke · Konto, unten dieselben Ziele als Leiste; „Mehr“ öffnet ein Blatt mit dem Rest,
 * Admin-Bereichen, Hell/Dunkel und Abmelden.
 */
export default function Kopfzeile({ nutzer, pruefungen, farbmodus, offeneAbgaben, postfachNeu, befehle }: Props) {
  const ziele = hauptZiele(nutzer.rolle, offeneAbgaben, postfachNeu);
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
                  <Link key={m.href} href={m.href} className="menue-mit-symbol">
                    <NavSymbol name={m.symbol} groesse={18} />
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

          {nutzer.rolle === "mitglied" ? (
            <Glocke zahl={postfachNeu} />
          ) : (
            // Lehrkräfte haben das Postfach oben in der Leiste; am Handy steht es im Blatt „Mehr“, darum dort die Glocke
            <span className="nav-schmal">
              <Glocke zahl={postfachNeu} />
            </span>
          )}

          <span className="nav-breit">
            <FarbmodusKnopf start={farbmodus} />
          </span>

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
        <UntenLeiste
          ziele={ziele.filter((z) => z.href !== "/admin" && !z.nurBreit)}
          mehr={[...ziele.filter((z) => z.nurBreit), ...mehr]}
          admin={nutzer.rolle === "admin" ? adminLinks() : []}
          konto={{
            name: [nutzer.vorname, nutzer.nachname].filter(Boolean).join(" ") || nutzer.benutzername,
            benutzername: nutzer.benutzername,
            rolle: nutzer.rolle === "admin" ? "Admin" : nutzer.rolle === "lehrkraft" ? "Lehrkraft" : "Schüler:in",
          }}
        />
      </div>
      <Befehle eintraege={befehle} />
    </>
  );
}
