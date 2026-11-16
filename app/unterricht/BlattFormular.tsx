"use client";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { aufgabenZerlegen, beispielText, noetigeAnzahl } from "@/lib/aufgaben-parser";
import { blattSpeichernAktion, type Ergebnis } from "./aktionen";

type Vorlage = { id: number; titel: string; eingabe: string; frist: string; nachFrist: string; schwelle: number };

/** Aufgabenblatt anlegen oder bearbeiten. Unter der Eingabe sieht man gleich, welche Beispiele erkannt wurden. */
export default function BlattFormular({ klasseId, vorlage }: { klasseId: number; vorlage?: Vorlage }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(blattSpeichernAktion, null);
  const [eingabe, setEingabe] = useState(vorlage?.eingabe ?? "");
  const [schwelle, setSchwelle] = useState(vorlage?.schwelle ?? 80);
  const zerlegt = useMemo(() => aufgabenZerlegen(eingabe), [eingabe]);
  const anzahl = zerlegt.beispiele.length;

  return (
    <form className="panel" action={aktion}>
      <h2>{vorlage ? "Blatt bearbeiten" : "Neues Aufgabenblatt"}</h2>
      <input type="hidden" name="klasseId" value={klasseId} />
      {vorlage && <input type="hidden" name="blattId" value={vorlage.id} />}

      <div className="feld">
        <label htmlFor="titel">Titel</label>
        <input className="eingabe" id="titel" name="titel" defaultValue={vorlage?.titel ?? ""} placeholder="z. B. Hausübung Integrale" maxLength={100} required />
      </div>

      <div className="feld">
        <label htmlFor="eingabe">Beispiele</label>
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

      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="frist">Frist (optional)</label>
          <input className="eingabe" id="frist" name="frist" type="datetime-local" defaultValue={vorlage?.frist ?? ""} />
        </div>
        <div className="feld">
          <label htmlFor="nachFrist">Nach der Frist</label>
          <select className="eingabe" id="nachFrist" name="nachFrist" defaultValue={vorlage?.nachFrist ?? "verspaetet"}>
            <option value="verspaetet">weiter abhaken, als „verspätet“ markiert</option>
            <option value="sperren">gesperrt, nichts mehr ändern</option>
          </select>
        </div>
        <div className="feld">
          <label htmlFor="schwelle">Nötig in %</label>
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

      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`} role="status">
          {ergebnis.text}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft || anzahl === 0 || zerlegt.unbekannt.length > 0}>
          {vorlage ? "Änderungen speichern" : "Blatt anlegen"}
        </button>
        {vorlage && (
          <Link href={`/unterricht/${klasseId}`} className="knopf geist">
            Zur Klasse
          </Link>
        )}
      </div>
    </form>
  );
}
