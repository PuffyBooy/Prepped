"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import ErgebnisSammler from "@/components/bloecke/ErgebnisSammler";
import { KorrekturAnzeige } from "@/components/bloecke/Lernhilfen";
import type { UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import type { Block } from "@/lib/bloecke";
import { umfrageAnfragen } from "@/components/umfrage/umfrage-client";
import { ab, schluesselTabelle } from "@/lib/notenschluessel";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { noteName, noteText } from "../../texte";
import { TEXTE } from "../texte";
import type { ProbeAufgabe, ProbeErgebnis } from "@/lib/probeschularbeit";
import { NaechsterSchritt } from "@/components/ueben/NaechsterSchritt";
import { vorschlagWaehlen } from "@/lib/naechster-schritt";
import type { NaechsterSchrittDaten } from "@/lib/naechster-schritt-server";
import { probeAbgebenAktion, probeLoeschenAktion, probeNochmalAktion, probeStartenAktion, probeStatusAktion } from "../aktionen";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type Props = {
  probe: { id: number; status: string; fach: string; minuten: number; gestartetAm: string | null; maxPunkte: number; punkte: number | null; note: number | null; schluessel: number[]; pruefungRef: string | null };
  set: { id: number; status: string; fehler: string | null; bloecke: Block[] };
  aufgaben: ProbeAufgabe[];
  ergebnis: ProbeErgebnis | null;
  vorige: { punkte: number; maxPunkte: number; note: number | null } | null;
  rechnerAn: boolean;
  /** Schalter naechster_schritt: ein Vorschlag auf der Ergebniskarte; null = aus */
  schritt?: NaechsterSchrittDaten | null;
};

const uhr = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Probeschularbeit: bauen lassen → Start mit Uhr → Abgabe → Ergebnis mit Punkten je Aufgabe und Note */
export default function ProbeAnsicht({ probe, set, aufgaben, ergebnis, vorige, rechnerAn, schritt = null }: Props) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  const [gestartet, setGestartet] = useState<number | null>(probe.gestartetAm ? Date.parse(probe.gestartetAm) : null);
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [abgegeben, setAbgegeben] = useState(false);
  const [wertet, setWertet] = useState(false);
  const ergebnisse = useRef(new Map<string, UebungsErgebnis>());
  // Die Uhr rendert jede Sekunde neu – die Aufgaben (Markdown, Formeln) nicht jedes Mal mitrechnen (ruckelte am Handy)
  const aufgabenAnzeige = useMemo(() => <BloeckeAnzeige bloecke={set.bloecke} materialien={{}} />, [set.bloecke]);
  const ende = gestartet ? gestartet + probe.minuten * 60_000 : null;
  const rest = ende ? Math.max(0, Math.round((ende - jetzt) / 1000)) : probe.minuten * 60;
  // automatisch abgeben nur, wenn die Uhr in dieser Sitzung abläuft (nach dem Neuladen mit abgelaufener Zeit: selbst abgeben)
  const autoAbgabe = useRef(ende !== null && ende > jetzt);

  // Solange die KI baut: alle 3 Sekunden nachfragen
  const baut = set.status === "wartet" || set.status === "laeuft";
  useEffect(() => {
    if (!baut) return;
    const t = setInterval(async () => {
      const s = await probeStatusAktion(probe.id).catch(() => null);
      if (s && s.status !== "wartet" && s.status !== "laeuft") router.refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [baut, probe.id, router]);

  const abgeben = useCallback(() => {
    if (abgegeben) return;
    setAbgegeben(true);
    setWertet(true);
    // alle Aufgaben werten sich jetzt selbst aus und melden; kurz warten, dann an den Server
    setTimeout(() => {
      const liste = [...ergebnisse.current.values()].map(({ blockId, nr, typ, frage, deine, loesung, richtig }) => ({
        blockId,
        nr,
        typ,
        frage: frage.slice(0, 4000),
        deine: deine.slice(0, 2000),
        loesung: loesung.slice(0, 4000),
        richtig,
      }));
      const dauer = gestartet ? Math.round((Date.now() - gestartet) / 1000) : 0;
      probeAbgebenAktion(probe.id, liste, dauer)
        .then((r) => {
          if (r.ok) {
            router.refresh();
            // Aktives Feedback (lib/umfragen.ts): erst wenn abgegeben und ausgewertet – nach kurzer Pause, damit die Note zuerst da ist
            umfrageAnfragen("probe", { bezug: String(probe.id), fach: probe.fach, verzoegerung: 2000 });
          } else {
            setMeldung(r.text);
            setWertet(false);
          }
        })
        .catch(() => {
          setMeldung(t.abgabeFehler);
          setWertet(false);
        });
    }, 700);
  }, [abgegeben, gestartet, probe.id, probe.fach, router, t.abgabeFehler]);

  // Uhr – läuft sie in dieser Sitzung ab, wird automatisch abgegeben
  useEffect(() => {
    if (!ende || abgegeben || probe.status === "abgegeben") return;
    const t = setInterval(() => {
      const n = Date.now();
      setJetzt(n);
      if (n >= ende && autoAbgabe.current) {
        clearInterval(t);
        abgeben();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [ende, abgegeben, abgeben, probe.status]);

  if (probe.status === "abgegeben" && ergebnis) {
    return <Ergebnis probe={probe} set={set} ergebnis={ergebnis} vorige={vorige} rechnerAn={rechnerAn} schritt={schritt} />;
  }

  if (baut) {
    return (
      <section className="panel stapel" role="status" data-test="probe-baut">
        <b>{t.stelltZusammen}</b>
        <p className="leise" style={{ margin: 0 }}>
          {t.dauertHinweis}
        </p>
        <div className="lade-balken" aria-hidden />
      </section>
    );
  }

  if (set.status === "fehler") {
    return (
      <section className="panel stapel">
        <p className="meldung fehler" style={{ margin: 0 }}>
          {m(set.fehler) || t.nichtGeklappt}
        </p>
        <div className="reihe">
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            onClick={() =>
              starten(async () => {
                const r = await probeNochmalAktion(probe.id);
                setMeldung(r.text);
                if (r.ok) router.refresh();
              })
            }
          >
            {t.nochmal}
          </button>
        </div>
        {meldung && <p className="leise klein">{m(meldung)}</p>}
      </section>
    );
  }

  const max = probe.maxPunkte;
  if (!gestartet) {
    return (
      <section className="sticker gerade stapel" data-test="probe-bereit">
        <div className="reihe" style={{ justifyContent: "space-between", gap: 10 }}>
          <span className="kicker">{t.bereit}</span>
          <span className="leise klein">{t.umfang(aufgaben.length, max, probe.minuten)}</span>
        </div>
        <ol className="klein" style={{ margin: 0, paddingLeft: 20 }}>
          {aufgaben.map((a) => (
            <li key={a.nr}>
              {a.titel} <span className="leise">{t.punkteKurz(a.punkte)}</span>
            </li>
          ))}
        </ol>
        <table className="ps-schluessel" aria-label={t.schluesselLabel(max)}>
          <tbody>
            {schluesselTabelle(max, probe.schluessel).map((z) => (
              <tr key={z.note}>
                <td>{z.note}</td>
                <td>{noteText(z.note, sprache)}</td>
                <td className="leise klein">{z.note < 5 ? t.vonBis(z.von, z.bis) : t.unterPunkten(z.bis + 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="ps-hinweis" style={{ margin: 0 }}>
          {t.wieEcht}
        </p>
        <div className="reihe" style={{ gap: 10 }}>
          <button
            type="button"
            className="knopf lime gross"
            disabled={laeuft}
            onClick={() =>
              starten(async () => {
                const r = await probeStartenAktion(probe.id);
                const g = r.gestartet ? Date.parse(r.gestartet) : Date.now();
                autoAbgabe.current = true;
                setJetzt(Date.now());
                setGestartet(g);
                window.scrollTo({ top: 0, behavior: "smooth" });
              })
            }
          >
            {t.los}
          </button>
          <button
            type="button"
            className="knopf geist klein warn-text"
            disabled={laeuft}
            onClick={() => {
              if (!window.confirm(t.loeschenFrage)) return;
              starten(async () => {
                await probeLoeschenAktion(probe.id);
                router.push("/uebungen/probeschularbeit");
              });
            }}
          >
            {t.loeschen}
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="panel uebung-leiste" data-test="probe-laeuft">
        <b className={`ps-uhr${rest < 60 ? " knapp" : ""}`} aria-live="off" data-test="probe-uhr">
          ⏱ {uhr(rest)}
        </b>
        <span className="leise klein">{t.laeuft(aufgaben.length, max, rest === 0)}</span>
        <button type="button" className="knopf klein" onClick={abgeben} disabled={abgegeben}>
          {t.abgeben}
        </button>
      </section>
      {wertet && (
        <p className="panel" role="status">
          {t.wertet}
        </p>
      )}
      {meldung && (
        <p className="meldung fehler klein" role="alert">
          {m(meldung)}
        </p>
      )}
      <ErgebnisSammler quelle={null} kiQuelle={`set:${set.id}`} pruefung abgegeben={abgegeben} weiter={(e) => ergebnisse.current.set(`${e.blockId}:${e.nr}`, e)}>
        {aufgabenAnzeige}
      </ErgebnisSammler>
      {!abgegeben && (
        <div className="reihe" style={{ justifyContent: "center" }}>
          <button type="button" className="knopf lime" onClick={abgeben}>
            {t.abgeben}
          </button>
        </div>
      )}
    </>
  );
}

/** Ergebnis: Noten-Sticker, Punkte je Aufgabe, „Hier hast du Punkte verloren“, Bewertung offener Antworten */
function Ergebnis({ probe, set, ergebnis, vorige, rechnerAn, schritt }: Pick<Props, "probe" | "set" | "ergebnis" | "vorige" | "rechnerAn" | "schritt"> & { ergebnis: ProbeErgebnis }) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  const punkte = probe.punkte ?? 0;
  const max = probe.maxPunkte;
  const note = probe.note ?? 5;
  const besser = note > 1 ? ab(note - 1, max, probe.schluessel) - punkte : 0;
  const polster = note < 5 ? punkte - ab(note, max, probe.schluessel) : 0;
  // die schwächste Aufgabe (als einzige in Pastell)
  const schwach = [...ergebnis.aufgaben].filter((a) => a.punkte < a.max).sort((a, b) => a.punkte / a.max - b.punkte / b.max)[0];
  const verloren = ergebnis.aufgaben.filter((a) => a.punkte < a.max).sort((a, b) => b.max - b.punkte - (a.max - a.punkte));
  const offene = ergebnis.aufgaben.filter((a) => a.bewertungen?.length);
  const neueProbe = `/uebungen/probeschularbeit?fach=${probe.fach}${probe.pruefungRef ? `&pruefung=${encodeURIComponent(probe.pruefungRef)}` : ""}`;
  const vergleich = vorige && vorige.maxPunkte > 0 ? (vorige.maxPunkte === max ? t.vergleichPunkte(punkte - vorige.punkte >= 0 ? "+" : "−", Math.abs(punkte - vorige.punkte)) : t.vergleichProzent(ergebnis.prozent - Math.round((vorige.punkte / vorige.maxPunkte) * 100) >= 0 ? "+" : "−", Math.abs(ergebnis.prozent - Math.round((vorige.punkte / vorige.maxPunkte) * 100)))) : null;
  return (
    <>
      <section className="sticker gerade stapel" data-test="probe-ergebnis" role="status">
        <div className="ps-kopf">
          <div className="ps-note" aria-label={t.noteLabel(note, noteText(note, sprache))}>
            <small>{t.probeSa}</small>
            <b data-test="probe-note">{note}</b>
            <span>{noteText(note, sprache)}</span>
          </div>
          <div className="stapel" style={{ gap: 6 }}>
            <div className="ps-punkte" data-test="probe-punkte">
              {punkte} <small>{t.vonPunkten(max, ergebnis.prozent)}</small>
            </div>
            <span className="klein">
              {note > 1 ? t.besser(besser, noteName(note - 1, sprache)) : t.bestNote}
              {note < 5 ? t.polster(polster, noteName(note + 1, sprache)) : ""}
            </span>
            {vorige && vergleich && (
              <span className="klein leise" data-test="probe-vergleich">
                {t.letzte(vorige.note, vorige.punkte, vorige.maxPunkte)}<b>{vergleich}</b>
              </span>
            )}
          </div>
        </div>
        <div className="stapel" style={{ gap: 10 }}>
          {ergebnis.aufgaben.map((a) => (
            <div key={a.nr} className={`ps-balken${schwach && a.nr === schwach.nr ? " schwach" : ""}`} data-test="probe-aufgabe" data-nr={a.nr}>
              <span>
                {a.nr} · {a.titel}
              </span>
              <b>
                {a.punkte}/{a.max}
              </b>
              <i aria-hidden>
                <em style={{ width: `${a.max ? Math.round((a.punkte / a.max) * 100) : 0}%` }} />
              </i>
            </div>
          ))}
        </div>
        {ergebnis.hinweis && (
          <p className="meldung klein">
            {m(ergebnis.hinweis)}
            <KiZustimmenLink text={ergebnis.hinweis} />
          </p>
        )}
        <div className="reihe" style={{ gap: 8 }}>
          {rechnerAn && (
            <Link href={`/uebungen/notenrechner?fach=${probe.fach}&probe=${note}`} className="knopf klein" data-test="zum-rechner">
              {t.zumRechner}
            </Link>
          )}
          <Link href={neueProbe} className="knopf geist klein">
            {t.neue}
          </Link>
        </div>
        {schritt && (
          // gezählt in Aufgaben: „Fehler“ = Aufgaben mit verlorenen Punkten; knapp → eine neue Probeschularbeit (neue Zahlen)
          <NaechsterSchritt
            vorschlag={vorschlagWaehlen({
              richtig: ergebnis.aufgaben.filter((a) => a.punkte >= a.max).length,
              gesamt: ergebnis.aufgaben.length,
              ziel: schritt.ziel,
              fehlerHref: schritt.fehlerHref,
              training: schritt.training,
              nochmal: true,
              neueZahlen: true,
            })}
            nochmal={neueProbe}
          />
        )}
      </section>

      {verloren.length > 0 && (
        <section className="app-kachel ps-verlust" data-test="probe-verloren">
          <h2 style={{ fontSize: 20 }}>{t.verloren}</h2>
          {verloren.map((a) => (
            <div key={a.nr} className="ps-verlust-p">
              <span className="ps-minus">−{a.max - a.punkte}</span>
              <div className="stapel" style={{ gap: 4 }}>
                <b>{t.aufgabe(a.nr, a.titel)}</b>
                {a.fehler.slice(0, 2).map((f, i) => (
                  <span key={i} className="klein">
                    {f.frage.replace(/\s+/g, " ").slice(0, 160)}{t.deineAntwort}<b>{f.deine.slice(0, 120) || "–"}</b>{t.richtig}<b>{f.loesung.replace(/\s+/g, " ").slice(0, 160) || "–"}</b>
                  </span>
                ))}
              </div>
            </div>
          ))}
          <Link href={`/uebungen/fehlerheft?fach=${probe.fach}`} className="klein">
            {t.zumFehlerheft}
          </Link>
        </section>
      )}

      {offene.map((a) => (
        <section key={a.nr} className="app-kachel" data-test="probe-offen">
          <h2 style={{ fontSize: 20 }}>{t.aufgabePunkte(a.nr, a.titel, a.punkte, a.max)}</h2>
          {a.bewertungen!.map((b, i) => (
            <div key={i} className="stapel" style={{ gap: 8 }}>
              <b>{b.frage}</b>
              <p className="klein" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                {b.antwort || "–"}
              </p>
              {b.korrektur ? <KorrekturAnzeige k={b.korrektur} /> : <p className="leise klein">{m(b.hinweis) ?? t.nichtBewertet}</p>}
            </div>
          ))}
        </section>
      ))}

      <details className="panel">
        <summary>{t.loesungen}</summary>
        <BloeckeAnzeige bloecke={set.bloecke} materialien={{}} />
      </details>
    </>
  );
}
