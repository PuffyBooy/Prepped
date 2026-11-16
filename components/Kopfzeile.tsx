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

export type NavFach = {
  slug: string;
  name: string;
  symbol: string | null;
  themen: { slug: string; titel: string; href: string; nachschlagen: boolean }[];
};
export type NavPruefung = { id: string; titel: string; artKurz: string; fachName: string; datumKurz: string };

type Props = {
  nutzer: AktuellerNutzer;
  faecher: NavFach[];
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

/** Fächer mit ihren Themen (in der Reihenfolge, in der sie drankommen) */
function FaecherListe({ faecher }: { faecher: NavFach[] }) {
  return (
    <>
      {faecher.length === 0 && <span className="menue-titel">Noch keine Fächer</span>}
      {faecher.map((f) => (
        <div key={f.slug} className="menue-gruppe">
          <Link href={`/${f.slug}`} className="menue-fach">
            {f.symbol ? `${f.symbol}  ` : ""}
            {f.name}
          </Link>
          {/* Nachschlage-Seiten (Formelsammlung) zuerst, dann die Themen nach Datum */}
          {[...f.themen.filter((t) => t.nachschlagen), ...f.themen.filter((t) => !t.nachschlagen)].map((t) => (
            <Link key={t.slug} href={t.href} className="menue-thema">
              {t.nachschlagen ? `📐 ${t.titel}` : t.titel}
            </Link>
          ))}
        </div>
      ))}
    </>
  );
}

/** Was es sonst noch gibt (Menü „Mehr“ bzw. am Handy im Blatt „Mehr“) */
export function mehrLinks(rolle: AktuellerNutzer["rolle"]) {
  return [
    ...(rolle !== "mitglied" ? [{ href: "/unterricht", text: "🏫 Unterricht" }] : []),
    ...(rolle === "admin" ? [{ href: "/admin", text: "⚙️ Admin" }] : []),
    { href: "/wuensche", text: "💡 Stoff wünschen" },
    { href: "/fragen", text: "🧑‍🏫 Fragen für den Lehrer" },
    { href: "/mitschriften", text: "📤 Mitschrift hochladen" },
    { href: "/merkzettel", text: "⭐ Merkzettel" },
    { href: "/chats", text: "💬 Meine Tutor-Chats" },
    { href: "/konto", text: "👤 Mein Konto" },
  ];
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
 * Die Leiste ganz oben.
 * Breit: Logo · Heute · Kurse · Abgaben · Prüfungen ▾ · Fächer ▾ · Unterricht · Admin · Mehr ▾ · Suche (Strg+K) · Hell/Dunkel · Konto ▾
 * Handy: Logo · Suche · Hell/Dunkel · Konto ▾ – und unten eine Leiste: Heute · Kurse · Abgaben · Prüfungen · Mehr
 */
export default function Kopfzeile({ nutzer, faecher, pruefungen, farbmodus, offeneAbgaben, befehle }: Props) {
  const lehrkraft = nutzer.rolle === "admin" || nutzer.rolle === "lehrkraft";
  const mehr = mehrLinks(nutzer.rolle).filter((m) => !["/unterricht", "/admin"].includes(m.href) || !lehrkraft);
  return (
    <>
      <header className="kopf">
        <div className="kopf-innen">
          <Link href="/" className="logo" aria-label="Zur Startseite">
            <Logo groesse={30} />
          </Link>

          <nav className="kopf-nav nav-breit" aria-label="Hauptmenü">
            <NavLink href="/">Heute</NavLink>
            <NavLink href="/kurse">Kurse</NavLink>
            <NavLink href="/abgaben">
              Abgaben
              {offeneAbgaben > 0 && (
                <b className="zaehler" title={`${offeneAbgaben} offen`}>
                  {offeneAbgaben}
                </b>
              )}
            </NavLink>
            <Menue titel="Prüfungen">
              <div className="menue-liste breit">
                <PruefungenListe pruefungen={pruefungen} />
              </div>
            </Menue>
            <Menue titel="Fächer">
              <div className="menue-liste breit">
                <Link href="/">Alle Fächer</Link>
                <div className="menue-trenner" />
                <FaecherListe faecher={faecher} />
              </div>
            </Menue>
            {lehrkraft && <NavLink href="/unterricht">Unterricht</NavLink>}
            {nutzer.rolle === "admin" && <NavLink href="/admin">Admin</NavLink>}
            <Menue titel="Mehr">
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
                <span className="mono konto-name">{nutzer.benutzername}</span>
                <PersonSymbol />
              </>
            }
            label={`Konto: ${nutzer.benutzername}`}
          >
            <div className="menue-liste rechts">
              <span className="menue-titel">
                {nutzer.benutzername} · {nutzer.rolle === "admin" ? "Admin" : nutzer.rolle === "lehrkraft" ? "Lehrkraft" : "Schüler:in"}
              </span>
              <Link href="/merkzettel">⭐ Merkzettel</Link>
              <Link href="/chats">💬 Meine Tutor-Chats</Link>
              <Link href="/konto">⚙️ Konto &amp; Darstellung</Link>
              <div className="menue-trenner" />
              <Abmelden />
            </div>
          </Menue>
        </div>
      </header>
      <div className="nav-schmal-block">
        <UntenLeiste offeneAbgaben={offeneAbgaben} faecher={faecher.map((f) => ({ slug: f.slug, name: f.name, symbol: f.symbol }))} mehr={mehrLinks(nutzer.rolle)} />
      </div>
      <Befehle eintraege={befehle} />
    </>
  );
}
