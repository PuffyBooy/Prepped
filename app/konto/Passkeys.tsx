"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { PasskeyZeile } from "@/lib/passkeys";
import { passkeyProtokoll } from "./aktionen";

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
function fehlerText(error: { code?: string; message?: string; status?: number }) {
  const code = error.code ?? "";
  const text = error.message ?? "";
  if (code === "ERROR_CEREMONY_ABORTED" || code === "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY" || /cancel/i.test(text))
    return "Abgebrochen. Du kannst es jederzeit nochmal versuchen.";
  if (code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" || /previously registered/i.test(text)) return "Dieses Gerät ist schon als Passkey eingetragen.";
  if (code === "SESSION_NOT_FRESH" || error.status === 403) return "Aus Sicherheitsgründen geht das nur kurz nach dem Anmelden. Bitte melde dich einmal ab und wieder an.";
  if (code.startsWith("ERROR_AUTHENTICATOR") || code === "ERROR_INVALID_DOMAIN" || code === "ERROR_INVALID_RP_ID")
    return "Dieses Gerät kann hier leider keinen Passkey anlegen.";
  return "Das hat nicht geklappt. Bitte nochmal versuchen.";
}

const datum = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-AT", { day: "numeric", month: "long", year: "numeric" }) : "");

/**
 * Passkeys: Anmelden ohne Passwort mit Face ID, Fingerabdruck oder der PIN des Geräts (Windows Hello).
 * Am Server liegt nur der öffentliche Schlüssel – das Geheimnis bleibt auf dem Gerät.
 */
export default function Passkeys({ passkeys }: { passkeys: PasskeyZeile[] }) {
  const router = useRouter();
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
    if (error) return setMeldung({ ok: false, text: fehlerText(error) });
    await passkeyProtokoll("angelegt");
    setMeldung({ ok: true, text: `Passkey „${name}“ angelegt. Ab jetzt kannst du dich beim Login mit „Mit Passkey anmelden“ anmelden.` });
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
    if (error) return setMeldung({ ok: false, text: "Umbenennen hat nicht geklappt. Bitte nochmal." });
    setUmbenennen(null);
    setMeldung({ ok: true, text: "Umbenannt." });
    router.refresh();
  }

  async function entfernenBestaetigt(id: string) {
    setMeldung(null);
    setLaedt(true);
    const { error } = await authClient.passkey.deletePasskey({ id });
    setLaedt(false);
    setEntfernen(null);
    if (error) return setMeldung({ ok: false, text: "Entfernen hat nicht geklappt. Bitte nochmal." });
    await passkeyProtokoll("entfernt");
    setMeldung({ ok: true, text: "Passkey entfernt. Mit diesem Gerät meldest du dich jetzt wieder mit dem Passwort an." });
    router.refresh();
  }

  return (
    <div className="stapel">
      <p className="leise klein">
        Mit einem Passkey meldest du dich ohne Passwort an – mit Face ID, Fingerabdruck oder der PIN deines Geräts. Das Geheimnis bleibt auf deinem Gerät.
      </p>
      {passkeys.length > 0 && (
        <ul className="stapel passkey-liste" style={{ gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
          {passkeys.map((p) => (
            <li key={p.id} className="stapel" data-passkey={p.id} style={{ gap: 6 }}>
              {umbenennen === p.id ? (
                <form onSubmit={(e) => umbenennenSpeichern(e, p.id)} className="reihe" style={{ alignItems: "end", gap: 8 }}>
                  <div className="feld" style={{ margin: 0 }}>
                    <label htmlFor={`pk-name-${p.id}`}>Name</label>
                    <input className="eingabe" id={`pk-name-${p.id}`} name="name" defaultValue={p.name} maxLength={60} required autoFocus />
                  </div>
                  <button className="knopf klein" type="submit" disabled={laedt}>
                    Speichern
                  </button>
                  <button className="knopf geist klein" type="button" onClick={() => setUmbenennen(null)}>
                    Abbrechen
                  </button>
                </form>
              ) : (
                <div className="reihe" style={{ gap: 8, justifyContent: "space-between" }}>
                  <span>
                    🔑 <b className="passkey-name">{p.name}</b>
                    {p.angelegt && <span className="leise klein"> · angelegt am {datum(p.angelegt)}</span>}
                  </span>
                  {entfernen === p.id ? (
                    <span className="reihe" style={{ gap: 6 }}>
                      <span className="klein">Wirklich entfernen?</span>
                      <button className="knopf warn klein" type="button" disabled={laedt} onClick={() => entfernenBestaetigt(p.id)}>
                        Ja, entfernen
                      </button>
                      <button className="knopf geist klein" type="button" onClick={() => setEntfernen(null)}>
                        Abbrechen
                      </button>
                    </span>
                  ) : (
                    <span className="reihe" style={{ gap: 6 }}>
                      <button className="knopf geist klein" type="button" disabled={laedt} onClick={() => (setEntfernen(null), setUmbenennen(p.id))}>
                        Umbenennen
                      </button>
                      <button className="knopf geist klein" type="button" disabled={laedt} onClick={() => (setUmbenennen(null), setEntfernen(p.id))}>
                        Entfernen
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
        <p className="klein">Dein Browser kann leider keine Passkeys. Mit einem aktuellen Browser (Safari, Chrome, Edge, Firefox) geht es.</p>
      ) : (
        <button className="knopf" type="button" id="passkey-hinzufuegen" style={{ justifySelf: "start" }} disabled={laedt || kann === null} onClick={hinzufuegen}>
          Passkey hinzufügen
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
