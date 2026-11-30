"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useBotSchutz } from "@/lib/browser/botschutz";
import { sichererPfad } from "@/lib/weiter";

/**
 * `sacreCoeur`: Login-Seite von Sacré Coeur (lib/sacre-coeur.ts), nur wenn SC_DOMAIN gesetzt ist. Gibt es den Namen
 * nur dort, antwortet der Server mit SACRE_COEUR (lib/auth.ts) – dann geht es dorthin, mit vorausgefülltem Namen.
 */
export default function LoginFormular({ meldung, weiter, sacreCoeur }: { meldung?: string; weiter?: string | null; sacreCoeur?: string | null }) {
  const router = useRouter();
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, setLaedt] = useState(false);
  // Zwei-Faktor-Anmeldung: nach dem Passwort noch der Code aus der App (oder ein Ersatzcode)
  const [codeSchritt, setCodeSchritt] = useState(false);
  const botLoesung = useBotSchutz();

  function weiterleiten() {
    // zurück zur Seite, von der man kam (nochmal geprüft: nur eigene Seiten)
    router.push(sichererPfad(weiter) ?? "/");
    router.refresh();
  }

  async function codePruefen(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const daten = new FormData(e.currentTarget);
    const code = String(daten.get("code") ?? "").replace(/\s+/g, "");
    const merken = daten.get("geraet") === "ja";
    setFehler(null);
    setLaedt(true);
    // 6 Ziffern = Code aus der App, sonst ein Ersatzcode
    const { error } = /^\d{6}$/.test(code)
      ? await authClient.twoFactor.verifyTotp({ code, trustDevice: merken })
      : await authClient.twoFactor.verifyBackupCode({ code, trustDevice: merken });
    setLaedt(false);
    if (error) {
      if (error.status === 429 || /lock|gesperrt/i.test(error.message ?? "")) setFehler("Zu viele falsche Codes. Bitte warte 15 Minuten.");
      else setFehler("Der Code stimmt nicht (oder ist abgelaufen). Bitte den aktuellen Code aus der App eingeben.");
      return;
    }
    weiterleiten();
  }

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
    const { data, error } = wer.includes("@")
      ? await authClient.signIn.email({ email: wer, password, fetchOptions })
      : await authClient.signIn.username({ username: wer, password, fetchOptions });
    setLaedt(false);
    if (error) {
      if (error.code === "SACRE_COEUR" && sacreCoeur) {
        // nur der Name (und wohin es danach gehen soll) – das Passwort bleibt hier und wird verworfen
        const ziel = new URL(sacreCoeur);
        ziel.searchParams.set("name", wer);
        const danach = sichererPfad(weiter);
        if (danach) ziel.searchParams.set("weiter", danach);
        setLaedt(true);
        setFehler(null);
        window.location.assign(ziel.toString());
        return;
      }
      if (error.code === "BOT_SCHUTZ") setFehler(error.message ?? "Die Sicherheitsprüfung hat nicht geklappt. Bitte nochmal.");
      else if (error.status === 429) setFehler(error.message || "Zu viele Versuche. Bitte warte ein paar Minuten.");
      else if (error.status === 403) setFehler(error.message || "Dein Account ist gesperrt.");
      else setFehler("Benutzername/E-Mail oder Passwort stimmt nicht.");
      return;
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      setCodeSchritt(true);
      return;
    }
    weiterleiten();
  }

  if (codeSchritt) {
    return (
      <form className="panel" onSubmit={codePruefen}>
        <p className="klein">
          Dein Account ist mit <b>Zwei-Faktor-Anmeldung</b> geschützt. Gib den 6-stelligen Code aus deiner Authenticator-App ein – oder einen deiner
          Ersatzcodes.
        </p>
        <div className="feld">
          <label htmlFor="code">Code</label>
          <input className="eingabe" id="code" name="code" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={20} />
        </div>
        <label className="haken">
          <input type="checkbox" name="geraet" value="ja" />
          <span>Diesem Gerät 30 Tage vertrauen</span>
        </label>
        {fehler && (
          <p className="meldung fehler" role="alert">
            {fehler}
          </p>
        )}
        <button className="knopf" type="submit" disabled={laedt}>
          {laedt ? "Einen Moment …" : "Bestätigen"}
        </button>
        <p className="leise klein">Handy verloren und keine Ersatzcodes? Der Admin kann die Zwei-Faktor-Anmeldung für dich zurücksetzen.</p>
      </form>
    );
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
        {sacreCoeur && (
          <>
            <br />
            Sacré Coeur? <a href={sacreCoeur}>Hier anmelden</a>
          </>
        )}
      </p>
    </form>
  );
}
