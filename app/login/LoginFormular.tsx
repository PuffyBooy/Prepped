"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import CodeEingabe from "@/components/CodeEingabe";
import type { PersonBild } from "@/lib/avatar";
import { authClient } from "@/lib/auth-client";
import { useBotSchutz } from "@/lib/browser/botschutz";
import { sichererPfad } from "@/lib/weiter";
import { codeAnmelden, codeSchicken } from "./aktionen";
import { geraetMerkenAktion, geraetVergessenAktion } from "./geraet-aktionen";

type Schritt = "start" | "passwort" | "code" | "zweiFaktor";

const BRIEF = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M4 7l8 6 8-6" />
  </svg>
);
const SCHLOSS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </svg>
);
const FINGER = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
    <path d="M12 11v3.5M8.5 8.3A5 5 0 0 1 17 12v1.5M7 12c0 3 .6 5.2 1.6 7M12 18.5c-.5 1-1 1.7-1.6 2.3M17 16.5c-.2 1.3-.5 2.4-.9 3.4M5 9.5a8 8 0 0 1 14.6-2.6M3.8 14.5c-.3-1-.3-2-.2-3" />
  </svg>
);

/** Titel des Schritts (h1) mit Unterzeile – wie AuthRahmen, aber je Schritt anders */
function Kopf({ titel, children }: { titel: string; children?: React.ReactNode }) {
  return (
    <div className="auth-kopf">
      <h1>{titel}</h1>
      {children && <p className="leise">{children}</p>}
    </div>
  );
}

/**
 * Anmelden in Schritten (Design „Login neu“, Dezember 2026):
 *   start      Benutzername oder E-Mail, dann „Code per Mail schicken“ (Hauptweg) oder „Mit Passwort anmelden“;
 *              darunter „Mit Passkey anmelden“ (ohne Tippen)
 *   passwort   Passwort (wie bisher, mit Login-Sperre und Bot-Schutz)
 *   code       6-stelliger Code aus der Mail (app/login/aktionen.ts)
 *   zweiFaktor wer Zwei-Faktor an hat: danach noch der Code aus der App (oder ein Ersatzcode)
 *
 * `sacreCoeur`: Login-Seite von Sacré Coeur (lib/sacre-coeur.ts), nur wenn SC_DOMAIN gesetzt ist. Gibt es den Namen
 * nur dort, geht es dorthin, mit vorausgefülltem Namen (Passwort bzw. Code werden hier verworfen).
 * `microsoft`: vorbereiteter Platz für „Mit Microsoft anmelden“ (noch nicht gebaut; ohne Angabe nicht sichtbar).
 * `schule`: Name der Schule, wenn man über deren Seite kommt (nur für Texte).
 * `gemerkt` (Etappe 8, lib/geraet-merken.ts): dieses Gerät kennt die Person vom letzten Anmelden – „Willkommen zurück“
 * mit Avatar, Name vorausgefüllt, „Nicht du?“ vergisst es. Gemerkt wird nur mit dem Häkchen „Auf diesem Gerät merken“
 * (Vorgabe aus; schon angehakt nur, wenn das Gerät die Person bereits kennt). Ohne Häkchen wird nichts gespeichert.
 * Der Avatar kommt NUR aus diesem Cookie, nie vom Server zu einem eingetippten Namen.
 * `name` (/login?name=…, z. B. von prepped.at für ein Konto, das es nur in dieser Schul-Installation gibt): Name
 * vorausgefüllt, es geht gleich mit dem Passwort weiter („ändern“ führt zurück zum ersten Schritt).
 * `andereAnmeldung`: Link „Nicht an dieser Schule?“ (Vorgabe /login; null = ohne Link, z. B. in einer Schul-Installation ohne Basis-Domain).
 */
