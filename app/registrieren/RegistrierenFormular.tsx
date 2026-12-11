"use client";
import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { benutzernameFrei, type NamePruefungLive, type NameStand, registrieren, type RegistrierenStatus } from "./aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";
import SchulWahl from "@/components/SchulWahl";
import { nutzungEreignis, nutzungStoppen } from "@/lib/browser/nutzung";

/** Felder von Schritt 1 (in dieser Reihenfolge geprüft) */
const SCHRITT1 = ["vorname", "nachname", "benutzername", "email", "passwort"];

/**
 * Registrieren in zwei Schritten der Oberfläche (der dritte, E-Mail bestätigen, ist /registrieren/bestaetigen):
 * 1. Konto (Name, Benutzername, E-Mail, Passwort), 2. Schule und Klasse. Beide Schritte stehen im selben Formular,
 * der andere ist nur ausgeblendet – abgeschickt wird alles zusammen an EINE Server-Funktion (registrieren).
 * Mit `einladung` (Token aus dem Einladungslink) entfällt das Feld für den Klassen-Code.
 * `codeNoetig`: offene Registrierung aus (Admin-Schalter) – dann muss ein Code angegeben werden.
 * `festeSchule`: Schul-Installation (lib/schul-installation.ts) – keine Schulwahl, man kommt gleich zu dieser Schule
 * (Name der Schule; leer, wenn sie noch nicht angelegt ist).
 */
