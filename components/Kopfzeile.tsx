import Link from "next/link";
import Abmelden from "@/components/Abmelden";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import Menue from "@/components/Menue";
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

/** Was die ganze Klasse betrifft: Abgaben, Unterricht (Lehrkräfte), Wünsche, Fragen für den Lehrer, Mitschriften */
function KlassenListe({ lehrkraft }: { lehrkraft: boolean }) {
  return (
    <>
      {lehrkraft && (
        <Link href="/unterricht" className="menue-zweizeilig">
          <span>🏫 Unterricht</span>
          <small>Klassen, Aufgabenblätter, wer hat was</small>
        </Link>
      )}
      <Link href="/kurse" className="menue-zweizeilig">
        <span>📚 Meine Kurse</span>
        <small>Stoff, Prüfungen und Abgaben pro Kurs</small>
      </Link>
      <Link href="/abgaben" className="menue-zweizeilig">
        <span>✅ Abgaben</span>
        <small>Gerechnete Beispiele abhaken</small>
      </Link>
      <Link href="/wuensche" className="menue-zweizeilig">
        <span>💡 Stoff wünschen</span>
        <small>Was soll es noch geben?</small>
      </Link>
      <Link href="/fragen" className="menue-zweizeilig">
        <span>🧑‍🏫 Fragen für den Lehrer</span>
        <small>Sammeln und in der Stunde herzeigen</small>
      </Link>
      <Link href="/mitschriften" className="menue-zweizeilig">
        <span>📤 Mitschrift hochladen</span>
        <small>Fotos, PDF, Word, GoodNotes</small>
      </Link>
    </>
  );
}

function SuchSymbol() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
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
 * Die Leiste ganz oben.
 * Breit: Logo · Prüfungen ▾ · Fächer ▾ · Klasse ▾ · Suchfeld · Hell/Dunkel · Konto ▾ (Merkzettel, Chats …)
 * Handy: Logo · Menü ▾ (Prüfungen + Fächer + Klasse) · Suche · Hell/Dunkel · Konto ▾
 */
export default function Kopfzeile({ nutzer, faecher, pruefungen, farbmodus }: Props) {
  const lehrkraft = nutzer.rolle === "admin" || nutzer.rolle === "lehrkraft";
  return (
    <header className="kopf">
      <div className="kopf-innen">
        <Link href="/" className="logo" aria-label="Zur Startseite">
          <Logo groesse={30} />
        </Link>

        <nav className="kopf-nav nur-breit" aria-label="Hauptmenü">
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
          <Menue titel="Klasse">
            <div className="menue-liste breit">
              <KlassenListe lehrkraft={lehrkraft} />
            </div>
          </Menue>
        </nav>

        <div className="nur-schmal">
          <Menue titel="Menü" label="Menü: Prüfungen und Fächer">
            <div className="menue-liste breit">
              <span className="menue-titel">Nächste Prüfungen</span>
              <PruefungenListe pruefungen={pruefungen} />
              <div className="menue-trenner" />
              <span className="menue-titel">Fächer und Themen</span>
              <FaecherListe faecher={faecher} />
              <div className="menue-trenner" />
              <span className="menue-titel">Klasse</span>
              <KlassenListe lehrkraft={lehrkraft} />
            </div>
          </Menue>
        </div>

        <div className="kopf-abstand" />

        <form action="/suche" role="search" className="kopf-suche nur-breit">
          <SuchSymbol />
          <input type="search" name="q" placeholder="Suchen …" aria-label="Suchen" />
        </form>
        <Link href="/suche" className="rund nur-schmal" aria-label="Suchen" title="Suchen">
          <SuchSymbol />
        </Link>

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
              {nutzer.benutzername} · {nutzer.rolle === "admin" ? "Admin" : nutzer.rolle === "lehrkraft" ? "Lehrkraft" : "Mitglied"}
            </span>
            {lehrkraft && <Link href="/unterricht">🏫 Unterricht</Link>}
            <Link href="/kurse">📚 Meine Kurse</Link>
            <Link href="/abgaben">✅ Abgaben</Link>
            <Link href="/merkzettel">⭐ Merkzettel</Link>
            <Link href="/chats">💬 Meine Tutor-Chats</Link>
            <Link href="/konto">⚙️ Konto &amp; Darstellung</Link>
            {nutzer.rolle === "admin" && <Link href="/admin">Admin-Bereich</Link>}
            <div className="menue-trenner" />
            <Abmelden />
          </div>
        </Menue>
      </div>
    </header>
  );
}
