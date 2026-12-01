"use client";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import Link from "next/link";
import { useActionState } from "react";
import { chatAufbewahrungSpeichern, klassenCodeSpeichern, tageslimitSpeichern, type Ergebnis } from "../aktionen";

function Meldung({ e }: { e: Ergebnis | null }) {
  if (!e) return null;
  return (
    <p className={`meldung ${e.ok ? "ok" : "fehler"}`} role="status">
      {e.text}
    </p>
  );
}

function useSpeichern(aktion: (v: Ergebnis | null, f: FormData) => Promise<Ergebnis>) {
  return useActionState(aktion, null);
}

/** Allgemeiner Klassen-Code (zusätzlich hat jede Klasse unter „Klassen & Kurse“ ihren eigenen). */
export function KlassenCodeFormular({ code }: { code: string }) {
  const [ergebnis, aktion, laeuft] = useSpeichern(klassenCodeSpeichern);
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>Allgemeiner Klassen-Code</h3>
      <p className="leise klein">
        Wer diesen Code kennt, kann sich registrieren (ohne in eine bestimmte Klasse zu kommen). Leer bzw. ein unbekannter Code:
        Registrieren geht nur noch mit dem Code einer Klasse oder einem Einladungslink. Bestehende Accounts sind davon nicht betroffen.
      </p>
      {!code && <p className="meldung fehler klein">Kein allgemeiner Code festgelegt: Registrieren nur mit Klassen-Code oder Einladung.</p>}
      <div className="reihe">
        <input className="eingabe mono" style={{ maxWidth: 280 }} id="klassenCode" name="klassenCode" aria-label="Allgemeiner Klassen-Code" defaultValue={code} required minLength={4} maxLength={64} autoComplete="off" />
        {laeuft && <span className="leise klein">Speichert …</span>}
      </div>
      <Meldung e={ergebnis} />
    </form>
  );
}

export function TageslimitFormular({ limit, standardLimit }: { limit: number; standardLimit: number }) {
  const [ergebnis, aktion, laeuft] = useSpeichern(tageslimitSpeichern);
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>Fragen pro Person und Tag</h3>
      <p className="leise klein">
        Gilt nicht mehr: Die Tutor-Fragen pro Tag stehen jetzt pro Plan unter <Link href="/admin/plaene">Admin → Pläne</Link>. Bei
        aufgebrauchtem KI-Budget drosselt die Kostenbremse (<Link href="/admin/nutzung">Admin → Nutzung</Link>). Einzelnen Personen gibst du
        weiterhin unter „Nutzer“ mehr. (Alter Wert, Standard {standardLimit}.)
      </p>
      <div className="reihe">
        <input className="eingabe mono" style={{ maxWidth: 120 }} id="tageslimit" name="tageslimit" aria-label="Fragen pro Tag" type="number" min={0} max={1000} defaultValue={limit} required />
        {laeuft && <span className="leise klein">Speichert …</span>}
      </div>
      <Meldung e={ergebnis} />
    </form>
  );
}

export function ChatFristFormular({ chatTage }: { chatTage: number }) {
  const [ergebnis, aktion, laeuft] = useSpeichern(chatAufbewahrungSpeichern);
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>Löschfrist für Tutor-Chats</h3>
      <p className="leise klein">
        Gespräche werden so viele Tage nach der letzten Nachricht gelöscht. Kürzer ist datensparsamer. Die Zahl steht auch in der
        Datenschutzerklärung und im Tutor-Fenster.
      </p>
      <div className="reihe">
        <input className="eingabe mono" style={{ maxWidth: 120 }} id="chattage" name="chattage" aria-label="Tage" type="number" min={1} max={365} defaultValue={chatTage} required />
        <span className="leise">Tage</span>
        {laeuft && <span className="leise klein">Speichert …</span>}
      </div>
      <Meldung e={ergebnis} />
    </form>
  );
}
