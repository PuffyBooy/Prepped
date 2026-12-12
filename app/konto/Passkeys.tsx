"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { PasskeyZeile } from "@/lib/passkeys";
import { passkeyProtokoll } from "./aktionen";
import { useSprache } from "@/components/SprachKontext";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import { TEXTE } from "./texte";

/** Vorschlag für den Namen eines neuen Passkeys: aus dem Gerät raten (der Browser verrät es im User-Agent) */
function geraetName() {
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return "iPhone";
  // iPads melden sich oft als Mac – aber mit Touchscreen
  if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "iPad";
  if (/Android/i.test(ua)) return "Android";
  if (/Macintosh|Mac OS X/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows";
  if (/CrOS/i.test(ua)) return "Chromebook";
  if (/Linux/i.test(ua)) return "Linux";
  return "Passkey";
}

/** Fehler von Better Auth / dem Browser in einfache Sätze übersetzen */
function fehlerText(error: { code?: string; message?: string; status?: number }, t: (typeof TEXTE)["de"]["passkey"]) {
  const code = error.code ?? "";
  const text = error.message ?? "";
  if (code === "ERROR_CEREMONY_ABORTED" || code === "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY" || /cancel/i.test(text))
    return t.abgebrochen;
  if (code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" || /previously registered/i.test(text)) return t.schonDa;
  if (code === "SESSION_NOT_FRESH" || error.status === 403) return t.frisch;
  if (code.startsWith("ERROR_AUTHENTICATOR") || code === "ERROR_INVALID_DOMAIN" || code === "ERROR_INVALID_RP_ID")
    return t.kannNicht;
  return t.fehler;
}

const datum = (iso: string | null, sprache: Sprache) => (iso ? new Date(iso).toLocaleDateString(SPRACHEN[sprache].intl, { day: "numeric", month: "long", year: "numeric" }) : "");

/**
 * Passkeys: Anmelden ohne Passwort mit Face ID, Fingerabdruck oder der PIN des Geräts (Windows Hello).
 * Am Server liegt nur der öffentliche Schlüssel – das Geheimnis bleibt auf dem Gerät.
 */
export default function Passkeys({ passkeys }: { passkeys: PasskeyZeile[] }) {
  const router = useRouter();
  const sprache = useSprache();
  const tt = TEXTE[sprache];
  const t = tt.passkey;
  // erst nach dem Laden im Browser wissen wir, ob er Passkeys kann (am Server gibt es kein window)
  const [kann, setKann] = useState<boolean | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [umbenennen, setUmbenennen] = useState<string | null>(null);
  const [entfernen, setEntfernen] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- nur im Browser bekannt
    setKann(typeof window !== "undefined" && typeof window.PublicKeyCredential === "function");
  }, []);

  async function hinzufuegen() {
    setMeldung(null);
    setLaedt(true);
    const name = geraetName();
    const { error } = await authClient.passkey.addPasskey({ name });
    setLaedt(false);
    if (error) return setMeldung({ ok: false, text: fehlerText(error, t) });
    await passkeyProtokoll("angelegt");
    setMeldung({ ok: true, text: t.angelegt(name) });
    router.refresh();
  }

  async function umbenennenSpeichern(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name") ?? "").trim().slice(0, 60);
    if (!name) return;
    setMeldung(null);
    setLaedt(true);
    const { error } = await authClient.passkey.updatePasskey({ id, name });
    setLaedt(false);
    if (error) return setMeldung({ ok: false, text: t.umbenennenFehler });
    setUmbenennen(null);
    setMeldung({ ok: true, text: t.umbenannt });
    router.refresh();
  }

  async function entfernenBestaetigt(id: string) {
    setMeldung(null);
    setLaedt(true);
    const { error } = await authClient.passkey.deletePasskey({ id });
    setLaedt(false);
    setEntfernen(null);
    if (error) return setMeldung({ ok: false, text: t.entfernenFehler });
    await passkeyProtokoll("entfernt");
    setMeldung({ ok: true, text: t.entfernt });
    router.refresh();
  }

  return (
    <div className="stapel">
      <p className="leise klein">{t.text}</p>
      {passkeys.length > 0 && (
        <ul className="stapel passkey-liste" style={{ gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
          {passkeys.map((p) => (
            <li key={p.id} className="stapel" data-passkey={p.id} style={{ gap: 6 }}>
              {umbenennen === p.id ? (
                <form onSubmit={(e) => umbenennenSpeichern(e, p.id)} className="reihe" style={{ alignItems: "end", gap: 8 }}>
                  <div className="feld" style={{ margin: 0 }}>
                    <label htmlFor={`pk-name-${p.id}`}>{t.name}</label>
                    <input className="eingabe" id={`pk-name-${p.id}`} name="name" defaultValue={p.name} maxLength={60} required autoFocus />
                  </div>
                  <button className="knopf klein" type="submit" disabled={laedt}>
                    {tt.speichern}
                  </button>
                  <button className="knopf geist klein" type="button" onClick={() => setUmbenennen(null)}>
                    {tt.abbrechen}
                  </button>
                </form>
              ) : (
                <div className="reihe" style={{ gap: 8, justifyContent: "space-between" }}>
                  <span>
                    🔑 <b className="passkey-name">{p.name}</b>
                    {p.angelegt && <span className="leise klein">{t.angelegtAm(datum(p.angelegt, sprache))}</span>}
                  </span>
                  {entfernen === p.id ? (
                    <span className="reihe" style={{ gap: 6 }}>
                      <span className="klein">{t.wirklich}</span>
                      <button className="knopf warn klein" type="button" disabled={laedt} onClick={() => entfernenBestaetigt(p.id)}>
                        {t.jaEntfernen}
                      </button>
                      <button className="knopf geist klein" type="button" onClick={() => setEntfernen(null)}>
                        {tt.abbrechen}
                      </button>
                    </span>
                  ) : (
                    <span className="reihe" style={{ gap: 6 }}>
                      <button className="knopf geist klein" type="button" disabled={laedt} onClick={() => (setEntfernen(null), setUmbenennen(p.id))}>
                        {t.umbenennen}
                      </button>
                      <button className="knopf geist klein" type="button" disabled={laedt} onClick={() => (setUmbenennen(null), setEntfernen(p.id))}>
                        {t.entfernen}
                      </button>
                    </span>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {kann === false ? (
        <p className="klein">{t.keinBrowser}</p>
      ) : (
        <button className="knopf" type="button" id="passkey-hinzufuegen" style={{ justifySelf: "start" }} disabled={laedt || kann === null} onClick={hinzufuegen}>
          {t.hinzufuegen}
        </button>
      )}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role={meldung.ok ? "status" : "alert"}>
          {meldung.text}
        </p>
      )}
    </div>
  );
}
