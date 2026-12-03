"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Ikon from "@/components/Ikon";
import { antwortAktion } from "@/app/sprachen/aktionen";
import { vorlesenMoeglich, wortVorlesen } from "@/lib/browser/vorlesen";
import { antwortPruefen, LEITNER_NAMEN, type Pruefung, type Richtung, type SprachInfo } from "@/lib/sprachen";
import { standSchluessel, type ListeDaten, type StandDaten } from "./typen";

export type Karte = { eintragId: string; richtung: Richtung };

/** Leitner-Leiter: 5 Fächer, das aktuelle hervorgehoben */
export function Leiter({ fach }: { fach: number }) {
  return (
    <div className="sp-leiter" aria-label={`Fach ${fach} von 5`} data-fach={fach}>
      {LEITNER_NAMEN.map((n, i) => (
        <span key={n} className={i + 1 === fach ? "an" : i + 1 < fach ? "vorbei" : undefined}>
          {n}
        </span>
      ))}
    </div>
  );
}

/** Knopf „anhören“: liest das Wort mit der Stimme des Geräts in der Fremdsprache vor (nichts geht an einen Dienst) */
export function Anhoeren({ text, stimme, klein = true }: { text: string; stimme: string | null; klein?: boolean }) {
  const [da, setDa] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- erst im Browser bekannt
    setDa(Boolean(stimme) && vorlesenMoeglich());
  }, [stimme]);
  if (!da || !stimme || !text.trim()) return null;
  return (
    <button type="button" className={`knopf geist${klein ? " klein" : ""} sp-anhoeren`} onClick={() => wortVorlesen(text, stimme)} title="Mit der Stimme deines Geräts vorlesen">
      <Ikon name="lautsprecher" groesse={15} /> anhören
    </button>
  );
}

