import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import MeinLernplan from "@/components/MeinLernplan";
import { ART_KURZ, type Art } from "@/lib/pruefungen";
import { countdownText, kalenderMonate, type KalenderPruefung } from "@/lib/pruefungskalender";
import { datumKurz } from "@/lib/zeit";
import "./gruppen-kalender.css";

const WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/**
 * Etappe 5 · Prüfungskalender oben in der Gruppe (Schalter „pruefungskalender“, lib/pruefungskalender.ts):
 * Countdown zur nächsten Prüfung, Monatsansicht mit den Prüfungstagen und die kommenden Prüfungen – jede mit
 * „Mein Lernplan“ (pro Person, eigene Häkchen; nicht für Lehrkräfte: mitLernplan = false).
 */
export default function GruppenKalender({ pruefungen, mitLernplan, filterAktiv }: { pruefungen: KalenderPruefung[]; mitLernplan: boolean; filterAktiv: boolean }) {
  const naechste = pruefungen[0] ?? null;
  const nachTag = new Map<string, KalenderPruefung[]>();
  for (const p of pruefungen) nachTag.set(p.datum, [...(nachTag.get(p.datum) ?? []), p]);
  const monate = kalenderMonate(pruefungen);

  return (
    <section className="stapel" id="naechste" data-test="pruefungskalender">
      <div className="reihe" style={{ gap: 8 }}>
        <h2>Prüfungskalender</h2>
        <SchalterBeta schalter="pruefungskalender" titel="Neu: Prüfungskalender mit Countdown und Lernplan" />
      </div>

      <div className="panel kalender-karte">
        {naechste ? (
          <div className="kalender-countdown" data-test="countdown">
            <span className="kalender-countdown-zahl">{countdownText(naechste.tage)}</span>
            <span>
              bis{" "}
              <Link href={`/pruefungen/${naechste.id}`} style={{ fontWeight: 700 }}>
                {naechste.titel}
              </Link>{" "}
              <span className="leise klein">
                · {naechste.fachName} · {datumKurz(naechste.datum)}
              </span>
            </span>
          </div>
        ) : (
          <p className="leise" data-test="countdown">
            {filterAktiv ? "Nichts gefunden." : "Gerade steht keine Prüfung an."}
          </p>
        )}

        <div className="kalender-monate">
          {monate.map((m) => (
            <table key={m.titel} className="kalender-monat" aria-label={m.titel}>
              <caption>{m.titel}</caption>
              <thead>
                <tr>
                  {WOCHENTAGE.map((w) => (
                    <th key={w} scope="col">
                      {w}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {m.wochen.map((woche) => (
                  <tr key={woche[0].datum}>
                    {woche.map((t) => {
                      const hier = t.imMonat ? (nachTag.get(t.datum) ?? []) : [];
                      const klassen = ["kalender-tag", t.imMonat ? "" : "fremd", t.heute ? "heute" : "", hier.length ? "pruefung" : ""].filter(Boolean).join(" ");
                      return (
                        <td key={t.datum} className={klassen}>
                          {hier.length ? (
                            <Link href={`/pruefungen/${hier[0].id}`} title={hier.map((p) => `${p.art}: ${p.titel}`).join(", ")} data-datum={t.datum}>
                              {t.tag}
                            </Link>
                          ) : (
                            <span>{t.imMonat ? t.tag : ""}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </div>

      {pruefungen.length > 0 && (
        <ul className="wunsch-liste" data-test="kalender-liste">
          {pruefungen.map((p) => (
            <li key={p.id} className="wunsch stapel" style={{ gap: 6 }} data-pruefung={p.id}>
              <div className="wunsch-kopf">
                <span className="mono klein">{datumKurz(p.datum)}</span>
                <span className="abzeichen grau">{ART_KURZ[p.art as Art] ?? p.art}</span>
                <span className="abzeichen grau">{p.fachName}</span>
                <span className="leise klein">{countdownText(p.tage)}</span>
              </div>
              <Link href={`/pruefungen/${p.id}`} className="wunsch-text" style={{ fontWeight: 700 }}>
                {p.titel}
              </Link>
              {mitLernplan && <MeinLernplan pruefungId={p.id} punkte={p.punkte} tage={p.tage} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
