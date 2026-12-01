"use client";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import SchulWahl from "@/components/SchulWahl";
import { alsHauptschule, schuleHinzufuegen, schuleVerlassenAktion, schulCodeEinloesen, type SchulErgebnis } from "./schul-aktionen";

export type MeineSchuleZeile = {
  id: number;
  slug: string;
  name: string;
  ort: string;
  rolleText: string;
  bestaetigtDurch: "mail_domain" | "code" | "lehrkraft" | "admin" | null;
  haupt: boolean;
  /** Mail-Domains der Schule (für den Hinweis, wie man bestätigt) */
  mailDomains: string[];
};

const BESTAETIGT: Record<NonNullable<MeineSchuleZeile["bestaetigtDurch"]>, string> = {
  mail_domain: "per Schul-Mail",
  code: "per Code",
  lehrkraft: "durch eine Lehrkraft",
  admin: "durch den Admin",
};

/** „Meine Schule(n)“ im Konto: Schulen ansehen, bestätigen, Hauptschule wählen, verlassen, hinzufügen. */
export default function MeineSchulen({ schulen, nurAnsehen = false }: { schulen: MeineSchuleZeile[]; nurAnsehen?: boolean }) {
  // nach erfolgreichem Hinzufügen die Schulwahl leeren (neuer key)
  const [wahlNr, setWahlNr] = useState(0);
  const [hinzu, hinzuAktion, hinzuLaeuft] = useActionState<SchulErgebnis | null, FormData>(async (vorher, daten) => {
    const r = await schuleHinzufuegen(vorher, daten);
    if (r.ok) setWahlNr((n) => n + 1);
    return r;
  }, null);

  return (
    <section className="panel" id="schulen">
      <h2>Meine Schule{schulen.length === 1 ? "" : "n"}</h2>
      {schulen.length === 0 ? (
        <p className="leise klein">Du bist noch keiner Schule zugeordnet. Such unten deine Schule – oder bleib ohne Schule.</p>
      ) : (
        <ul className="meine-schulen">
          {schulen.map((s) => (
            <SchulZeile key={s.id} s={s} nurAnsehen={nurAnsehen} />
          ))}
        </ul>
      )}
      {!nurAnsehen && (
        <form className="stapel" style={{ gap: 10 }} action={hinzuAktion} aria-labelledby="schule-hinzu-titel">
          <h3 id="schule-hinzu-titel" className="klein-titel">
            Schule hinzufügen
          </h3>
          <div className="feld">
            <label htmlFor="schule-hinzu-suche">Schule</label>
            <SchulWahl key={wahlNr} id="schule-hinzu-suche" name="schuleId" ohne={schulen.map((s) => s.id)} />
          </div>
          <div className="feld">
            <label htmlFor="schule-hinzu-code">Schul-Code (optional)</label>
            <input className="eingabe mono" id="schule-hinzu-code" name="schulCode" autoComplete="off" autoCapitalize="none" maxLength={40} style={{ maxWidth: 260 }} />
            <span className="hilfe">Damit ist die Schule gleich bestätigt. Mit einer Schul-Mail-Adresse geht es auch ohne Code.</span>
          </div>
          <div>
            <button className="knopf" type="submit" disabled={hinzuLaeuft}>
              {hinzuLaeuft ? "Einen Moment …" : "Schule hinzufügen"}
            </button>
          </div>
          {hinzu && (
            <p className={`meldung ${hinzu.ok ? "ok" : "fehler"} klein`} role="status">
              {hinzu.text}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

function SchulZeile({ s, nurAnsehen }: { s: MeineSchuleZeile; nurAnsehen: boolean }) {
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<SchulErgebnis | null>(null);
  const [codeOffen, setCodeOffen] = useState(false);
  const [code, setCode] = useState("");
  const [verlassenFrage, setVerlassenFrage] = useState(false);
  const ausfuehren = (f: () => Promise<SchulErgebnis>) =>
    starten(async () => {
      const r = await f().catch(() => ({ ok: false, text: "Das hat nicht geklappt. Versuch es bitte nochmal." }));
      setMeldung(r);
      if (r.ok) {
        setCodeOffen(false);
        setCode("");
      }
    });
  const codeId = `schul-code-${s.id}`;

  return (
    <li data-schule={s.slug}>
      <div className="reihe">
        <Link href={`/schule/${s.slug}`}>
          <b>{s.name}</b>
        </Link>
        {s.ort && <span className="leise klein">{s.ort}</span>}
      </div>
      <div className="reihe">
        <span className="abzeichen">{s.rolleText}</span>
        {s.haupt && <span className="abzeichen lime">Hauptschule</span>}
        {s.bestaetigtDurch ? (
          <span className="abzeichen gruen">bestätigt ({BESTAETIGT[s.bestaetigtDurch]})</span>
        ) : (
          <span className="abzeichen grau">noch nicht bestätigt</span>
        )}
      </div>
      {!s.bestaetigtDurch && (
        <p className="leise klein">
          Bestätigen kannst du die Schule mit deiner Schul-Mail-Adresse
          {s.mailDomains.length > 0 ? ` (${s.mailDomains.map((d) => "@" + d).join(", ")} – unter „E-Mail-Adresse“ eintragen und die Schule nochmal hinzufügen)` : ""} oder mit dem
          Schul-Code, den du von deiner Schule bekommst.
        </p>
      )}
      {!nurAnsehen && (
        <div className="reihe">
          {!s.bestaetigtDurch && !codeOffen && (
            <button type="button" className="knopf geist klein" onClick={() => setCodeOffen(true)} disabled={laeuft}>
              Code eingeben
            </button>
          )}
          {!s.haupt && (
            <button type="button" className="knopf geist klein" onClick={() => ausfuehren(() => alsHauptschule(s.id))} disabled={laeuft}>
              Als Hauptschule
            </button>
          )}
          {!verlassenFrage && (
            <button type="button" className="knopf warn klein" onClick={() => setVerlassenFrage(true)} disabled={laeuft}>
              Verlassen
            </button>
          )}
        </div>
      )}
      {!nurAnsehen && codeOffen && (
        <form
          className="reihe"
          onSubmit={(e) => {
            e.preventDefault();
            ausfuehren(() => schulCodeEinloesen(s.id, code));
          }}
        >
          <label htmlFor={codeId} className="klein">
            Schul-Code
          </label>
          <input
            id={codeId}
            className="eingabe mono klein-eingabe"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            maxLength={40}
            required
            autoFocus
          />
          <button type="submit" className="knopf klein" disabled={laeuft}>
            Bestätigen
          </button>
          <button type="button" className="knopf geist klein" onClick={() => setCodeOffen(false)}>
            Abbrechen
          </button>
        </form>
      )}
      {!nurAnsehen && verlassenFrage && (
        <div className="hinweis reihe" role="group" aria-label={`${s.name} verlassen?`}>
          <span className="klein">
            <b>{s.name}</b> wirklich verlassen? Eine Bestätigung geht dabei verloren.
          </span>
          <button
            type="button"
            className="knopf warn klein"
            disabled={laeuft}
            onClick={() => {
              setVerlassenFrage(false);
              ausfuehren(() => schuleVerlassenAktion(s.id));
            }}
          >
            Ja, verlassen
          </button>
          <button type="button" className="knopf geist klein" onClick={() => setVerlassenFrage(false)}>
            Abbrechen
          </button>
        </div>
      )}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {meldung.text}
        </p>
      )}
    </li>
  );
}
