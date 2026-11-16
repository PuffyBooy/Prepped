"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  codeErneuernAktion,
  klasseAendernAktion,
  klasseLoeschenAktion,
  lehrkraftHinzufuegenAktion,
  mitgliedEntfernenAktion,
  passwortNeuAktion,
  schuelerAnlegenAktion,
  type Ergebnis,
} from "./aktionen";

/** Kleiner Helfer: Server-Funktion ausführen, Ergebnis merken, Seite neu laden. */
function useAktion() {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  function ausfuehren(aktion: () => Promise<Ergebnis>, frage?: string) {
    if (frage && !window.confirm(frage)) return;
    starten(async () => {
      const e = await aktion();
      setErgebnis(e);
      router.refresh();
    });
  }
  return { laeuft, ergebnis, setErgebnis, ausfuehren };
}

export function Meldung({ ergebnis }: { ergebnis: Ergebnis | null }) {
  if (!ergebnis) return null;
  return (
    <div className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status" style={{ whiteSpace: "pre-line" }}>
      {ergebnis.text}
      {ergebnis.passwoerter && ergebnis.passwoerter.length > 0 && (
        <table className="passwort-liste">
          <tbody>
            {ergebnis.passwoerter.map((p) => (
              <tr key={p.name + p.passwort}>
                {p.name && <td className="mono">{p.name}</td>}
                <td>
                  <b className="mono" style={{ userSelect: "all" }}>
                    {p.passwort}
                  </b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Klassen-Code groß zum Abschreiben, mit „Neuer Code“. */
export function CodeKarte({ klasseId, code }: { klasseId: number; code: string }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  return (
    <section className="panel code-karte">
      <span className="leise klein">Klassen-Code</span>
      <b className="mono code-gross" style={{ userSelect: "all" }}>
        {code}
      </b>
      <p className="klein leise">
        Mit diesem Code registrieren sich Schüler selbst oder treten unter „Abgaben“ mit ihrem bestehenden Account bei.
      </p>
      <div className="reihe">
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft}
          onClick={() => ausfuehren(() => codeErneuernAktion(klasseId), "Neuen Code erzeugen? Der alte gilt dann nicht mehr (wer schon drin ist, bleibt drin).")}
        >
          Neuer Code
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </section>
  );
}

/** Mehrere Schüler-Accounts auf einmal anlegen. */
export function SchuelerAnlegen({ klasseId }: { klasseId: number }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [namen, setNamen] = useState("");
  return (
    <form
      className="stapel"
      style={{ gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        ausfuehren(async () => {
          const r = await schuelerAnlegenAktion(klasseId, namen);
          if (r.passwoerter?.length) setNamen("");
          return r;
        });
      }}
    >
      <div className="feld">
        <label htmlFor="neue-schueler">Schüler aufnehmen oder neu anlegen</label>
        <textarea
          className="eingabe mono"
          id="neue-schueler"
          rows={3}
          value={namen}
          onChange={(e) => setNamen(e.target.value)}
          placeholder={"anna.huber@schule.at\nben.k ben@mail.at\nlena.m"}
        />
        <span className="hilfe">
          Eine Person pro Zeile: E-Mail-Adresse (optional davor ein Benutzername) oder nur der Benutzername. Wer schon einen Account hat (z. B.
          aus dem Vorjahr oder einer anderen Klasse), wird einfach aufgenommen und bekommt eine kurze Mail. Neue Personen bekommen einen
          Account und einen Link zum Passwort-Festlegen (ohne eingerichtete E-Mail siehst du stattdessen Startpasswörter).
        </span>
      </div>
      <div className="reihe">
        <button className="knopf klein" type="submit" disabled={laeuft || !namen.trim()}>
          Aufnehmen / anlegen
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </form>
  );
}

/** Knöpfe in der Schülerliste */
export function MitgliedAktionen({ klasseId, userId, name, passwortErlaubt }: { klasseId: number; userId: string; name: string; passwortErlaubt: boolean }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <div className="reihe" style={{ gap: 6 }}>
        {passwortErlaubt && (
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            onClick={() => ausfuehren(() => passwortNeuAktion(klasseId, userId), `Neues Passwort für ${name}? Das alte gilt dann nicht mehr.`)}
          >
            Neues Passwort
          </button>
        )}
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          onClick={() =>
            ausfuehren(
              () => mitgliedEntfernenAktion(klasseId, userId),
              `${name} aus der Klasse nehmen? Die Häkchen bei den Blättern dieser Klasse werden gelöscht, der Account bleibt.`,
            )
          }
        >
          Entfernen
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </div>
  );
}

export function LehrkraftDazu({ klasseId }: { klasseId: number }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [name, setName] = useState("");
  return (
    <form
      className="reihe"
      onSubmit={(e) => {
        e.preventDefault();
        ausfuehren(() => lehrkraftHinzufuegenAktion(klasseId, name));
      }}
    >
      <input className="eingabe" style={{ maxWidth: 240 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Benutzername" aria-label="Benutzername der Lehrkraft" />
      <button className="knopf geist klein" type="submit" disabled={laeuft || !name.trim()}>
        Lehrkraft dazunehmen
      </button>
      <Meldung ergebnis={ergebnis} />
    </form>
  );
}

/** Name ändern und Klasse löschen */
export function KlassenEinstellungen({ klasseId, name, schuljahr }: { klasseId: number; name: string; schuljahr: string }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [n, setN] = useState(name);
  const [s, setS] = useState(schuljahr);
  return (
    <form
      className="stapel"
      onSubmit={(e) => {
        e.preventDefault();
        ausfuehren(() => klasseAendernAktion(klasseId, n, s));
      }}
    >
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="k-name">Name</label>
          <input className="eingabe" id="k-name" value={n} onChange={(e) => setN(e.target.value)} maxLength={40} required />
        </div>
        <div className="feld">
          <label htmlFor="k-jahr">Schuljahr</label>
          <input className="eingabe" id="k-jahr" value={s} onChange={(e) => setS(e.target.value)} maxLength={20} />
        </div>
      </div>
      <div className="reihe">
        <button className="knopf klein" type="submit" disabled={laeuft}>
          Speichern
        </button>
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          onClick={() =>
            ausfuehren(
              () => klasseLoeschenAktion(klasseId),
              `Klasse „${name}“ wirklich LÖSCHEN? Alle Aufgabenblätter und Häkchen dieser Klasse sind dann weg. Die Accounts der Schüler bleiben.`,
            )
          }
        >
          Klasse löschen
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </form>
  );
}
