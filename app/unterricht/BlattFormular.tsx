"use client";
import Info from "@/components/Info";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { aufgabenZerlegen, BELOHNUNG_VORSCHLAEGE, belohnungKurz, beispielText, bonusZerlegen, MAX_BELOHNUNG, MAX_BONUS, noetigeAnzahl } from "@/lib/aufgaben-parser";
import { blattSpeichernAktion, type Ergebnis } from "./aktionen";

type Vorlage = { id: number; titel: string; eingabe: string; frist: string; nachFrist: string; schwelle: number; dateiAbgabe: boolean; bonus?: { belohnung: string; eingabe: string }[] };

/** Aufgabenblatt anlegen oder bearbeiten. Unter der Eingabe sieht man gleich, welche Beispiele erkannt wurden. */
/** `ziel`: für einen Kurs (neu) oder eine Klasse (ältere Blätter); `zurueck`: Link zurück */
export default function BlattFormular({ ziel, vorlage, zurueck }: { ziel: { kursId: number } | { klasseId: number }; vorlage?: Vorlage; zurueck?: string }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(blattSpeichernAktion, null);
  const [eingabe, setEingabe] = useState(vorlage?.eingabe ?? "");
  const [schwelle, setSchwelle] = useState(vorlage?.schwelle ?? 80);
  const zerlegt = useMemo(() => aufgabenZerlegen(eingabe), [eingabe]);
  const anzahl = zerlegt.beispiele.length;
  // freiwillige Bonus-Stufen (z. B. Plus, Doppel-Plus)
  const [bonus, setBonus] = useState<{ belohnung: string; eingabe: string }[]>(vorlage?.bonus?.length ? vorlage.bonus : []);
  const bonusGeprueft = useMemo(() => bonusZerlegen(bonus, zerlegt.beispiele.map((b) => b.id)), [bonus, zerlegt]);
  const bonusAendern = (i: number, feld: "belohnung" | "eingabe", wert: string) => setBonus((b) => b.map((x, j) => (j === i ? { ...x, [feld]: wert } : x)));

  return (
    <form className="panel" action={aktion}>
      <h2>{vorlage ? "Blatt bearbeiten" : "Neues Aufgabenblatt"}</h2>
      {"kursId" in ziel ? <input type="hidden" name="kursId" value={ziel.kursId} /> : <input type="hidden" name="klasseId" value={ziel.klasseId} />}
      {vorlage && <input type="hidden" name="blattId" value={vorlage.id} />}

      <div className="feld">
        <label htmlFor="titel">Titel</label>
        <input className="eingabe" id="titel" name="titel" defaultValue={vorlage?.titel ?? ""} placeholder="z. B. Hausübung Integrale" maxLength={100} required />
      </div>

      <div className="feld">
        <label htmlFor="eingabe">
          Beispiele
          <Info>So eintippen wie im Buch: „2.16a-d 2.18 3.1-3.4“. Bindestrich = von–bis, Buchstaben = Unterpunkte. Prepped zerlegt das in einzelne Beispiele zum Abhaken – du siehst unten gleich, was erkannt wurde.</Info>
        </label>
        <textarea
          className="eingabe mono"
          id="eingabe"
          name="eingabe"
          rows={3}
          value={eingabe}
          onChange={(e) => setEingabe(e.target.value)}
          placeholder="z. B. 2.16a-d 2.18 3.1-3.4"
          maxLength={2000}
          required
        />
        <span className="hilfe">
          Es zählt die Nummer: „2.16a-d“ ist ein Beispiel mit den Teilen a–d. Bereiche: „3.1-3.4“ oder „3.1-4“. Trennen mit Leerzeichen,
          Komma oder „und“.
        </span>
      </div>

      <div className="blatt-vorschau" aria-live="polite">
        {anzahl === 0 ? (
          <span className="leise klein">Hier erscheinen die erkannten Beispiele.</span>
        ) : (
          <>
            <span className="klein">
              <b>{anzahl}</b> {anzahl === 1 ? "Beispiel" : "Beispiele"} · nötig sind <b>{noetigeAnzahl(anzahl, schwelle)}</b> ({schwelle} %)
            </span>
            <div className="beispiel-chips">
              {zerlegt.beispiele.map((b) => (
                <span key={b.id} className="abzeichen grau mono">
                  {beispielText(b)}
                </span>
              ))}
            </div>
          </>
        )}
        {zerlegt.unbekannt.length > 0 && (
          <span className="meldung fehler klein">Nicht verstanden: {zerlegt.unbekannt.map((u) => `„${u}“`).join(", ")}</span>
        )}
      </div>

      <fieldset className="feld" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <legend style={{ fontWeight: 600, padding: 0, marginBottom: 6 }}>
          Freiwillige Beispiele (Bonus)
          <Info>Zusätzliche Beispiele, z. B. für ein Plus oder Doppel-Plus. Sie zählen nicht zu den nötigen Prozent. Wer alle Beispiele einer Stufe abhakt, bekommt die Belohnung – du siehst es in der Tabelle in Gold.</Info>
        </legend>
        <datalist id="belohnungen">
          {BELOHNUNG_VORSCHLAEGE.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        {bonus.map((b, i) => {
          const g = bonusGeprueft.gruppen.find((x) => x.eingabe === b.eingabe.trim());
          return (
            <div key={i} className="stapel" style={{ gap: 6 }}>
              <div className="bonus-zeile">
                <input
                  className="eingabe"
                  name="bonusBelohnung"
                  list="belohnungen"
                  aria-label={`Belohnung ${i + 1}`}
                  value={b.belohnung}
                  maxLength={MAX_BELOHNUNG}
                  onChange={(e) => bonusAendern(i, "belohnung", e.target.value)}
                  placeholder="z. B. Plus"
                />
                <div className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
                  <input
                    className="eingabe mono"
                    name="bonusEingabe"
                    aria-label={`Bonus-Beispiele ${i + 1}`}
                    value={b.eingabe}
                    maxLength={2000}
                    onChange={(e) => bonusAendern(i, "eingabe", e.target.value)}
                    placeholder="z. B. 2.20 2.21"
                    style={{ flex: 1, minWidth: 0 }}
                  />
                  <button type="button" className="knopf geist klein" aria-label={`Bonus-Stufe ${i + 1} entfernen`} onClick={() => setBonus((x) => x.filter((_, j) => j !== i))}>
                    ✕
                  </button>
                </div>
              </div>
              {g && (
                <div className="beispiel-chips">
                  <span className="abzeichen gold">{belohnungKurz(g.belohnung)}</span>
                  {g.beispiele.map((x) => (
                    <span key={x.id} className="abzeichen gold mono">
                      {beispielText(x)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {bonusGeprueft.fehler && <span className="meldung fehler klein">{bonusGeprueft.fehler}</span>}
        {bonus.length < MAX_BONUS && (
          <button
            type="button"
            className="knopf geist klein"
            style={{ justifySelf: "start" }}
            onClick={() => setBonus((x) => [...x, { belohnung: x.length === 0 ? "Plus" : x.length === 1 ? "Doppel-Plus" : "", eingabe: "" }])}
          >
            + {bonus.length ? "Weitere Bonus-Stufe" : "Bonus-Beispiele (z. B. für ein Plus)"}
          </button>
        )}
      </fieldset>

      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="frist">Frist (optional)</label>
          <input className="eingabe" id="frist" name="frist" type="datetime-local" defaultValue={vorlage?.frist ?? ""} />
        </div>
        <div className="feld">
          <label htmlFor="nachFrist">
            Nach der Frist
            <Info>„Weiter abhaken“: geht auch nach der Frist, wird aber als „verspätet“ markiert – du siehst es in der Übersicht. „Gesperrt“: nach der Frist kann niemand mehr etwas ändern.</Info>
          </label>
          <Auswahl className="eingabe" id="nachFrist" name="nachFrist" defaultValue={vorlage?.nachFrist ?? "verspaetet"}>
            <option value="verspaetet">weiter abhaken, als „verspätet“ markiert</option>
            <option value="sperren">gesperrt, nichts mehr ändern</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="schwelle">
            Nötig in %
            <Info>Wie viele Beispiele jemand mindestens abhaken muss, damit das Blatt als erfüllt gilt. Bei 80 % und 10 Beispielen sind es 8. Die Schüler:innen sehen den Stand oben am Blatt.</Info>
          </label>
          <input
            className="eingabe"
            id="schwelle"
            name="schwelle"
            type="number"
            min={1}
            max={100}
            value={schwelle}
            onChange={(e) => setSchwelle(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
            required
          />
        </div>
      </div>

      <label className="haken">
        <input type="checkbox" name="dateiAbgabe" value="ja" defaultChecked={vorlage?.dateiAbgabe ?? false} />
        <span>
          Schüler können Fotos oder PDFs ihrer Ausarbeitung hochladen <span className="leise klein">(z. B. Hausübung fotografieren)</span>
        </span>
      </label>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {ergebnis.text}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft || anzahl === 0 || zerlegt.unbekannt.length > 0 || Boolean(bonusGeprueft.fehler)}>
          {vorlage ? "Änderungen speichern" : "Blatt anlegen"}
        </button>
        {vorlage && zurueck && (
          <Link href={zurueck} className="knopf geist">
            Zurück
          </Link>
        )}
      </div>
    </form>
  );
}
