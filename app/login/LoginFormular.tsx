"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function LoginFormular() {
  const router = useRouter();
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, setLaedt] = useState(false);

  async function absenden(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const daten = new FormData(e.currentTarget);
    setFehler(null);
    setLaedt(true);
    const { error } = await authClient.signIn.username({
      username: String(daten.get("benutzername") ?? "").trim().toLowerCase(),
      password: String(daten.get("passwort") ?? ""),
    });
    setLaedt(false);
    if (error) {
      if (error.status === 429) setFehler(error.message || "Zu viele Versuche. Bitte warte ein paar Minuten.");
      else if (error.status === 403) setFehler(error.message || "Dein Account ist gesperrt.");
      else setFehler("Benutzername oder Passwort stimmt nicht.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form className="panel" onSubmit={absenden}>
      <h2>Anmelden</h2>
      <div className="feld">
        <label htmlFor="benutzername">Benutzername</label>
        <input className="eingabe" id="benutzername" name="benutzername" autoComplete="username" autoCapitalize="none" required />
      </div>
      <div className="feld">
        <label htmlFor="passwort">Passwort</label>
        <input className="eingabe" id="passwort" name="passwort" type="password" autoComplete="current-password" required />
      </div>
      {fehler && (
        <p className="meldung fehler" role="alert">
          {fehler}
        </p>
      )}
      <button className="knopf" type="submit" disabled={laedt}>
        {laedt ? "Einen Moment …" : "Anmelden"}
      </button>
      <p className="leise klein">
        Noch kein Account? <Link href="/registrieren">Mit Klassen-Code registrieren</Link>
        <br />
        Passwort vergessen? Sag dem Admin Bescheid, der setzt es zurück.
      </p>
    </form>
  );
}
