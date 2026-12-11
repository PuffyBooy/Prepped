"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Schritt = { art: "aus" } | { art: "einrichten"; uri: string; qr: string; geheimnis: string; codes: string[] } | { art: "codes"; codes: string[] };

/**
 * Zwei-Faktor-Anmeldung (freiwillig): nach dem Passwort zusätzlich ein Code aus einer Authenticator-App
 * (z. B. Google Authenticator, Microsoft Authenticator, Aegis). Dazu 10 Ersatzcodes für den Notfall.
 */
export default function ZweiFaktor({ aktiv }: { aktiv: boolean }) {
  const router = useRouter();
  const t = TEXTE[useSprache()].zweiFaktor;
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
    if (error || !data || !("totpURI" in data)) return setFehler(error?.status === 400 || error?.status === 401 ? t.passwortFalsch : t.fehler);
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
    if (error) return setFehler(t.codeFalsch);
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
    if (error) return setFehler(t.passwortFalsch);
    router.refresh();
  }

  async function neueCodes(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("passwort") ?? "");
    setFehler(null);
    setLaedt(true);
    const { data, error } = await authClient.twoFactor.generateBackupCodes({ password });
    setLaedt(false);
    if (error || !data) return setFehler(t.passwortFalsch);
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
        <b>{t.ersatzcodes}</b>
        {t.ersatzText}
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
          <li>{t.schritt1}</li>
          <li>{t.schritt2}</li>
          <li>{t.schritt3}</li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={schritt.qr} alt={t.qrAlt} width={200} height={200} style={{ background: "#fff", borderRadius: 8 }} />
        <p className="klein">
          {t.schluessel}
          <span className="mono" id="totp-geheimnis">{schritt.geheimnis}</span>
        </p>
        {codeListe(schritt.codes)}
        <form onSubmit={bestaetigen} className="reihe" style={{ alignItems: "end" }}>
          <div className="feld" style={{ margin: 0 }}>
            <label htmlFor="zf-code">{t.codeAusApp}</label>
            <input className="eingabe" id="zf-code" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={8} style={{ width: 140 }} />
          </div>
          <button className="knopf" type="submit" disabled={laedt}>
            {t.einschalten}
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
            <b>{t.eingeschaltet}</b>
            {t.anText}
          </>
        ) : (
          <>
            {t.ausText}
          </>
        )}
      </p>
      {schritt.art === "codes" && codeListe(schritt.codes)}
      {!aktiv ? (
        <form onSubmit={einschalten} className="reihe" style={{ alignItems: "end" }}>
          <div className="feld" style={{ margin: 0 }}>
            <label htmlFor="zf-passwort">{t.deinPasswort}</label>
            <input className="eingabe" id="zf-passwort" name="passwort" type="password" autoComplete="current-password" required />
          </div>
          <button className="knopf" type="submit" disabled={laedt}>
            {t.einrichten}
          </button>
        </form>
      ) : (
        <div className="stapel">
          <form onSubmit={neueCodes} className="reihe" style={{ alignItems: "end" }}>
            <div className="feld" style={{ margin: 0 }}>
              <label htmlFor="zf-passwort-codes">{t.passwort}</label>
              <input className="eingabe" id="zf-passwort-codes" name="passwort" type="password" autoComplete="current-password" required />
            </div>
            <button className="knopf geist" type="submit" disabled={laedt}>
              {t.neueCodes}
            </button>
          </form>
          <form onSubmit={ausschalten} className="reihe" style={{ alignItems: "end" }}>
            <div className="feld" style={{ margin: 0 }}>
              <label htmlFor="zf-passwort-aus">{t.passwort}</label>
              <input className="eingabe" id="zf-passwort-aus" name="passwort" type="password" autoComplete="current-password" required />
            </div>
            <button className="knopf geist" type="submit" disabled={laedt}>
              {t.ausschalten}
            </button>
          </form>
        </div>
      )}
      {meldung}
    </div>
  );
}
