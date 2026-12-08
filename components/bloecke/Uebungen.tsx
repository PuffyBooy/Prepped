"use client";

/**
 * Die interaktiven Übungen einer Lernseite (neben Quiz und Lernkarten in BloeckeAnzeige.tsx).
 * Alles läuft im Browser; nur „In eigenen Worten“ fragt die KI am Server um Rückmeldung.
 * Ergebnisse gehen über den UebungsKontext nach außen (Fehlerheft, Auswertung eines Übungssets).
 */
import { useState, useTransition } from "react";
import { antwortNormal, antwortStimmt, gemischt, lueckenTeilen, zufallsGenerator, type Block } from "@/lib/bloecke";
import { auswerten as formelAuswerten, eingabeLesen, einsetzen, stimmt, zahlText, zufallsWerte } from "@/lib/rechnen";
import { antwortBewerten } from "@/app/uebungen/bewerten";
import Md from "./Md";
import { FotoPruefen, RechnenAnpassen, Tipps } from "./Lernhilfen";
import { useBeiAbgabe, useUebung } from "./uebung-kontext";
import WarumFalsch from "@/components/mitdenken/WarumFalsch";
import FormelVorschau from "@/components/mitdenken/FormelVorschau";

type B<T extends Block["typ"]> = Extract<Block, { typ: T }>;

/** Rahmen mit Titel, „Prüfen“ und „Nochmal“ – im Prüfungsmodus ohne eigene Knöpfe */
function Rahmen({
  klasse,
  titel,
  standardTitel,
  geprueft,
  ergebnis,
  pruefen,
  nochmal,
  pruefenAus,
  children,
}: {
  klasse: string;
  titel: string;
  standardTitel: string;
  geprueft: boolean;
  ergebnis?: string;
  pruefen?: () => void;
  nochmal?: () => void;
  pruefenAus?: boolean;
  children: React.ReactNode;
}) {
  const { pruefung, abgegeben } = useUebung();
  const knoepfe = !pruefung || abgegeben;
  return (
    <section className={`bk-uebung ${klasse}`}>
      <h3>{titel || standardTitel}</h3>
      {children}
      {knoepfe && (pruefen || nochmal) && (
        <div className="reihe" style={{ gap: 10 }}>
          {geprueft ? (
            <>
              {ergebnis && <b>{ergebnis}</b>}
              {nochmal && !pruefung && (
                <button type="button" className="knopf geist klein" onClick={nochmal}>
                  Nochmal
                </button>
              )}
            </>
          ) : (
            pruefen && (
              <button type="button" className="knopf klein" onClick={pruefen} disabled={pruefenAus}>
                Prüfen
              </button>
            )
          )}
        </div>
      )}
    </section>
  );
}

/* ------------------------------ Lückentext ------------------------------ */

export function Lueckentext({ b }: { b: B<"lueckentext"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const teile = lueckenTeilen(b.text);
  const luecken = teile.filter((t) => t.art === "luecke");
  const [eingaben, setEingaben] = useState<Record<number, string>>({});
  const [geprueft, setGeprueft] = useState(false);
  const zeigen = geprueft && (!pruefung || abgegeben);
  const pruefen = () => {
    setGeprueft(true);
    for (const l of luecken) {
      melden?.({ blockId: b.id, nr: l.nr, typ: b.typ, frage: lueckenSatz(teile, l.nr), deine: eingaben[l.nr] ?? "", loesung: l.antworten[0], richtig: antwortStimmt(eingaben[l.nr] ?? "", l.antworten) });
    }
  };
  useBeiAbgabe(pruefen, geprueft);
  const richtig = luecken.filter((l) => antwortStimmt(eingaben[l.nr] ?? "", l.antworten)).length;
  return (
    <Rahmen
      klasse="bk-lueckentext"
      titel={b.titel}
      standardTitel="Lückentext"
      geprueft={geprueft}
      ergebnis={`${richtig} von ${luecken.length} richtig`}
      pruefen={pruefen}
      nochmal={() => {
        setEingaben({});
        setGeprueft(false);
      }}
    >
      <p className="bk-lueckentext-text">
        {teile.map((t, i) => {
          if (t.art === "text") return <span key={i}>{t.text}</span>;
          const wert = eingaben[t.nr] ?? "";
          const ok = antwortStimmt(wert, t.antworten);
          return (
            <span key={i} className="bk-luecke-wrap">
              <input
                className={`bk-luecke${zeigen ? (ok ? " richtig" : " falsch") : ""}`}
                value={wert}
                readOnly={geprueft}
                size={Math.max(4, Math.min(24, t.antworten[0].length + 2))}
                aria-label={`Lücke ${t.nr + 1}`}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setEingaben((x) => ({ ...x, [t.nr]: e.target.value }))}
              />
              {zeigen && !ok && <span className="bk-luecke-loesung">{t.antworten[0]}</span>}
              {zeigen && !ok && !pruefung && <WarumFalsch frage={lueckenSatz(teile, t.nr)} deine={wert} richtig={t.antworten} />}
            </span>
          );
        })}
      </p>
    </Rahmen>
  );
}

