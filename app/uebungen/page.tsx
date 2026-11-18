import type { Metadata } from "next";
import Link from "next/link";
import { faecherLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { fehlerheftLesen, setsLesen } from "@/lib/uebungen";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Üben" };

const STATUS: Record<string, string> = { wartet: "wird gebaut …", laeuft: "wird gebaut …", fehler: "Fehler", fertig: "" };

/** Eigene Übungssets und das Fehlerheft. Nur die Person selbst sieht sie. */
export default async function UebungenSeite() {
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <p className="panel">🔒 Eigene Übungen sind privat – auch beim „Als Nutzer ansehen“ nicht sichtbar.</p>
      </main>
    );
  }
  const [sets, offen, faecher] = await Promise.all([setsLesen(ich.id), fehlerheftLesen(ich.id), faecherLesen({ auchUnsichtbare: true })]);
  const fachName = (slug: string) => faecher.find((f) => f.slug === slug)?.name ?? slug;

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Üben</h1>
        <p className="lead">Lass dir aus deinem Stoff ein Übungsset bauen – so oft du willst, mit Prüfungsmodus. Was du falsch hattest, sammelt dein Fehlerheft.</p>
      </header>

      <div className="uebung-kacheln">
        <Link href="/uebungen/neu" className="uebung-kachel haupt">
          <span className="uebung-kachel-symbol" aria-hidden>
            ✦
          </span>
          <b>Neues Übungsset</b>
          <span>Thema wählen, Übungsarten, Schwierigkeit – die KI baut dir Aufgaben.</span>
        </Link>
        <Link href="/uebungen/fehlerheft" className="uebung-kachel">
          <span className="uebung-kachel-symbol" aria-hidden>
            ✎
          </span>
          <b>Fehlerheft</b>
          <span>{offen.length ? `${offen.length} ${offen.length === 1 ? "Aufgabe" : "Aufgaben"} zum Wiederholen` : "Noch leer – gut so!"}</span>
        </Link>
      </div>

      <section className="stapel" style={{ gap: 10 }}>
        <h2>Meine Übungssets</h2>
        {sets.length === 0 ? (
          <p className="panel leise">Noch keine. Starte mit „Neues Übungsset“.</p>
        ) : (
          <ul className="wunsch-liste">
            {sets.map((s) => (
              <li key={s.id} className="wunsch">
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{fachName(s.fach)}</span>
                  <span className="leise klein mono">{datumMitZeit(s.aktualisiertAm)}</span>
                  {STATUS[s.status] && <span className={`abzeichen${s.status === "fehler" ? " warn" : ""}`}>{STATUS[s.status]}</span>}
                </div>
                <Link href={`/uebungen/${s.id}`} className="wunsch-text" style={{ fontWeight: 700 }}>
                  {s.titel}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