export default function LoginFormular({
  meldung,
  weiter,
  sacreCoeur,
  microsoft,
  schule,
  gemerkt: gemerktStart = null,
  oben,
  name: vorName = "",
  andereAnmeldung = "/login",
}: {
  meldung?: string;
  weiter?: string | null;
  sacreCoeur?: string | null;
  microsoft?: { href: string; text: string } | null;
  schule?: { name: string; slug: string } | null;
  gemerkt?: { benutzername: string; vorname: string; bild: PersonBild } | null;
  /** Etappe 9: „Mit Google/Apple weiter“ (components/SozialKnoepfe.tsx) und deren Fehler – oben im ersten Schritt */
  oben?: React.ReactNode;
  name?: string;
  andereAnmeldung?: string | null;
}) {
  const router = useRouter();
  const [schritt, setSchritt] = useState<Schritt>(vorName ? "passwort" : "start");
  const [gemerkt, setGemerkt] = useState(gemerktStart);
  const [name, setName] = useState(vorName || (gemerktStart?.benutzername ?? ""));
  const [fehler, setFehler] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(meldung ?? null);
  const [codeFalsch, setCodeFalsch] = useState(false);
  const [laedt, setLaedt] = useState(false);
  const [warten, setWarten] = useState(0);
  const [passkeyGeht, setPasskeyGeht] = useState(false);
  const [zeigen, setZeigen] = useState(false);
  // Opt-in „Auf diesem Gerät merken“: aus, außer das Gerät kennt die Person schon (dann wird es nur aufgefrischt)
  const [merken, setMerken] = useState(Boolean(gemerktStart));
  const botLoesung = useBotSchutz();

  // Passkey-Knopf nur, wenn der Browser Passkeys kann
  useEffect(() => {
    const t = setTimeout(() => setPasskeyGeht(typeof window !== "undefined" && "PublicKeyCredential" in window), 0);
    return () => clearTimeout(t);
  }, []);

  // „Neu senden in 0:42“
  useEffect(() => {
    if (warten <= 0) return;
    const t = setTimeout(() => setWarten((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [warten]);

  async function weiterleiten() {
    // nur mit Häkchen merkt sich dieses Gerät die Person für „Willkommen zurück“ (darf nie das Anmelden aufhalten)
    await geraetMerkenAktion(merken).catch(() => {});
    // zurück zur Seite, von der man kam (nochmal geprüft: nur eigene Seiten)
    router.push(sichererPfad(weiter) ?? "/");
    router.refresh();
  }

  /** „Nicht du?“: Gerät vergisst die Person, Feld leer */
  function nichtDu() {
    setGemerkt(null);
    setMerken(false);
    setName("");
    const feld = document.getElementById("benutzername") as HTMLInputElement | null;
    if (feld) {
      feld.value = "";
      feld.focus();
    }
    void geraetVergessenAktion().catch(() => {});
  }

  function zuSacreCoeur(wer: string) {
    if (!sacreCoeur) return;
    const ziel = new URL(sacreCoeur);
    ziel.searchParams.set("name", wer);
    const danach = sichererPfad(weiter);
    if (danach) ziel.searchParams.set("weiter", danach);
    setLaedt(true);
    window.location.assign(ziel.toString());
  }

  function wechseln(s: Schritt) {
    setFehler(null);
    setInfo(null);
    setCodeFalsch(false);
    setSchritt(s);
  }

  /** Name aus dem Feld lesen (Schritt „start“); leer → Browser-Hinweis am Feld */
  function nameLesen(): string | null {
    const feld = document.getElementById("benutzername") as HTMLInputElement | null;
    if (feld && !feld.reportValidity()) return null;
    const wer = (feld?.value ?? name).trim().toLowerCase();
    setName(wer);
    return wer;
  }

  async function codeAnfordern(wer: string) {
    setFehler(null);
    setInfo(null);
    setLaedt(true);
    const b = await botLoesung().catch(() => null);
    const r = await codeSchicken({ name: wer, botAufgabe: b?.aufgabe, botLoesung: b?.loesung }).catch(() => null);
    setLaedt(false);
    if (!r) return setFehler("Das hat nicht geklappt. Bitte versuch es nochmal.");
    if ("sacreCoeur" in r) return sacreCoeur ? zuSacreCoeur(wer) : setFehler("Das hat nicht geklappt. Bitte versuch es nochmal.");
    if (!r.ok) return setFehler(r.fehler);
    setCodeFalsch(false);
    setWarten(r.warten);
    setSchritt("code");
  }

  async function startAbsenden(e: React.FormEvent<HTMLFormElement>) {
    // Enter im Namensfeld = Hauptweg: Code per Mail
    e.preventDefault();
    const wer = nameLesen();
    if (wer) await codeAnfordern(wer);
  }

  async function passwortAbsenden(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const daten = new FormData(e.currentTarget);
    setFehler(null);
    setLaedt(true);
    const password = String(daten.get("passwort") ?? "");
    // Bot-Schutz: gelöste Aufgabe mitschicken – Better Auth prüft sie am Server, bevor das Passwort geprüft wird (lib/auth.ts)
    const b = await botLoesung().catch(() => null);
    const fetchOptions = { headers: { "x-bot-aufgabe": b?.aufgabe ?? "", "x-bot-loesung": b?.loesung ?? "" } };
    // mit @ = E-Mail-Adresse, sonst Benutzername
    const { data, error } = name.includes("@")
      ? await authClient.signIn.email({ email: name, password, fetchOptions })
      : await authClient.signIn.username({ username: name, password, fetchOptions });
    setLaedt(false);
    if (error) {
      if (error.code === "SACRE_COEUR" && sacreCoeur) return zuSacreCoeur(name);
      if (error.code === "BOT_SCHUTZ") setFehler(error.message ?? "Die Sicherheitsprüfung hat nicht geklappt. Bitte nochmal.");
      else if (error.status === 429) setFehler(error.message || "Zu viele Versuche. Bitte warte ein paar Minuten.");
      else if (error.status === 403) setFehler(error.message || "Dein Account ist gesperrt.");
      else setFehler("Benutzername/E-Mail oder Passwort stimmt nicht.");
      return;
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return wechseln("zweiFaktor");
    await weiterleiten();
  }

  async function mailCodePruefen(code: string) {
    setFehler(null);
    setLaedt(true);
    const r = await codeAnmelden({ name, code }).catch(() => null);
    setLaedt(false);
    if (!r) return setFehler("Das hat nicht geklappt. Bitte versuch es nochmal.");
    if (!r.ok) {
      setCodeFalsch(true);
      if (r.neuerCode) setWarten(0);
      return setFehler(r.fehler);
    }
    if (r.zweiFaktor) return wechseln("zweiFaktor");
    await weiterleiten();
  }

  async function zweiFaktorPruefen(e: React.FormEvent<HTMLFormElement>) {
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
      setCodeFalsch(true);
      if (error.status === 429 || /lock|gesperrt/i.test(error.message ?? "")) setFehler("Zu viele falsche Codes. Bitte warte 15 Minuten.");
      else setFehler("Der Code stimmt nicht (oder ist abgelaufen). Bitte den aktuellen Code aus der App eingeben.");
      return;
    }
    await weiterleiten();
  }

  async function mitPasskey() {
    setFehler(null);
    setLaedt(true);
    const r = await authClient.signIn.passkey().catch(() => null);
    setLaedt(false);
    if (!r || r.error) {
      const m = r?.error?.message ?? "";
      // abgebrochen: kein Fehler anzeigen
      if (/abort|cancel|not allowed|NotAllowed/i.test(m) || !r) return setInfo("Kein Passkey ausgewählt. Du kannst dich auch mit Code oder Passwort anmelden.");
      return setFehler(r.error?.status === 403 ? m || "Dein Account ist gesperrt." : "Mit diesem Passkey hat es nicht geklappt. Hast du ihn schon im Konto angelegt?");
    }
    await weiterleiten();
  }

  // eine Wahl für alle Schritte (Name, Passwort, Code, Passkey) – angezeigt auf jedem Schritt, der anmeldet
  const merkenHaken = (
    <label className="haken klein" data-test="geraet-merken">
      <input type="checkbox" id="geraet-merken" checked={merken} onChange={(e) => setMerken(e.target.checked)} />
      <span>
        Auf diesem Gerät merken <span className="leise">– beim nächsten Mal steht hier „Willkommen zurück“ mit deinem Namen. Nicht auf geteilten Geräten.</span>
      </span>
    </label>
  );

  const meldungen = (
    <>
      {info && <p className="meldung ok">{info}</p>}
      {fehler && (
        <p className="meldung fehler" role="alert">
          {fehler}
        </p>
      )}
    </>
  );

  const wer = (abbrechen = "ändern") => (
    <div className="auth-wer">
      {gemerkt && gemerkt.benutzername === name ? (
        <Avatar bild={gemerkt.bild} groesse={40} className="auth-wer-bild" />
      ) : (
        <span className="avatar" aria-hidden>
          {name.slice(0, 1)}
        </span>
      )}
      <div>
        <b>{name}</b>
        <small>{name.includes("@") ? "E-Mail-Adresse" : "Benutzername"}</small>
      </div>
      <button type="button" className="link" onClick={() => wechseln("start")}>
        {abbrechen}
      </button>
    </div>
  );

  if (schritt === "zweiFaktor") {
    return (
      <form className="auth-formular" onSubmit={zweiFaktorPruefen}>
        <Kopf titel="Noch ein Schritt">
          Dein Account ist mit Zwei-Faktor-Anmeldung geschützt. Gib den Code aus deiner Authenticator-App ein – oder einen deiner Ersatzcodes.
        </Kopf>
        {wer("abbrechen")}
        <CodeEingabe label="Code aus der App" ersatz falsch={codeFalsch} />
        <label className="haken">
          <input type="checkbox" name="geraet" value="ja" defaultChecked />
          <span>Diesem Gerät 30 Tage vertrauen</span>
        </label>
        {meldungen}
        <button className="auth-knopf" type="submit" disabled={laedt}>
          {laedt ? "Einen Moment …" : "Bestätigen"} <span className="pfeil">→</span>
        </button>
        <p className="auth-links">
          <span>Ersatzcode? Einfach statt des App-Codes eintippen.</span>
          <span>Handy verloren und keine Ersatzcodes? Der Admin kann die Zwei-Faktor-Anmeldung für dich zurücksetzen.</span>
        </p>
      </form>
    );
  }

  if (schritt === "code") {
    return (
      <form
        className="auth-formular"
        onSubmit={(e) => {
          e.preventDefault();
          void mailCodePruefen(String(new FormData(e.currentTarget).get("code") ?? ""));
        }}
      >
        <Kopf titel="Schau in dein Postfach">Wir haben dir einen 6-stelligen Code geschickt.</Kopf>
        <div className="auth-post">
          <div className="brief">{BRIEF}</div>
          <p>
            {name.includes("@") ? (
              <>
                Gesendet an <b>{name}</b>
              </>
            ) : (
              <>
                Gesendet an die E-Mail-Adresse von <b>{name}</b>
              </>
            )}
            <br />
            <span className="leise">Kommt meist in wenigen Sekunden.</span>
          </p>
        </div>
        {/* vor dem Code: ein voller Code meldet sofort an */}
        {merkenHaken}
        <CodeEingabe label="Code aus der Mail" falsch={codeFalsch} onVoll={(c) => void mailCodePruefen(c)} />
        <div className="auth-zeile">
          <span>
            Gültig für <b>10 Minuten</b>
          </span>
          {warten > 0 ? (
            <span>
              Neu senden in <b>{`0:${String(warten).padStart(2, "0")}`}</b>
            </span>
          ) : (
            <button type="button" className="link" onClick={() => void codeAnfordern(name)} disabled={laedt}>
              Neuen Code schicken
            </button>
          )}
        </div>
        {meldungen}
        <button className="auth-knopf" type="submit" disabled={laedt}>
          {laedt ? "Einen Moment …" : "Anmelden"} <span className="pfeil">→</span>
        </button>
        <p className="auth-links">
          <span>Keine Mail? Schau im Spam-Ordner nach. Hat dein Account keine E-Mail-Adresse, melde dich mit Passwort an.</span>
          <span>
            <button type="button" className="link" onClick={() => wechseln("passwort")}>
              Lieber mit Passwort anmelden
            </button>{" "}
            ·{" "}
            <button type="button" className="link" onClick={() => wechseln("start")}>
              Anderer Name
            </button>
          </span>
        </p>
      </form>
    );
  }

  if (schritt === "passwort") {
    return (
      <form className="auth-formular" onSubmit={passwortAbsenden}>
        <Kopf titel="Passwort">Gib dein Passwort ein.</Kopf>
        {wer()}
        {/* für Passwort-Manager: der Name gehört zum Passwort */}
        <input type="text" name="benutzername" autoComplete="username" value={name} readOnly hidden />
        <div className="feld">
          <label htmlFor="passwort">
            Passwort <Link href="/passwort-vergessen">Vergessen?</Link>
          </label>
          <div className="auth-anzeigen">
            <input className="eingabe" id="passwort" name="passwort" type={zeigen ? "text" : "password"} autoComplete="current-password" autoFocus required />
            <button type="button" className="link" onClick={() => setZeigen((z) => !z)} aria-pressed={zeigen}>
              {zeigen ? "verbergen" : "anzeigen"}
            </button>
          </div>
        </div>
        {merkenHaken}
        {meldungen}
        <button className="auth-knopf" type="submit" disabled={laedt}>
          {laedt ? "Einen Moment …" : "Anmelden"} <span className="pfeil">→</span>
        </button>
        <div className="auth-oder">oder</div>
        <button type="button" className="auth-knopf zweit" onClick={() => void codeAnfordern(name)} disabled={laedt}>
          {BRIEF} Lieber Code per Mail schicken
        </button>
      </form>
    );
  }

  return (
    <>
      {gemerkt ? (
        <Kopf titel={gemerkt.vorname ? `Willkommen zurück, ${gemerkt.vorname}` : "Willkommen zurück"} />
      ) : (
        <Kopf titel="Anmelden">{schule ? `Für Schülerinnen, Schüler und Lehrkräfte: ${schule.name}.` : "Schön, dass du da bist."}</Kopf>
      )}
      {oben}
      <form className="auth-formular" onSubmit={startAbsenden}>
        {gemerkt && (
          <div className="auth-wer" data-test="gemerkt">
            {/* Antippen = als diese Person weiter (Hauptweg: Code per Mail), egal was gerade im Feld steht */}
            <button
              type="button"
              className="auth-wer-weiter"
              id="als-gemerkt-weiter"
              disabled={laedt}
              aria-label={`Als @${gemerkt.benutzername} anmelden`}
              onClick={() => {
                const wer = gemerkt.benutzername;
                const feld = document.getElementById("benutzername") as HTMLInputElement | null;
                if (feld) feld.value = wer;
                setName(wer);
                void codeAnfordern(wer);
              }}
            >
              <Avatar bild={gemerkt.bild} groesse={44} className="auth-wer-bild" />
              <span className="auth-wer-text">
                <b>@{gemerkt.benutzername}</b>
                <small>{laedt ? "Einen Moment …" : "Antippen, um weiterzumachen"}</small>
              </span>
              <span className="auth-wer-pfeil" aria-hidden>›</span>
            </button>
            <button type="button" className="link" id="nicht-du" onClick={nichtDu}>
              Nicht du?
            </button>
          </div>
        )}
        {meldungen}
        <div className="feld">
          <label htmlFor="benutzername">Benutzername oder E-Mail</label>
          <input
            className="eingabe"
            id="benutzername"
            name="benutzername"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={schule ? "z. B. lena.m" : undefined}
            defaultValue={name}
            onChange={(e) => setName(e.target.value.trim().toLowerCase())}
            required
            minLength={3}
            maxLength={200}
          />
        </div>
        {merkenHaken}
        <button className="auth-knopf" type="submit" id="code-schicken" disabled={laedt}>
          {BRIEF} {laedt ? "Einen Moment …" : "Code per Mail schicken"}
        </button>
        <button
          type="button"
          className="auth-knopf zweit"
          id="mit-passwort"
          disabled={laedt}
          onClick={() => {
            if (nameLesen()) wechseln("passwort");
          }}
        >
          {SCHLOSS} Mit Passwort anmelden
        </button>
      </form>
      {(passkeyGeht || microsoft) && (
        <>
          <div className="auth-oder">oder ohne Tippen</div>
          <div className="auth-knoepfe">
            {microsoft && (
              <a className="auth-knopf zweit" href={microsoft.href}>
                <svg viewBox="0 0 21 21" aria-hidden>
                  <rect x="1" y="1" width="9" height="9" fill="#f25022" />
                  <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
                  <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
                  <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
                </svg>
                {microsoft.text}
              </a>
            )}
            {passkeyGeht && (
              <button type="button" className="auth-knopf zweit" id="mit-passkey" onClick={() => void mitPasskey()} disabled={laedt}>
                {FINGER} Mit Passkey anmelden <span className="nebeninfo">Face ID, Fingerabdruck</span>
              </button>
            )}
          </div>
        </>
      )}
      <p className="auth-links">
        {schule ? (
          <>
            <span>
              Neu hier? <Link href="/registrieren">Registrieren</Link>
            </span>
            {andereAnmeldung && (
              <span>
                Nicht an dieser Schule? <Link href={andereAnmeldung}>Zur normalen Anmeldung</Link>
              </span>
            )}
          </>
        ) : (
          <>
            <span>
              Noch kein Account? <Link href="/registrieren">Registrieren</Link>
            </span>
            {sacreCoeur && (
              <span>
                Sacré Coeur? <a href={sacreCoeur}>Hier anmelden</a>
              </span>
            )}
          </>
        )}
      </p>
    </>
  );
}
