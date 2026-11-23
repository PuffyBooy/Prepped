"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type Schritt = { art: "aus" } | { art: "einrichten"; uri: string; qr: string; geheimnis: string; codes: string[] } | { art: "codes"; codes: string[] };

/**
 * Zwei-Faktor-Anmeldung (freiwillig): nach dem Passwort zusätzlich ein Code aus einer Authenticator-App
 * (z. B. Google Authenticator, Microsoft Authenticator, Aegis). Dazu 10 Ersatzcodes für den Notfall.
 */
export default function ZweiFaktor({ aktiv }: { aktiv: boolean }) {
  const router = useRouter();
  const [schritt, setSchritt] = useState<Schritt>({ art: "aus" });
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, setLaedt] = useState(false);

  async function einschalten(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("passwort") ?? "");
    setFehler(null);
    setLaedt(true);
    const { data, error } = await authClient.twoFactor.enable({ password });
    setLaedt(false);
    if (error || !data || !("totpURI" in data)) return setFehler(error?.status === 400 || error?.status === 401 ? "Das Passwort stimmt nicht." : "Das hat nicht geklappt. Bitte nochmal.");
    const QR = (await import("qrcode")).default;
    const qr = await QR.toDataURL(data.totpURI, { margin: 1, width: 200 });
    const geheimnis = new URL(data.totpURI).searchParams.get("secret") ?? "";
    setSchritt({ art: "einrichten", uri: data.totpURI, qr, geheimnis, codes: data.backupCodes });
  }

  async function bestaetigen(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s+/g, "");
    setFehler(null);
    setLaedt(true);
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    setLaedt(false);
    if (error) return setFehler("Der Code stimmt nicht. Bitte den aktuellen Code aus der App eingeben (er wechselt alle 30 Sekunden).");
    setSchritt({ art: "aus" });
    router.refresh();
  }

  async function ausschalten(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("passwort") ?? "");
    setFehler(null);
    setLaedt(true);
    const { error } = await authClient.twoFactor.disable({ password });
    setLaedt(false);
    if (error) return setFehler("Das Passwort stimmt nicht.");
    router.refresh();
  }

  async function neueCodes(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("passwort") ?? "");
    setFehler(null);
    setLaedt(true);
    const { data, error } = await authClient.twoFactor.generateBackupCodes({ password });
    setLaedt(false);
    if (error || !data) return setFehler("Das Passwort stimmt nicht.");
    setSchritt({ art: "codes", codes: data.backupCodes });
  }

  const meldung = fehler && (
    <p className="meldung fehler klein" role="alert">
      {fehler}
    </p>
  );
  const codeListe = (codes: string[]) => (
    <div className="stapel" style={{ gap: 6 }}>
      <p className="klein">
        <b>Ersatzcodes</b> – für den Notfall (Handy weg). Jeder funktioniert einmal. Ausdrucken oder im Passwort-Manager speichern:
      </p>
      <pre className="mono klein" id="ersatzcodes" style={{ columns: 2, margin: 0 }}>
        {codes.join("\n")}
      </pre>
    </div>
  );

  if (schritt.art === "einrichten") {
    return (
      <div className="stapel">
        <ol className="klein stapel" style={{ gap: 6, paddingLeft: 18, margin: 0 }}>
          <li>Authenticator-App am Handy öffnen (z. B. Google Authenticator, Microsoft Authenticator, Aegis) und „Konto hinzufügen“ wählen.</li>
          <li>Diesen Code scannen – oder den Schlüssel von Hand eintippen.</li>
          <li>Den 6-stelligen Code aus der App unten eingeben.</li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={schritt.qr} alt="QR-Code für die Authenticator-App" width={200} height={200} style={{ background: "#fff", borderRadius: 8 }} />
        <p className="klein">
          Schlüssel: <span className="mono" id="totp-geheimnis">{schritt.geheimnis}</span>
        </p>
        {codeListe(schritt.codes)}
        <form onSubmit={bestaetigen} className="reihe" style={{ alignItems: "end" }}>
          <div className="feld" style={{ margin: 0 }}>
            <label htmlFor="zf-code">Code aus der App</label>
            <input className="eingabe" id="zf-code" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={8} style={{ width: 140 }} />
          </div>
          <button className="knopf" type="submit" disabled={laedt}>
            Einschalten
          </button>
        </form>
        {meldung}
      </div>
    );
  }

  return (
    <div className="stapel">
      <p className="klein">
        {aktiv ? (
          <>
            <b>Eingeschaltet.</b> Beim Anmelden fragt Prepped nach dem Passwort zusätzlich nach dem Code aus deiner Authenticator-App.
          </>
        ) : (
          <>
            Freiwillig: Beim Anmelden zusätzlich ein Code aus einer Authenticator-App am Handy. Dann kommt niemand in deinen Account, auch wenn er dein
            Passwort kennt. Empfohlen für Admin und Lehrkräfte.
          </>
        )}
      </p>
      {schritt.art === "codes" && codeListe(schritt.codes)}
      {!aktiv ? (
        <form onSubmit={einschalten} className="reihe" style={{ alignItems: "end" }}>
          <div className="feld" style={{ margin: 0 }}>
            <label htmlFor="zf-passwort">Dein Passwort</label>
            <input className="eingabe" id="zf-passwort" name="passwort" type="password" autoComplete="current-password" required />
          </div>
          <button className="knopf" type="submit" disabled={laedt}>
            Zwei-Faktor-Anmeldung einrichten
          </button>
        </form>
      ) : (
        <div className="stapel">
          <form onSubmit={neueCodes} className="reihe" style={{ alignItems: "end" }}>
            <div className="feld" style={{ margin: 0 }}>
              <label htmlFor="zf-passwort-codes">Passwort</label>
              <input className="eingabe" id="zf-passwort-codes" name="passwort" type="password" autoComplete="current-password" required />
            </div>
            <button className="knopf geist" type="submit" disabled={laedt}>
              Neue Ersatzcodes
            </button>
          </form>
          <form onSubmit={ausschalten} className="reihe" style={{ alignItems: "end" }}>
            <div className="feld" style={{ margin: 0 }}>
              <label htmlFor="zf-passwort-aus">Passwort</label>
              <input className="eingabe" id="zf-passwort-aus" name="passwort" type="password" autoComplete="current-password" required />
            </div>
            <button className="knopf geist" type="submit" disabled={laedt}>
              Ausschalten
            </button>
          </form>
        </div>
      )}
      {meldung}
    </div>
  );
}