function lueckenSatz(teile: ReturnType<typeof lueckenTeilen>, nr: number) {
  const text = teile.map((t) => (t.art === "text" ? t.text : t.nr === nr ? "___" : t.antworten[0])).join("");
  const stelle = text.indexOf("___");
  return text.slice(Math.max(0, stelle - 80), stelle + 80).trim();
}

/* ------------------------------ Zuordnen ------------------------------ */

export function Zuordnen({ b }: { b: B<"zuordnen"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const paare = b.paare.filter((p) => p.links.trim() && p.rechts.trim());
  const [runde, setRunde] = useState(0);
  const [wahl, setWahl] = useState<Record<number, string>>({});
  const [geprueft, setGeprueft] = useState(false);
  const zeigen = geprueft && (!pruefung || abgegeben);
  const rechts = gemischt([...new Set(paare.map((p) => p.rechts))], `${b.id}:${runde}`);
  const pruefen = () => {
    setGeprueft(true);
    paare.forEach((p, i) => melden?.({ blockId: b.id, nr: i, typ: b.typ, frage: `${p.links} ↔ ?`, deine: wahl[i] ?? "", loesung: p.rechts, richtig: wahl[i] === p.rechts }));
  };
  useBeiAbgabe(pruefen, geprueft);
  if (paare.length < 2) return null;
  const richtig = paare.filter((p, i) => wahl[i] === p.rechts).length;
  return (
    <Rahmen
      klasse="bk-zuordnen"
      titel={b.titel}
      standardTitel="Zuordnen"
      geprueft={geprueft}
      ergebnis={`${richtig} von ${paare.length} richtig`}
      pruefen={pruefen}
      pruefenAus={Object.keys(wahl).length === 0}
      nochmal={() => {
        setWahl({});
        setGeprueft(false);
        setRunde((r) => r + 1);
      }}
    >
      <ul className="bk-paare">
        {paare.map((p, i) => {
          const ok = wahl[i] === p.rechts;
          return (
            <li key={i} className={zeigen ? (ok ? "richtig" : "falsch") : ""}>
              <span className="bk-paar-links">
                <Md text={p.links} inline />
              </span>
              <select className="eingabe" value={wahl[i] ?? ""} disabled={geprueft} onChange={(e) => setWahl((w) => ({ ...w, [i]: e.target.value }))} aria-label={`Passt zu: ${p.links}`}>
                <option value="">– wählen –</option>
                {rechts.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {zeigen && !ok && <span className="bk-luecke-loesung">{p.rechts}</span>}
              {zeigen && !ok && !pruefung && wahl[i] && <WarumFalsch frage={`${p.links} ↔ ?`} deine={wahl[i]} richtig={p.rechts} />}
            </li>
          );
        })}
      </ul>
    </Rahmen>
  );
}

/* ------------------------------ Reihenfolge ------------------------------ */

export function Reihenfolge({ b }: { b: B<"reihenfolge"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const schritte = b.schritte.filter((x) => x.trim());
  const startOrdnung = (runde: number) => {
    const ids = schritte.map((_, i) => i);
    let m = gemischt(ids, `${b.id}:${runde}`);
    // nicht schon richtig sortiert anfangen
    if (m.every((x, i) => x === i) && m.length > 1) m = [...m.slice(1), m[0]];
    return m;
  };
  const [runde, setRunde] = useState(0);
  const [ordnung, setOrdnung] = useState<number[]>(() => startOrdnung(0));
  const [geprueft, setGeprueft] = useState(false);
  const zeigen = geprueft && (!pruefung || abgegeben);
  const pruefen = () => {
    setGeprueft(true);
    melden?.({
      blockId: b.id,
      nr: 0,
      typ: b.typ,
      frage: `In die richtige Reihenfolge bringen: ${b.titel || schritte.slice(0, 3).join(" / ")}`,
      deine: ordnung.map((i) => schritte[i]).join(" → "),
      loesung: schritte.join(" → "),
      richtig: ordnung.every((x, i) => x === i),
    });
  };
  useBeiAbgabe(pruefen, geprueft);
  if (schritte.length < 2) return null;
  const verschieben = (pos: number, um: number) => {
    const ziel = pos + um;
    if (ziel < 0 || ziel >= ordnung.length) return;
    const neu = [...ordnung];
    [neu[pos], neu[ziel]] = [neu[ziel], neu[pos]];
    setOrdnung(neu);
  };
  const richtig = ordnung.filter((x, i) => x === i).length;
  return (
    <Rahmen
      klasse="bk-reihenfolge"
      titel={b.titel}
      standardTitel="Reihenfolge"
      geprueft={geprueft}
      ergebnis={richtig === schritte.length ? "Alles richtig!" : `${richtig} von ${schritte.length} an der richtigen Stelle`}
      pruefen={pruefen}
      nochmal={() => {
        setGeprueft(false);
        setRunde((r) => r + 1);
        setOrdnung(startOrdnung(runde + 1));
      }}
    >
      <ol className="bk-ordnen">
        {ordnung.map((i, pos) => (
          <li key={i} className={zeigen ? (i === pos ? "richtig" : "falsch") : ""}>
            <span className="bk-ordnen-text">
              <Md text={schritte[i]} inline />
            </span>
            {!geprueft && (
              <span className="bk-ordnen-knoepfe">
                <button type="button" className="symbol-knopf" onClick={() => verschieben(pos, -1)} disabled={pos === 0} aria-label="nach oben">
                  ↑
                </button>
                <button type="button" className="symbol-knopf" onClick={() => verschieben(pos, 1)} disabled={pos === ordnung.length - 1} aria-label="nach unten">
                  ↓
                </button>
              </span>
            )}
            {zeigen && i !== pos && <span className="bk-luecke-loesung">gehört an Stelle {i + 1}</span>}
          </li>
        ))}
      </ol>
    </Rahmen>
  );
}

/* ------------------------------ Richtig oder falsch ------------------------------ */

export function RichtigFalsch({ b }: { b: B<"richtigfalsch"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const aussagen = b.aussagen.filter((a) => a.aussage.trim());
  const [wahl, setWahl] = useState<Record<number, boolean>>({});
  const [geprueft, setGeprueft] = useState(false);
  const zeigen = geprueft && (!pruefung || abgegeben);
  const pruefen = () => {
    setGeprueft(true);
    aussagen.forEach((a, i) =>
      melden?.({ blockId: b.id, nr: i, typ: b.typ, frage: `Richtig oder falsch? ${a.aussage}`, deine: wahl[i] === undefined ? "" : wahl[i] ? "richtig" : "falsch", loesung: a.richtig ? "richtig" : "falsch", richtig: wahl[i] === a.richtig }),
    );
  };
  useBeiAbgabe(pruefen, geprueft);
  if (!aussagen.length) return null;
  const richtig = aussagen.filter((a, i) => wahl[i] === a.richtig).length;
  return (
    <Rahmen
      klasse="bk-richtigfalsch"
      titel={b.titel}
      standardTitel="Richtig oder falsch?"
      geprueft={geprueft}
      ergebnis={`${richtig} von ${aussagen.length} richtig`}
      pruefen={pruefen}
      pruefenAus={Object.keys(wahl).length === 0}
      nochmal={() => {
        setWahl({});
        setGeprueft(false);
      }}
    >
      <ol>
        {aussagen.map((a, i) => (
          <li key={i}>
            <Md text={a.aussage} />
            <div className="reihe" style={{ gap: 8 }} role="radiogroup">
              {[true, false].map((w) => {
                const gewaehlt = wahl[i] === w;
                const zustand = zeigen ? (w === a.richtig ? " richtig" : gewaehlt ? " falsch" : "") : gewaehlt ? " gewaehlt" : "";
                return (
                  <button type="button" key={String(w)} role="radio" aria-checked={gewaehlt} className={`bk-antwort bk-rf${zustand}`} onClick={() => !geprueft && setWahl((x) => ({ ...x, [i]: w }))}>
                    {w ? "Richtig" : "Falsch"}
                  </button>
                );
              })}
            </div>
            {zeigen && a.erklaerung.trim() && (
              <div className="bk-erklaerung">
                <Md text={a.erklaerung} />
              </div>
            )}
          </li>
        ))}
      </ol>
    </Rahmen>
  );
}

/* ------------------------------ Rechnen mit Zufallszahlen ------------------------------ */

export function Rechnen({ b }: { b: B<"rechnen"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const [runde, setRunde] = useState(0);
  const [eingaben, setEingaben] = useState<Record<number, string>>({});
  const [geprueft, setGeprueft] = useState(false);
  const [tipps, setTipps] = useState<Record<number, number>>({});
  // „Tipp im richtigen Moment“: wie oft jede Aufgabe schon falsch geprüft wurde (bleibt bei „Nochmal“)
  const [falschZahl, setFalschZahl] = useState<Record<number, number>>({});
  // „Anpassen“: eine Aufgabe nach der anderen, die Zahlen werden schwerer oder leichter
  const [anpassen, setAnpassen] = useState(false);
  const zeigen = geprueft && (!pruefung || abgegeben);
  // gleiche Zahlen am Server und im Browser (Startwert), neue Zahlen mit „Neue Zahlen“
  const aufgaben = b.aufgaben.map((a, i) => {
    const werte = zufallsWerte(a.variablen, zufallsGenerator(`${b.id}:${i}:${runde}`));
    let ergebnis: number | null = null;
    try {
      ergebnis = formelAuswerten(a.ergebnis, werte);
    } catch {}
    return { a, werte, ergebnis };
  });
  const ok = (i: number) => {
    const x = eingabeLesen(eingaben[i] ?? "");
    const e = aufgaben[i].ergebnis;
    return x !== null && e !== null && stimmt(x, e, aufgaben[i].a.stellen);
  };
  const pruefen = () => {
    setGeprueft(true);
    setFalschZahl((x) => Object.fromEntries(aufgaben.map((_, i) => [i, (x[i] ?? 0) + (ok(i) ? 0 : 1)])));
    aufgaben.forEach(({ a, werte, ergebnis }, i) =>
      melden?.({
        blockId: b.id,
        nr: i,
        typ: b.typ,
        frage: einsetzen(a.frage, werte, a.stellen),
        deine: eingaben[i] ?? "",
        loesung: ergebnis === null ? "?" : `${zahlText(ergebnis, a.stellen)}${a.einheit ? ` ${a.einheit}` : ""}`,
        richtig: ok(i),
        tipps: tipps[i] ?? 0,
      }),
    );
  };
  useBeiAbgabe(pruefen, geprueft);
  const richtig = aufgaben.filter((_, i) => ok(i)).length;
  if (anpassen && !pruefung && b.aufgaben.length) {
    return (
      <section className="bk-uebung bk-rechnen">
        <h3>{b.titel || "Rechnen"} · Anpassen</h3>
        <RechnenAnpassen b={b} beenden={() => setAnpassen(false)} />
      </section>
    );
  }
  return (
    <Rahmen
      klasse="bk-rechnen"
      titel={b.titel}
      standardTitel="Rechnen"
      geprueft={geprueft}
      ergebnis={`${richtig} von ${aufgaben.length} richtig`}
      pruefen={pruefen}
      nochmal={() => {
        setEingaben({});
        setGeprueft(false);
        setTipps({});
        setRunde((r) => r + 1);
      }}
    >
      <ol>
        {aufgaben.map(({ a, werte, ergebnis }, i) => (
          <li key={i}>
            <Md text={einsetzen(a.frage, werte, a.stellen)} />
            <div className="reihe" style={{ gap: 8, alignItems: "center" }}>
              <input
                className={`eingabe bk-zahl${zeigen ? (ok(i) ? " richtig" : " falsch") : ""}`}
                inputMode="decimal"
                value={eingaben[i] ?? ""}
                readOnly={geprueft}
                onChange={(e) => setEingaben((x) => ({ ...x, [i]: e.target.value }))}
                aria-label={`Ergebnis Aufgabe ${i + 1}`}
                placeholder="Ergebnis"
              />
              {a.einheit && <span>{a.einheit}</span>}
              {a.stellen > 0 && <span className="leise klein">auf {a.stellen} Nachkommastelle{a.stellen === 1 ? "" : "n"}</span>}
            </div>
            {!pruefung && !geprueft && (
              <Tipps
                tipps={a.tipps ?? []}
                anzahl={tipps[i] ?? 0}
                setAnzahl={(n) => setTipps((x) => ({ ...x, [i]: n }))}
                ersetzen={(t) => einsetzen(t, werte, a.stellen)}
                angebot={{ id: `${b.id}:${i}`, eingabe: eingaben[i] ?? "", falsch: falschZahl[i] ?? 0 }}
              />
            )}
            {!pruefung && <FotoPruefen blockId={b.id} nr={i} werte={werte} />}
            {zeigen && (
              <div className="bk-erklaerung">
                {!ok(i) && ergebnis !== null && (
                  <p style={{ margin: "0 0 6px" }}>
                    Richtig: <b>{zahlText(ergebnis, a.stellen)}</b> {a.einheit}
                    {!pruefung && <WarumFalsch frage={einsetzen(a.frage, werte, a.stellen)} deine={eingaben[i] ?? ""} richtig={zahlText(ergebnis, a.stellen)} formel={a.ergebnis} werte={werte} stellen={a.stellen} />}
                  </p>
                )}
                {a.loesung.trim() && <Md text={einsetzen(a.loesung, werte, a.stellen)} />}
              </div>
            )}
          </li>
        ))}
      </ol>
      {!pruefung && !geprueft && (
        <div className="reihe" style={{ gap: 8 }}>
          <button type="button" className="knopf geist klein" onClick={() => setRunde((r) => r + 1)}>
            Neue Zahlen
          </button>
          <button type="button" className="knopf geist klein" onClick={() => setAnpassen(true)} title="Eine Aufgabe nach der anderen – läuft es gut, werden die Zahlen schwerer, hakt es, leichter.">
            🎯 Anpassen
          </button>
        </div>
      )}
    </Rahmen>
  );
}

/* ------------------------------ Fehler finden ------------------------------ */

export function Fehlersuche({ b }: { b: B<"fehlersuche"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const [wahl, setWahl] = useState<Record<number, number>>({});
  const [geprueft, setGeprueft] = useState(false);
  // ohne Prüfungsmodus: sofort nach dem Klick auflösen
  const sofort = !pruefung;
  const pruefen = () => {
    setGeprueft(true);
    b.aufgaben.forEach((a, i) =>
      melden?.({ blockId: b.id, nr: i, typ: b.typ, frage: `Fehler finden: ${a.angabe}`, deine: wahl[i] === undefined ? "" : a.schritte[wahl[i]], loesung: a.schritte[a.fehler] ?? "", richtig: wahl[i] === a.fehler }),
    );
  };
  useBeiAbgabe(pruefen, geprueft);
  return (
    <Rahmen klasse="bk-fehlersuche" titel={b.titel} standardTitel="Wo steckt der Fehler?" geprueft={geprueft}>
      <p className="leise klein" style={{ margin: 0 }}>
        Tippe auf den Schritt, der falsch ist.
      </p>
      <ol>
        {b.aufgaben.map((a, i) => {
          const gewaehlt = wahl[i];
          const aufgeloest = (sofort && gewaehlt !== undefined) || (pruefung && abgegeben);
          return (
            <li key={i}>
              <Md text={a.angabe} />
              <div className="bk-antworten">
                {a.schritte.map((s, j) => {
                  const zustand = aufgeloest ? (j === a.fehler ? " falsch" : gewaehlt === j ? " gewaehlt" : "") : gewaehlt === j ? " gewaehlt" : "";
                  return (
                    <button
                      type="button"
                      key={j}
                      className={`bk-antwort${zustand}`}
                      onClick={() => {
                        if (aufgeloest && sofort) return;
                        setWahl((w) => ({ ...w, [i]: j }));
                        if (sofort) melden?.({ blockId: b.id, nr: i, typ: b.typ, frage: `Fehler finden: ${a.angabe}`, deine: s, loesung: a.schritte[a.fehler] ?? "", richtig: j === a.fehler });
                      }}
                    >
                      <span className="bk-buchstabe">{j + 1}.</span>
                      <Md text={s} inline />
                    </button>
                  );
                })}
              </div>
              {aufgeloest && (
                <div className="bk-erklaerung">
                  <b>{gewaehlt === a.fehler ? "Richtig gefunden!" : `Der Fehler steckt in Schritt ${a.fehler + 1}.`}</b>
                  {a.erklaerung.trim() && <Md text={a.erklaerung} />}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {sofort && Object.keys(wahl).length > 0 && (
        <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => setWahl({})}>
          Nochmal
        </button>
      )}
    </Rahmen>
  );
}

/* ------------------------------ In eigenen Worten ------------------------------ */

export function Erklaeren({ b }: { b: B<"erklaeren"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const [texte, setTexte] = useState<Record<number, string>>({});
  const [rueck, setRueck] = useState<Record<number, { punkte?: number; text: string }>>({});
  const [laeuft, starten] = useTransition();
  const [aktiv, setAktiv] = useState<number | null>(null);
  // Prüfungsmodus: keine KI (das wären viele Aufrufe auf einmal) – nach der Abgabe Musterlösung zum Vergleichen
  const [abgabeGezeigt, setAbgabeGezeigt] = useState(false);
  useBeiAbgabe(() => {
    setAbgabeGezeigt(true);
    b.fragen.forEach((f, i) => melden?.({ blockId: b.id, nr: i, typ: b.typ, frage: f.frage, deine: texte[i] ?? "", loesung: f.muster, richtig: false }));
  }, abgabeGezeigt);
  return (
    <Rahmen klasse="bk-erklaeren" titel={b.titel} standardTitel="In eigenen Worten" geprueft={false}>
      <ol>
        {b.fragen.map((f, i) => (
          <li key={i}>
            <Md text={f.frage} />
            <textarea
              className="eingabe"
              rows={3}
              maxLength={2000}
              value={texte[i] ?? ""}
              readOnly={pruefung && abgegeben}
              onChange={(e) => setTexte((x) => ({ ...x, [i]: e.target.value }))}
              aria-label={`Deine Antwort zu Frage ${i + 1}`}
              placeholder="Deine Antwort …"
            />
            <FormelVorschau text={texte[i] ?? ""} />
            {!pruefung && (
              <div className="reihe" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="knopf klein"
                  disabled={laeuft || (texte[i] ?? "").trim().length < 3}
                  onClick={() => {
                    setAktiv(i);
                    starten(async () => {
                      const r = await antwortBewerten(f.frage, f.muster, texte[i] ?? "");
                      setRueck((x) => ({ ...x, [i]: { punkte: r.punkte, text: r.text } }));
                      if (r.ok && r.punkte !== undefined) melden?.({ blockId: b.id, nr: i, typ: b.typ, frage: f.frage, deine: texte[i] ?? "", loesung: f.muster, richtig: r.punkte >= 2 });
                    });
                  }}
                >
                  {laeuft && aktiv === i ? "KI liest …" : "Rückmeldung von der KI"}
                </button>
                <span className="leise klein">zählt als 1 Tutor-Frage</span>
              </div>
            )}
            {rueck[i] && (
              <div className="bk-erklaerung" role="status">
                {rueck[i].punkte !== undefined && <b>{["Noch nicht", "Ansatzweise", "Fast", "Richtig"][rueck[i].punkte!]} ({rueck[i].punkte} von 3)</b>}
                <Md text={rueck[i].text} kiAntwort />
              </div>
            )}
            {(!pruefung || abgegeben) && (
              <details>
                <summary>Musterlösung</summary>
                <Md text={f.muster} />
              </details>
            )}
          </li>
        ))}
      </ol>
    </Rahmen>
  );
}

/* ------------------------------ Vokabeltrainer ------------------------------ */

type Richtung = "hin" | "zurueck" | "gemischt";

export function Vokabeln({ b }: { b: B<"vokabeln"> }) {
  const { melden, pruefung, abgegeben } = useUebung();
  const paare = b.paare.filter((p) => p.wort.trim() && p.bedeutung.trim());
  const [richtung, setRichtung] = useState<Richtung>("hin");
  const [runde, setRunde] = useState(0);
  const stapelFuer = (r: number, ri: Richtung) =>
    gemischt(
      paare.map((_, i) => ({ i, zurueck: ri === "zurueck" || (ri === "gemischt" && zufallsGenerator(`${b.id}:${r}:${i}`)() < 0.5) })),
      `${b.id}:${r}`,
    );
  const [stapel, setStapel] = useState(() => stapelFuer(0, "hin"));
  const [eingabe, setEingabe] = useState("");
  const [antwort, setAntwort] = useState<null | { ok: boolean; richtig: string }>(null);
  const [gekonnt, setGekonnt] = useState(0);
  const [falsch, setFalsch] = useState<number[]>([]);
  const neu = (ri: Richtung, r: number) => {
    setStapel(stapelFuer(r, ri));
    setRunde(r);
    setAntwort(null);
    setEingabe("");
    setGekonnt(0);
    setFalsch([]);
  };
  useBeiAbgabe(() => {
    // Prüfungsmodus: was noch nicht beantwortet ist, zählt als falsch
    stapel.forEach((k) => melden?.({ blockId: b.id, nr: k.i, typ: b.typ, frage: k.zurueck ? paare[k.i].bedeutung : paare[k.i].wort, deine: "", loesung: k.zurueck ? paare[k.i].wort : paare[k.i].bedeutung, richtig: false }));
    setStapel([]);
  }, stapel.length === 0);
  if (!paare.length) return null;
  const karte = stapel[0];
  const gesamt = paare.length;
  const fertig = !karte;
  const frageText = karte ? (karte.zurueck ? paare[karte.i].bedeutung : paare[karte.i].wort) : "";
  const loesung = karte ? (karte.zurueck ? paare[karte.i].wort : paare[karte.i].bedeutung) : "";
  const pruefen = () => {
    const ok = antwortStimmt(eingabe, loesung);
    setAntwort({ ok, richtig: loesung });
    if (!falsch.includes(karte.i) || pruefung) melden?.({ blockId: b.id, nr: karte.i, typ: b.typ, frage: frageText, deine: eingabe, loesung, richtig: ok });
    if (ok) setGekonnt((g) => g + 1);
    else setFalsch((f) => (f.includes(karte.i) ? f : [...f, karte.i]));
  };
  const weiter = () => {
    // Falsche kommen später nochmal dran (im Prüfungsmodus nicht)
    setStapel(([erste, ...rest]) => (antwort?.ok || pruefung ? rest : [...rest, erste]));
    setAntwort(null);
    setEingabe("");
  };
  return (
    <section className="bk-uebung bk-vokabeln">
      <header className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
        <h3>{b.titel || "Vokabeln"}</h3>
        {!pruefung && (
          <select className="eingabe schmal" value={richtung} onChange={(e) => (setRichtung(e.target.value as Richtung), neu(e.target.value as Richtung, runde + 1))} aria-label="Richtung">
            <option value="hin">
              {b.links || "Wort"} → {b.rechts || "Bedeutung"}
            </option>
            <option value="zurueck">
              {b.rechts || "Bedeutung"} → {b.links || "Wort"}
            </option>
            <option value="gemischt">gemischt</option>
          </select>
        )}
      </header>
      <div className="bk-vokabel-stand leise klein">
        {gekonnt} von {gesamt} gekonnt{falsch.length > 0 && !fertig ? ` · ${falsch.length} kommen nochmal` : ""}
      </div>
      {fertig ? (
        <div className="stapel" style={{ gap: 8 }}>
          <b>{pruefung && abgegeben ? `${gekonnt} von ${gesamt} gewusst.` : falsch.length ? `Geschafft! ${falsch.length} Wörter waren beim ersten Mal falsch.` : "Alles beim ersten Mal gewusst!"}</b>
          {falsch.length > 0 && (
            <p className="klein" style={{ margin: 0 }}>
              Üben: {falsch.map((i) => paare[i].wort).join(", ")}
            </p>
          )}
          {!pruefung && (
            <button type="button" className="knopf klein" style={{ justifySelf: "start" }} onClick={() => neu(richtung, runde + 1)}>
              Nochmal von vorn
            </button>
          )}
        </div>
      ) : (
        <form
          className="stapel"
          style={{ gap: 8 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (antwort) weiter();
            else if (eingabe.trim()) pruefen();
          }}
        >
          <div className="bk-vokabel-wort">{frageText}</div>
          <input
            className={`eingabe${antwort ? (antwort.ok ? " richtig" : " falsch") : ""}`}
            value={eingabe}
            readOnly={!!antwort}
            onChange={(e) => setEingabe(e.target.value)}
            placeholder={karte.zurueck ? b.links || "Wort" : b.rechts || "Bedeutung"}
            aria-label="Deine Antwort"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
          {antwort && !antwort.ok && (
            <p className="bk-erklaerung" style={{ margin: 0 }}>
              Richtig: <b>{antwort.richtig}</b>
              {antwortNormal(eingabe) ? "" : " (nichts eingegeben)"}
              {!pruefung && antwortNormal(eingabe) && <WarumFalsch frage={frageText} deine={eingabe} richtig={antwort.richtig} />}
            </p>
          )}
          {antwort?.ok && <p className="bk-erklaerung" style={{ margin: 0 }}>Richtig! {antwort.richtig !== eingabe.trim() && <span className="leise">({antwort.richtig})</span>}</p>}
          <div className="reihe" style={{ gap: 8 }}>
            <button type="submit" className="knopf klein" disabled={!antwort && !eingabe.trim()}>
              {antwort ? "Weiter" : "Prüfen"}
            </button>
            {!antwort && !pruefung && (
              <button
                type="button"
                className="knopf geist klein"
                onClick={() => {
                  setEingabe("");
                  setAntwort({ ok: false, richtig: loesung });
                  if (!falsch.includes(karte.i)) melden?.({ blockId: b.id, nr: karte.i, typ: b.typ, frage: frageText, deine: "", loesung, richtig: false });
                  setFalsch((f) => (f.includes(karte.i) ? f : [...f, karte.i]));
                }}
              >
                Weiß ich nicht
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
