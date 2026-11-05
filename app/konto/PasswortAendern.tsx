"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function PasswortAendern() {
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laedt, setLaedt] = useState(false);

  async function absenden(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formular = e.currentTarget;
    const d = new FormData(formular);
    const neu = String(d.get("neu") ?? "");
    if (neu !== String(d.get("neu2") ?? "")) {
      setMeldung({ ok: false, text: "Die beiden neuen Passwörter sind nicht gleich." });
      return;
    }
    if (neu.length < 8) {
      setMeldung({ ok: false, text: "Das neue Passwort braucht mindestens 8 Zeichen." });
      return;
    }
    setLaedt(true);
    const { error } = await authClient.changePassword({
      currentPassword: String(d.get("alt") ?? ""),
      newPassword: neu,
      revokeOtherSessions: true, // auf anderen Geräten abmelden
    });
    setLaedt(false);
    if (error) {
      setMeldung({
        ok: false,
        text: error.status === 429 ? "Zu viele Versuche, bitte kurz warten." : "Das aktuelle Passwort stimmt nicht.",
      });
      return;
    }
    formular.reset();
    setMeldung({ ok: true, text: "Passwort geändert. Auf anderen Geräten wurdest du abgemeldet." });
  }

  return (
    <form className="panel" onSubmit={absenden}>
      <h2>Passwort ändern</h2>
      <div className="feld">
        <label htmlFor="alt">Aktuelles Passwort</label>
        <input className="eingabe" id="alt" name="alt" type="password" autoComplete="current-password" required />
      </div>
      <div className="feld">
        <label htmlFor="neu">Neues Passwort</label>
        <input className="eingabe" id="neu" name="neu" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      <div className="feld">
        <label htmlFor="neu2">Neues Passwort wiederholen</label>
        <input className="eingabe" id="neu2" name="neu2" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"}`} role="status">
          {meldung.text}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laedt} style={{ justifySelf: "start" }}>
        {laedt ? "Einen Moment …" : "Passwort ändern"}
      </button>
    </form>
  );
}
