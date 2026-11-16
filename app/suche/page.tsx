import type { Metadata } from "next";
import Link from "next/link";
import { nutzerPflicht } from "@/lib/session";
import { suchen } from "@/lib/suche";
import { inhaltOptionen } from "@/lib/zugang";

export const metadata: Metadata = { title: "Suche" };

type Props = { searchParams: Promise<{ q?: string | string[] }> };

/** Suche über Fächer, Themen, Bereiche, Prüfungen und den Text aller Lernseiten. */
export default async function SuchSeite({ searchParams }: Props) {
  const nutzer = await nutzerPflicht();
  const rohQ = (await searchParams).q;
  const q = (Array.isArray(rohQ) ? rohQ[0] : rohQ ?? "").slice(0, 100).trim();
  const { begriffe, treffer, textTreffer } = await suchen(q, await inhaltOptionen(nutzer));
  const nichts = begriffe.length > 0 && treffer.length === 0 && textTreffer.length === 0;

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 12 }}>
        <h1>Suche</h1>
        <form action="/suche" className="suchform" role="search">
          <input className="eingabe" type="search" name="q" defaultValue={q} placeholder="z. B. Hückel, Addition, Schularbeit …" autoFocus aria-label="Suchbegriff" />
          <button className="knopf" type="submit">
            Suchen
          </button>
        </form>
        {q && begriffe.length === 0 && <p className="leise">Bitte mindestens 2 Buchstaben eingeben.</p>}
      </header>

      {nichts && <p className="panel leise">Nichts gefunden für „{q}“. Probier ein anderes Wort oder nur einen Teil davon.</p>}

      {treffer.length > 0 && (
        <section className="stapel">
          <h2>Fächer, Themen &amp; Prüfungen</h2>
          <ul className="such-liste">
            {treffer.map((t) => (
              <li key={t.art + t.href}>
                <Link href={t.href}>
                  <span className="abzeichen grau">{t.art}</span>
                  <b>{t.titel}</b>
                  <span className="leise klein">{t.unter}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {textTreffer.length > 0 && (
        <section className="stapel">
          <h2>Im Lernstoff</h2>
          <ul className="such-liste">
            {textTreffer.map((t) => (
              <li key={t.href}>
                <Link href={t.href}>
                  <span className="reihe" style={{ gap: 8 }}>
                    <b>{t.titel}</b>
                    <span className="leise klein">{t.unter}</span>
                    <span className="mono klein leise">{t.anzahl}×</span>
                  </span>
                  <span className="ausschnitt">
                    {t.ausschnitt.map((teil, i) => (teil.markiert ? <mark key={i}>{teil.text}</mark> : <span key={i}>{teil.text}</span>))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