export default function RegistrierenFormular({ einladung, codeNoetig = true, festeSchule }: { einladung?: string; codeNoetig?: boolean; festeSchule?: string } = {}) {
  const botLoesung = useBotSchutz();
  const formRef = useRef<HTMLFormElement>(null);
  const [schritt, setSchritt] = useState<1 | 2>(1);
  const [zeigen, setZeigen] = useState(false);
  // Ergebnis der Prüfung „Benutzername frei?“ – gilt nur, solange der Name im Feld gleich ist
  const [nameStand, setNameStand] = useState<({ name: string } & NamePruefungLive) | null>(null);
  const [nameFeld, setNameFeld] = useState("");
  // Etappe 4: „Bist du mindestens 14?“ (freiwillig – ohne Antwort fragt Prepped vor der ersten KI-Nutzung)
  const [mind14, setMind14] = useState<"" | "ja" | "nein">("");
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);

  // vor dem Absenden die Bot-Schutz-Aufgabe lösen (meist schon fertig) und mitschicken – geprüft wird am Server
  const [status, aktion, laeuft] = useActionState<RegistrierenStatus, FormData>(async (vorher, daten) => {
    const b = await botLoesung().catch(() => null);
    if (b) {
      daten.set("bot_aufgabe", b.aufgabe);
      daten.set("bot_loesung", b.loesung);
    }
    if (daten.get("mind14") !== "nein") nutzungEreignis("registrierung_abgeschickt", { einladung: Boolean(einladung) });
    const neu = await registrieren(vorher, daten);
    // Fehler bei Name, E-Mail oder Passwort: zurück zu Schritt 1 (die Eingaben bleiben stehen)
    if (neu.schritt) setSchritt(neu.schritt);
    return neu;
  }, {});

  const feld = (name: string) => formRef.current?.elements.namedItem(name) as HTMLInputElement | null;
  const normal = (n: string) => n.trim().toLowerCase();

  async function namePruefen(name: string): Promise<NameStand> {
    const n = normal(name);
    if (nameStand?.name === n) return nameStand.stand;
    // Etappe 8: auch „zu ähnlich“ (lena_maier, wenn es lena.maier gibt) und gesperrte Wörter – mit Vorschlägen aus dem Namen
    const r = await benutzernameFrei(n, feld("vorname")?.value ?? "", feld("nachname")?.value ?? "").catch((): NamePruefungLive => ({ stand: "unbekannt" }));
    setNameStand({ name: n, ...r });
    return r.stand;
  }

  function nameGetippt(e: React.ChangeEvent<HTMLInputElement>) {
    const wert = e.target.value;
    setNameFeld(wert);
    if (uhr.current) clearTimeout(uhr.current);
    // erst nach einer kurzen Tipp-Pause fragen
    if (e.target.validity.valid && wert.trim()) uhr.current = setTimeout(() => void namePruefen(wert), 400);
  }

  /** Schritt 1 in Ordnung? Sonst zu Schritt 1 und das erste falsche Feld zeigen. */
  async function schritt1Pruefen(): Promise<boolean> {
    for (const name of SCHRITT1) {
      const f = feld(name);
      if (f && !f.checkValidity()) {
        setSchritt(1);
        // erst nach dem Einblenden kann der Browser die Meldung am Feld zeigen
        setTimeout(() => f.reportValidity(), 0);
        return false;
      }
    }
    const name = feld("benutzername");
    if (name && (await namePruefen(name.value)) === "vergeben") {
      setSchritt(1);
      setTimeout(() => name.focus(), 0);
      return false;
    }
    return true;
  }

  async function weiter() {
    if (await schritt1Pruefen()) {
      setSchritt(2);
      // Nutzungsmessung (nur mit Einwilligung): Trichter Startseite → Registrieren → Schritt 2 → abgeschickt
      nutzungEreignis("registrierung_schritt_2", { einladung: Boolean(einladung) });
      setTimeout(() => (feld("klassenCode") ?? document.getElementById("schulSuche"))?.focus(), 0);
    }
  }

  // Enter in einem Feld von Schritt 1 = „Weiter“ (der Absende-Knopf steht im ausgeblendeten Schritt 2)
  function enterInSchritt1(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      void weiter();
    }
  }

  // eigene Prüfung statt der des Browsers (noValidate): der ausgeblendete Schritt kann keine Meldung zeigen
  async function absenden(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    // Enter in Schritt 1 = „Weiter“
    if (schritt === 1) return weiter();
    if (!(await schritt1Pruefen())) return;
    for (const el of Array.from(form.querySelectorAll<HTMLInputElement>("[data-schritt='2'] input"))) {
      if (!el.reportValidity()) return;
    }
    const daten = new FormData(form);
    startTransition(() => aktion(daten));
  }

  const n = normal(nameFeld);
  const pruefung = nameStand && nameStand.name === n && n ? nameStand : null;
  const stand = pruefung?.stand ?? null;
  // Vorschläge: beim Tippen, sonst aus der Antwort des Absendens (Name dort abgelehnt)
  const vorschlaege = stand === "vergeben" ? (pruefung?.vorschlaege ?? []) : status.fehler && status.schritt === 1 && normal(status.benutzername ?? "") === n ? (status.vorschlaege ?? []) : [];

  function vorschlagNehmen(v: string) {
    const f = feld("benutzername");
    if (!f) return;
    f.value = v;
    setNameFeld(v);
    void namePruefen(v);
    f.focus();
  }

  return (
    <form ref={formRef} className={`auth-formular reg-formular${einladung ? " panel" : ""}`} data-aktiv={schritt} onSubmit={absenden} noValidate>
      {einladung && <input type="hidden" name="einladung" value={einladung} />}
      {/* Honigtopf: für Menschen unsichtbar – Bots füllen es aus (lib/botschutz.ts) */}
      <input name="webseite" tabIndex={-1} autoComplete="off" aria-hidden="true" className="honigtopf" />

      <div className="auth-schritte" aria-label={`Schritt ${schritt} von 3`}>
        <span>Schritt {schritt} / 3</span>
        <i className="an" />
        <i className={schritt === 2 ? "an" : ""} />
        <i />
      </div>
      <div className="auth-kopf">
        {/* eigene Überschrift: der Rahmen (AuthRahmen, Server) kennt den Schritt nicht */}
        {einladung ? <h2>{schritt === 1 ? "Konto anlegen" : "Schule und Klasse"}</h2> : <h1>{schritt === 1 ? "Konto anlegen" : "Schule und Klasse"}</h1>}
        <p className="leise">
          {schritt === 1 ? (
            <>
              {einladung ? "Mit deinem Einladungslink." : codeNoetig ? "Mit dem Code deiner Lehrkraft oder Schule." : "Mit oder ohne Code deiner Lehrkraft oder Schule."}{" "}
              <Link href="/login">Schon registriert? Anmelden</Link>
            </>
          ) : codeNoetig && !einladung ? (
            "Den Code bekommst du von deiner Lehrkraft oder Schule. Schule und Schul-Code sind freiwillig."
          ) : (
            "Alles hier ist freiwillig. Du kannst es auch später im Konto ergänzen."
          )}
        </p>
      </div>

      <div className="reg-schritt auth-formular" data-schritt="1" hidden={schritt !== 1} onKeyDown={enterInSchritt1}>
        <div className="formular-raster">
          <div className="feld">
            <label htmlFor="vorname">Vorname</label>
            <input className="eingabe" id="vorname" name="vorname" autoComplete="given-name" required maxLength={60} />
          </div>
          <div className="feld">
            <label htmlFor="nachname">Nachname</label>
            <input className="eingabe" id="nachname" name="nachname" autoComplete="family-name" required maxLength={60} />
          </div>
        </div>
        <div className="feld">
          <label htmlFor="benutzername">
            Benutzername
            {stand === "frei" && <span className="reg-frei">✓ frei</span>}
            {stand === "vergeben" && <span className="reg-vergeben">schon vergeben</span>}
          </label>
          <input
            className="eingabe mono"
            id="benutzername"
            name="benutzername"
            autoComplete="username"
            autoCapitalize="none"
            required
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9._\-]{3,30}"
            onChange={nameGetippt}
            aria-invalid={stand === "vergeben" || undefined}
            aria-describedby="benutzername-hilfe"
          />
          <span className="hilfe" id="benutzername-hilfe" aria-live="polite">
            {stand === "vergeben"
              ? (pruefung?.text ?? "Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.")
              : "Zum Anmelden. 3–30 Zeichen: Buchstaben, Ziffern, Punkt, Unterstrich, Bindestrich."}
          </span>
          {vorschlaege.length > 0 && (
            <div className="name-vorschlaege" data-test="name-vorschlaege">
              <span className="leise klein">Noch frei:</span>
              {vorschlaege.map((v) => (
                <button key={v} type="button" className="name-vorschlag mono" onClick={() => vorschlagNehmen(v)}>
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="feld">
          <label htmlFor="email">E-Mail-Adresse</label>
          <input className="eingabe" id="email" name="email" type="email" autoComplete="email" required maxLength={200} />
          <span className="hilfe">Für den Anmelde-Code, „Passwort vergessen“ und Nachrichten deiner Lehrkraft. Wir verkaufen deine Adresse nicht und schicken keine Werbung.</span>
        </div>
        <div className="feld">
          <label htmlFor="passwort">Passwort</label>
          <div className="auth-anzeigen">
            <input className="eingabe" id="passwort" name="passwort" type={zeigen ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={128} />
            <button type="button" className="link" aria-pressed={zeigen} aria-controls="passwort" onClick={() => setZeigen((z) => !z)}>
              {zeigen ? "verbergen" : "anzeigen"}
            </button>
          </div>
          <span className="hilfe">Mindestens 8 Zeichen. Anmelden geht später auch ohne Passwort, mit Code per Mail.</span>
        </div>
        {status.fehler && (status.schritt ?? 2) === 1 && schritt === 1 && (
          <p className="meldung fehler" role="alert">
            {status.fehler}
          </p>
        )}
        <button className="auth-knopf" type="button" id="weiter" onClick={() => void weiter()}>
          Weiter <span className="pfeil">→</span>
        </button>
      </div>

      <div className="reg-schritt auth-formular" data-schritt="2" hidden={schritt !== 2}>
        {!einladung && (
          <div className="feld">
            <label htmlFor="klassenCode">
              Code von Lehrkraft oder Schule
              {!codeNoetig && <span className="leise klein">optional</span>}
            </label>
            <input className="eingabe mono" id="klassenCode" name="klassenCode" autoComplete="off" autoCapitalize="none" maxLength={60} required={codeNoetig} placeholder="z. B. 7B-MATHE-24" />
            <span className="hilfe">{codeNoetig ? "Bringt dich gleich in die richtige Klasse." : "Optional – bringt dich gleich in die richtige Klasse."}</span>
          </div>
        )}
        {festeSchule !== undefined ? (
          festeSchule && (
            <p className="leise" data-test="feste-schule">
              Deine Schule: <b>{festeSchule}</b>
            </p>
          )
        ) : (
          <>
            <div className="feld">
              <label htmlFor="schulSuche">
                Deine Schule <span className="leise klein">optional</span>
              </label>
              <SchulWahl id="schulSuche" name="schuleId" ohneSchule />
              <span className="hilfe">Name, Ort, PLZ oder Adresse eintippen – oder „Ohne Schule“. Mit Schul-Mail-Adresse ist die Schule gleich bestätigt.</span>
            </div>
            <div className="feld">
              <label htmlFor="schulCode">
                Schul-Code <span className="leise klein">falls du einen hast</span>
              </label>
              <input className="eingabe mono" id="schulCode" name="schulCode" autoComplete="off" autoCapitalize="none" maxLength={40} />
              <span className="hilfe">Bestätigt, dass du an der gewählten Schule bist. Bekommst du von deiner Schule.</span>
            </div>
          </>
        )}
        <fieldset className="feld reg-alter" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <legend style={{ padding: 0, fontWeight: 700, marginBottom: 6 }}>
            Bist du mindestens 14 Jahre alt? <span className="leise klein">für Schüler:innen</span>
          </legend>
          <div className="reihe" style={{ gap: 16 }}>
            <label className="reihe" style={{ gap: 6, fontWeight: 500, justifyContent: "flex-start" }}>
              <input type="radio" name="mind14" value="ja" checked={mind14 === "ja"} onChange={() => setMind14("ja")} /> Ja
            </label>
            <label className="reihe" style={{ gap: 6, fontWeight: 500, justifyContent: "flex-start" }}>
              <input type="radio" name="mind14" value="nein" checked={mind14 === "nein"} onChange={() => (setMind14("nein"), nutzungStoppen())} /> Nein
            </label>
          </div>
          <span className="hilfe">Unter 14 brauchen die KI-Funktionen (z. B. der Tutor) die Zustimmung deiner Eltern. Alles andere geht sofort. Wir speichern kein Geburtsdatum.</span>
        </fieldset>
        {mind14 === "nein" && (
          <div className="feld">
            <label htmlFor="elternEmail">
              E-Mail deiner Eltern <span className="leise klein">optional</span>
            </label>
            <input className="eingabe" id="elternEmail" name="elternEmail" type="email" autoComplete="off" maxLength={200} placeholder="eltern@beispiel.at" />
            <span className="hilfe">Deine Eltern bekommen eine Mail und können mit einem Klick zustimmen. Geht auch später unter „Mein Konto“.</span>
          </div>
        )}
        <div className="hinweis stapel" style={{ gap: 8 }}>
          <b>Hinweis zur Statistik</b>
          <span>
            Damit die Seite verbessert werden kann, wird gespeichert, wann du dich einloggst, welche Themen-Seiten du öffnest
            und wie viele Fragen du dem KI-Tutor stellst (nach 30 Tagen nur noch ohne deinen Namen). Das sieht nur der Admin.
            Deine Gespräche mit dem KI-Tutor siehst nur du; du kannst sie jederzeit löschen, nach einer Weile werden sie
            automatisch gelöscht. Alles Weitere steht in der{" "}
            <a href="/datenschutz" target="_blank" rel="noopener">
              Datenschutzerklärung
            </a>
            .
          </span>
          <label className="reihe" style={{ gap: 8, fontWeight: 700 }}>
            <input type="checkbox" name="hinweisGelesen" value="ja" required /> Verstanden
          </label>
        </div>
        {status.fehler && (status.schritt ?? 2) === 2 && schritt === 2 && (
          <p className="meldung fehler" role="alert">
            {status.fehler}
          </p>
        )}
        <p className="leise klein reg-zustimmung">
          Mit dem Anlegen akzeptierst du die{" "}
          <a href="/nutzungsbedingungen" target="_blank" rel="noopener">
            Nutzungsbedingungen
          </a>
          . Wie wir mit deinen Daten umgehen, steht in der{" "}
          <a href="/datenschutz" target="_blank" rel="noopener">
            Datenschutzerklärung
          </a>
          .
        </p>
        <button className="auth-knopf" type="submit" disabled={laeuft}>
          {laeuft ? (
            "Einen Moment …"
          ) : (
            <>
              Account anlegen <span className="pfeil">→</span>
            </>
          )}
        </button>
        <button type="button" className="link reg-zurueck" onClick={() => setSchritt(1)}>
          ← Zurück
        </button>
      </div>
    </form>
  );
}
