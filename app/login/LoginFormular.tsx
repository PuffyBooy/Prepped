"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useBotSchutz } from "@/lib/browser/botschutz";
import { sichererPfad } from "@/lib/weiter";

export default function LoginFormular({ meldung, weiter }: { meldung?: string; weiter?: string | null }) {
  const router = useRouter();
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, setLaedt] = useState(false);
  const botLoesung = useBotSchutz();

  async function absenden(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const daten = new FormData(e.currentTarget);
    setFehler(null);
    setLaedt(true);
    const wer = String(daten.get("benutzername") ?? "").trim().toLowerCase();
    const password = String(daten.get("passwort") ?? "");
    // Bot-Schutz: gelöste Aufgabe mitschicken – Better Auth prüft sie am Server, bevor das Passwort geprüft wird (lib/auth.ts)
    const b = await botLoesung().catch(() => null);
    const fetchOptions = { headers: { "x-bot-aufgabe": b?.aufgabe ?? "", "x-bot-loesung": b?.loesung ?? "" } };
    // mit @ = E-Mail-Adresse, sonst Benutzername
    const { error } = wer.includes("@")
      ? await authClient.signIn.email({ email: wer, password, fetchOptions })
      : await authClient.signIn.username({ username: wer, password, fetchOptions });
    setLaedt(false);
    if (error) {
      if (error.code === "BOT_SCHUTZ") setFehler(error.message ?? "Die Sicherheitsprüfung hat nicht geklappt. Bitte nochmal.");
      else if (error.status === 429) setFehler(error.message || "Zu viele Versuche. Bitte warte ein paar Minuten.");
      else if (error.status === 403) setFehler(error.message || "Dein Account ist gesperrt.");
      else setFehler("Benutzername/E-Mail oder Passwort stimmt nicht.");
      return;
    }
    // zurück zur Seite, von der man kam (nochmal geprüft: nur eigene Seiten)
    router.push(sichererPfad(weiter) ?? "/");
    router.refresh();
  }

  return (
    <form className="panel" onSubmit={absenden}>
      {meldung && <p className="meldung ok">{meldung}</p>}
      <div className="feld">
        <label htmlFor="benutzername">Benutzername oder E-Mail</label>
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
        Noch kein Account? <Link href="/registrieren">Mit Code registrieren</Link>
        <br />
        <Link href="/passwort-vergessen">Passwort vergessen?</Link>
      </p>
    </form>
  );
}
