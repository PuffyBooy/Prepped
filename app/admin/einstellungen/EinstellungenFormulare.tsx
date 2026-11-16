"use client";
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

export default function EinstellungenFormulare({
  code,
  limit,
  standardLimit,
  chatTage,
}: {
  code: string;
  limit: number;
  standardLimit: number;
  chatTage: number;
}) {
  const [codeErgebnis, codeAktion, codeLaeuft] = useActionState(klassenCodeSpeichern, null);
  const [limitErgebnis, limitAktion, limitLaeuft] = useActionState(tageslimitSpeichern, null);
  const [chatErgebnis, chatAktion, chatLaeuft] = useActionState(chatAufbewahrungSpeichern, null);

  return (
    <>
      <form className="panel" action={codeAktion}>
        <h2>Klassen-Code</h2>
        <p className="leise">
          Nur wer diesen Code kennt, kann sich registrieren. Ändere ihn, wenn er die Klasse verlassen hat. Wer schon einen
          Account hat, bleibt davon unberührt.
        </p>
        {!code && <p className="meldung fehler">Noch kein Code festgelegt: Registrieren ist gerade nicht möglich.</p>}
        <div className="feld">
          <label htmlFor="klassenCode">Code</label>
          <input className="eingabe mono" id="klassenCode" name="klassenCode" defaultValue={code} required minLength={4} maxLength={64} autoComplete="off" />
        </div>
        <Meldung e={codeErgebnis} />
        <button className="knopf" type="submit" disabled={codeLaeuft} style={{ justifySelf: "start" }}>
          Code speichern
        </button>
      </form>

      <form className="panel" action={limitAktion}>
        <h2>Tutor-Tageslimit</h2>
        <p className="leise">
          So viele Fragen darf jede Person pro Tag an den KI-Tutor stellen (Standard {standardLimit}). 0 schaltet den Tutor
          für alle ab. Gilt auch für dich.
        </p>
        <div className="feld" style={{ maxWidth: 200 }}>
          <label htmlFor="tageslimit">Fragen pro Tag</label>
          <input className="eingabe mono" id="tageslimit" name="tageslimit" type="number" min={0} max={1000} defaultValue={limit} required />
        </div>
        <Meldung e={limitErgebnis} />
        <button className="knopf" type="submit" disabled={limitLaeuft} style={{ justifySelf: "start" }}>
          Limit speichern
        </button>
      </form>

      <form className="panel" action={chatAktion}>
        <h2>Löschfrist für Tutor-Chats</h2>
        <p className="leise">
          Gespräche mit dem KI-Tutor werden so viele Tage nach der letzten Nachricht automatisch gelöscht. Kürzer ist datensparsamer. Die Zahl
          steht auch in der Datenschutzerklärung und im Tutor-Fenster.
        </p>
        <div className="feld" style={{ maxWidth: 200 }}>
          <label htmlFor="chattage">Tage</label>
          <input className="eingabe mono" id="chattage" name="chattage" type="number" min={1} max={365} defaultValue={chatTage} required />
        </div>
        <Meldung e={chatErgebnis} />
        <button className="knopf" type="submit" disabled={chatLaeuft} style={{ justifySelf: "start" }}>
          Frist speichern
        </button>
      </form>
    </>
  );
}