/** Sonderzeichen-Leiste: setzt das Zeichen an der Schreibmarke ein */
export function Tasten({ tasten, feld, setze }: { tasten: string[]; feld: React.RefObject<HTMLInputElement | null>; setze: (wert: string) => void }) {
  if (!tasten.length) return null;
  return (
    <div className="sp-tasten" aria-label="Sonderzeichen">
      {tasten.map((t) => (
        <button
          key={t}
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const f = feld.current;
            if (!f) return;
            const a = f.selectionStart ?? f.value.length;
            const b = f.selectionEnd ?? f.value.length;
            const neu = f.value.slice(0, a) + t + f.value.slice(b);
            setze(neu);
            requestAnimationFrame(() => {
              f.focus();
              f.setSelectionRange(a + t.length, a + t.length);
            });
          }}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

type Ergebnis = Pruefung & { fach: number | null; tage: number | null; eingabe: string };

/**
 * Abfrage einer Vokabelliste: tippen statt ankreuzen. Die erste Antwort zu einer Karte prüft und speichert der Server
 * (Leitner-Fach, Fehlerheft); falsche Karten kommen am Ende der Runde nochmal – dann wird nur im Browser geprüft.
 */
export default function VokabelAbfrage({
  liste,
  karten: start,
  sprache,
  fachName,
  stand,
  neuerStand,
  fertig,
}: {
  liste: ListeDaten;
  karten: Karte[];
  sprache: SprachInfo | null;
  fachName: string;
  stand: StandDaten;
  neuerStand: (schluessel: string, fach: number, tage: number) => void;
  fertig: () => void;
}) {
  const nachId = useMemo(() => new Map(liste.eintraege.map((e) => [e.id, e])), [liste.eintraege]);
  const [karten, setKarten] = useState<(Karte & { nochmal?: boolean })[]>(start);
  const [pos, setPos] = useState(0);
  const [eingabe, setEingabe] = useState("");
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");
  const [zaehler, setZaehler] = useState({ richtig: 0, fast: 0, falsch: 0 });
  const feld = useRef<HTMLInputElement>(null);
  const weiterKnopf = useRef<HTMLButtonElement>(null);
  const sprachName = sprache?.name ?? fachName;

  const karte = karten[pos];
  const e = karte ? nachId.get(karte.eintragId) : undefined;
  useEffect(() => {
    if (ergebnis) weiterKnopf.current?.focus();
    else feld.current?.focus();
  }, [ergebnis, pos]);

  if (!karte || !e) {
    const gesamt = zaehler.richtig + zaehler.fast + zaehler.falsch;
    return (
      <section className="sp-abfrage sp-karte-rahmen" data-fertig>
        <h3>Runde geschafft</h3>
        <p>
          {gesamt === 0 ? "Keine Karten." : `${zaehler.richtig} richtig, ${zaehler.fast} fast richtig, ${zaehler.falsch} falsch.`}{" "}
          {zaehler.falsch > 0 ? "Die falschen kommen morgen wieder dran." : gesamt > 0 ? "Stark!" : ""}
        </p>
        <div className="reihe" style={{ gap: 8 }}>
          <button type="button" className="knopf" onClick={fertig}>
            Zurück zur Übersicht
          </button>
        </div>
      </section>
    );
  }

  const hin = karte.richtung === "hin";
  const frage = hin ? e.wort : e.uebersetzung;
  const loesung = hin ? e.uebersetzung : e.wort;
  const fremdWort = e.wort;
  const fachJetzt = stand[standSchluessel(liste.id, e.id, karte.richtung)]?.fach ?? 0;

  const pruefen = async (text: string) => {
    if (laeuft) return;
    setFehler("");
    if (karte.nochmal) {
      // zweiter Versuch in derselben Runde: nur üben, nichts speichern
      const p = antwortPruefen(text, loesung, { artikelOptional: liste.artikelOptional, sprache, deutsch: hin });
      setErgebnis({ ...p, fach: null, tage: null, eingabe: text });
      return;
    }
    setLaeuft(true);
    const r = await antwortAktion(liste.id, e.id, karte.richtung, text);
    setLaeuft(false);
    if (!r.ok) {
      setFehler(r.text);
      return;
    }
    setErgebnis({ ...r.p, fach: r.fach, tage: r.tage, eingabe: text });
    setZaehler((z) => ({ ...z, [r.p.urteil]: z[r.p.urteil] + 1 }));
    neuerStand(standSchluessel(liste.id, e.id, karte.richtung), r.fach, r.tage);
  };

  const weiter = () => {
    if (ergebnis?.urteil === "falsch" && !karte.nochmal) setKarten((k) => [...k, { ...karte, nochmal: true }]);
    setPos((p) => p + 1);
    setErgebnis(null);
    setEingabe("");
  };

  const anteil = Math.round((pos / karten.length) * 100);
  return (
    <section className="sp-abfrage" data-urteil={ergebnis?.urteil ?? ""}>
      <div className="sp-zwischen">
        <span className="sp-klein">{karte.nochmal ? "Nochmal" : "Runde"}</span>
        <span className="sp-klein mono">
          {pos + 1} / {karten.length}
        </span>
      </div>
      <div className="sp-balken" aria-hidden>
        <i style={{ width: `${anteil}%` }} />
      </div>
      <div className="sp-vkarte">
        <span className="sp-klein">{hin ? `${sprachName} → Deutsch` : `Deutsch → ${sprachName}`}</span>
        <strong className="sp-frage" lang={hin ? sprache?.stimme ?? undefined : "de"}>
          {frage}
        </strong>
        {hin && <Anhoeren text={fremdWort} stimme={sprache?.stimme ?? null} />}
      </div>
      <form
        className="stapel"
        style={{ gap: 8 }}
        onSubmit={(ev) => {
          ev.preventDefault();
          if (ergebnis) weiter();
          else if (eingabe.trim()) void pruefen(eingabe);
        }}
      >
        <input
          ref={feld}
          className={`eingabe sp-eingabe${ergebnis ? ` ${ergebnis.urteil}` : ""}`}
          value={ergebnis ? ergebnis.eingabe : eingabe}
          readOnly={Boolean(ergebnis) || laeuft}
          onChange={(ev) => setEingabe(ev.target.value)}
          placeholder={hin ? "auf Deutsch" : `auf ${sprachName}`}
          aria-label="Deine Antwort"
          lang={hin ? "de" : (sprache?.stimme ?? undefined)}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        {!hin && !ergebnis && <Tasten tasten={sprache?.tasten ?? []} feld={feld} setze={setEingabe} />}
        {ergebnis && (
          <div className={`sp-ergebnis ${ergebnis.urteil}`} role="status">
            {ergebnis.urteil === "richtig" ? (
              <b>Richtig!{normalGleich(ergebnis.eingabe, ergebnis.loesung) ? "" : ` (${ergebnis.loesung})`}</b>
            ) : ergebnis.urteil === "fast" ? (
              <>
                <b>Fast richtig – Akzent</b>
                <span>
                  <s>{ergebnis.eingabe}</s> → {ergebnis.loesung}
                  {ergebnis.fach ? " · zählt halb, das Wort bleibt in seinem Fach" : ""}
                </span>
              </>
            ) : (
              <>
                <b>{ergebnis.hinweis ?? "Leider falsch"}</b>
                <span>
                  Richtig: <b>{ergebnis.loesung}</b>
                  {ergebnis.fach ? " · kommt morgen wieder" : ""}
                </span>
              </>
            )}
            {!hin && <Anhoeren text={ergebnis.loesung} stimme={sprache?.stimme ?? null} />}
          </div>
        )}
        {ergebnis?.fach ? (
          <div className="stapel" style={{ gap: 4 }}>
            <span className="sp-klein">Nächste Wiederholung: in {ergebnis.tage === 1 ? "1 Tag" : `${ergebnis.tage} Tagen`}</span>
            <Leiter fach={ergebnis.fach} />
          </div>
        ) : (
          !ergebnis && fachJetzt > 0 && <span className="sp-klein">Fach {fachJetzt} von 5</span>
        )}
        {fehler && <p className="meldung fehler">{fehler}</p>}
        <div className="reihe" style={{ gap: 8 }}>
          {ergebnis ? (
            <button ref={weiterKnopf} type="submit" className="knopf">
              Weiter <Ikon name="weiter" groesse={16} />
            </button>
          ) : (
            <>
              <button type="submit" className="knopf" disabled={!eingabe.trim() || laeuft}>
                {laeuft ? "Prüfe …" : "Prüfen"}
              </button>
              <button type="button" className="knopf geist" disabled={laeuft} onClick={() => void pruefen("")}>
                Weiß ich nicht
              </button>
            </>
          )}
          <button type="button" className="knopf geist klein" style={{ marginLeft: "auto" }} onClick={fertig}>
            Beenden
          </button>
        </div>
      </form>
    </section>
  );
}

function normalGleich(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
