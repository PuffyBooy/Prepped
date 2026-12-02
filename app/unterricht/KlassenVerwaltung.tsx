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
  nutzerSuchenAktion,
  schuelerAnlegenAktion,
  schuelerNeuAktion,
  type Ergebnis,
} from "./aktionen";
import NutzerSuche from "@/components/NutzerSuche";
import KopierKnopf from "@/app/admin/einladungen/KopierKnopf";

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
    <section className="sticker gerade code-karte la-code">
      <span className="la-kicker">Klassen-Code</span>
      <b className="mono code-gross la-code-wert" style={{ userSelect: "all" }}>
        {code}
      </b>
      <p className="klein leise">
        Mit diesem Code registrieren sich Schüler selbst oder treten unter „Abgaben“ mit ihrem bestehenden Account bei.
      </p>
      <div className="reihe">
        <KopierKnopf text={code} klein beschriftung="Code kopieren" />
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

/** Schüler dazunehmen: vorhandene suchen und aufnehmen, oder neu anlegen (Vorname, Nachname, E-Mail). */
export function SchuelerAnlegen({ klasseId, ohne }: { klasseId: number; ohne: string[] }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [neu, setNeu] = useState({ vorname: "", nachname: "", email: "" });
  const [viele, setViele] = useState("");
  return (
    <div className="stapel" style={{ gap: 14 }}>
      <div className="feld">
        <label>Schüler aufnehmen</label>
        <NutzerSuche
          suchen={nutzerSuchenAktion}
          art="schueler"
          ohne={ohne}
          knopf="Aufnehmen"
          gesperrt={laeuft}
          platzhalter="Schüler suchen: Name, E-Mail oder #Nummer"
          onWaehle={(t) => ausfuehren(() => schuelerAnlegenAktion(klasseId, t.benutzername))}
        />
      </div>
      <form
        className="stapel"
        style={{ gap: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          ausfuehren(async () => {
            const r = await schuelerNeuAktion(klasseId, neu);
            if (r.ok) setNeu({ vorname: "", nachname: "", email: "" });
            return r;
          });
        }}
      >
        <label className="klein" style={{ fontWeight: 700 }}>
          Noch kein Account? Neu anlegen
        </label>
        <div className="reihe" style={{ gap: 8 }}>
          <input className="eingabe" style={{ maxWidth: 160 }} placeholder="Vorname" aria-label="Vorname" value={neu.vorname} onChange={(e) => setNeu({ ...neu, vorname: e.target.value })} required maxLength={60} />
          <input className="eingabe" style={{ maxWidth: 180 }} placeholder="Nachname" aria-label="Nachname" value={neu.nachname} onChange={(e) => setNeu({ ...neu, nachname: e.target.value })} required maxLength={60} />
          <input className="eingabe" style={{ maxWidth: 240 }} type="email" placeholder="E-Mail" aria-label="E-Mail" value={neu.email} onChange={(e) => setNeu({ ...neu, email: e.target.value })} required maxLength={200} />
          <button className="knopf klein" type="submit" disabled={laeuft}>
            Anlegen
          </button>
        </div>
      </form>
      <details>
        <summary className="klein">Mehrere auf einmal anlegen</summary>
        <form
          className="stapel"
          style={{ gap: 8, marginTop: 8 }}
          onSubmit={(e) => {
            e.preventDefault();
            ausfuehren(async () => {
              const r = await schuelerAnlegenAktion(klasseId, viele);
              if (r.ok) setViele("");
              return r;
            });
          }}
        >
          <textarea
            className="eingabe mono"
            rows={4}
            aria-label="Mehrere Schüler"
            value={viele}
            onChange={(e) => setViele(e.target.value)}
            placeholder={"Anna Huber anna.huber@schule.at\nBen Kurz ben@mail.at"}
          />
          <span className="hilfe">Eine Person pro Zeile: Vorname Nachname E-Mail. Wer schon einen Account hat, wird nur aufgenommen.</span>
          <button className="knopf klein" type="submit" disabled={laeuft || !viele.trim()} style={{ justifySelf: "start" }}>
            Alle anlegen
          </button>
        </form>
      </details>
      <Meldung ergebnis={ergebnis} />
    </div>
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

export function LehrkraftDazu({ klasseId, ohne }: { klasseId: number; ohne: string[] }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <NutzerSuche
        suchen={nutzerSuchenAktion}
        art="lehrkraft"
        ohne={ohne}
        knopf="Dazunehmen"
        gesperrt={laeuft}
        platzhalter="Lehrkraft suchen: Name, E-Mail oder #Nummer"
        onWaehle={(t) => ausfuehren(() => lehrkraftHinzufuegenAktion(klasseId, t.benutzername))}
      />
      <Meldung ergebnis={ergebnis} />
    </div>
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
