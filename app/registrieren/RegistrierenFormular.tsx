"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { benutzernameFrei, type NamePruefungLive, type NameStand, registrieren, type RegistrierenStatus } from "./aktionen";
import { useBotSchutz } from "@/lib/browser/botschutz";
import SchulWahl, { type SchulVorschlag } from "@/components/SchulWahl";
import { SCHULFORM_NAME, SCHULFORMEN } from "@/lib/schulform";
import { nutzungEreignis, nutzungStoppen, REGISTRIERUNG_NEU } from "@/lib/browser/nutzung";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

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
 * `lehrkraft`: der Einladungslink macht die Person zur Lehrkraft – dann ohne „Bist du mindestens 14?“ (sonst Pflicht,
 * der Server prüft es auch: app/registrieren/aktionen.ts).
 * `schulformFrage` (Schalter „schulform“): solange keine Schule gewählt ist, freiwillig die Schulform (Vorsortieren).
 */
export default function RegistrierenFormular({
  einladung,
  codeNoetig = true,
  festeSchule,
  lehrkraft = false,
  schulformFrage = false,
}: { einladung?: string; codeNoetig?: boolean; festeSchule?: string; lehrkraft?: boolean; schulformFrage?: boolean } = {}) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  const botLoesung = useBotSchutz();
  const formRef = useRef<HTMLFormElement>(null);
  const [schritt, setSchritt] = useState<1 | 2>(1);
  const [zeigen, setZeigen] = useState(false);
  // Ergebnis der Prüfung „Benutzername frei?“ – gilt nur, solange der Name im Feld gleich ist
  const [nameStand, setNameStand] = useState<({ name: string } & NamePruefungLive) | null>(null);
  const [nameFeld, setNameFeld] = useState("");
  // Etappe 4: „Bist du mindestens 14?“ – Pflicht (fast alles in Prepped ist KI; unter 14 braucht sie das OK der Eltern)
  const [mind14, setMind14] = useState<"" | "ja" | "nein">("");
  // gewählte Schule – mit Schule kommt die Schulform automatisch, die Frage verschwindet
  const [schulWahl, setSchulWahl] = useState<SchulVorschlag | null>(null);
  // Pflichtangaben in Schritt 2, die beim Absenden fehlen: sichtbare Meldung direkt am Feld (nicht nur die Browser-Blase,
  // die auf manchen Handys gar nicht erscheint – dann „tat der Knopf nichts“)
  const [fehlt, setFehlt] = useState<{ alter?: boolean; zustimmung?: boolean }>({});
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);

  // vor dem Absenden die Bot-Schutz-Aufgabe lösen (meist schon fertig) und mitschicken – geprüft wird am Server
  const [status, aktion, laeuft] = useActionState<RegistrierenStatus, FormData>(async (vorher, daten) => {
    const b = await botLoesung().catch(() => null);
    if (b) {
      daten.set("bot_aufgabe", b.aufgabe);
      daten.set("bot_loesung", b.loesung);
    }
    if (daten.get("mind14") !== "nein") {
      nutzungEreignis("registrierung_abgeschickt", { einladung: Boolean(einladung) });
      // Klappt es, geht es weiter zu /registrieren/bestaetigen – dort meldet BestaetigenFormular „registrierung_fertig“
      try {
        sessionStorage.setItem(REGISTRIERUNG_NEU, JSON.stringify({ einladung: Boolean(einladung) }));
      } catch {
        /* privat */
      }
    }
    const neu = await registrieren(vorher, daten);
    // Fehler: nicht angelegt, also auch nicht „fertig“
    if (neu.fehler) {
      try {
        sessionStorage.removeItem(REGISTRIERUNG_NEU);
      } catch {
        /* privat */
      }
    }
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
    // Pflicht in Schritt 2: Alter (Schüler:innen) und der Haken bei den Nutzungsbedingungen – beide mit eigener Meldung
    const alterFehlt = Boolean(form.querySelector("input[name=mind14]")) && !form.querySelector("input[name=mind14]:checked");
    const zustimmungFehlt = !(form.elements.namedItem("hinweisGelesen") as HTMLInputElement | null)?.checked;
    setFehlt({ alter: alterFehlt, zustimmung: zustimmungFehlt });
    if (alterFehlt || zustimmungFehlt) {
      form.querySelector<HTMLInputElement>(alterFehlt ? "input[name=mind14]" : "input[name=hinweisGelesen]")?.focus();
      return;
    }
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

      <div className="auth-schritte" aria-label={t.schrittVon(schritt)}>
        <span>{t.schritt(schritt)}</span>
        <i className="an" />
        <i className={schritt === 2 ? "an" : ""} />
        <i />
      </div>
      <div className="auth-kopf">
        {/* eigene Überschrift: der Rahmen (AuthRahmen, Server) kennt den Schritt nicht */}
        {einladung ? <h2>{schritt === 1 ? t.kontoAnlegen : t.schuleUndKlasse}</h2> : <h1>{schritt === 1 ? t.kontoAnlegen : t.schuleUndKlasse}</h1>}
        {/* Schritt 1 ohne Einleitung (Anmelden-Link steht unten im Rahmen), Schritt 2 ein kurzer Satz */}
        {schritt === 1 ? (
          einladung && (
            <p className="leise">
              <Link href="/login">{t.schonAnmelden}</Link>
            </p>
          )
        ) : (
          <p className="leise">{codeNoetig && !einladung ? t.codeHinweis : t.freiwillig}</p>
        )}
      </div>

      <div className="reg-schritt auth-formular" data-schritt="1" hidden={schritt !== 1} onKeyDown={enterInSchritt1}>
        <div className="formular-raster">
          <div className="feld">
            <label htmlFor="vorname">{t.vorname}</label>
            <input className="eingabe" id="vorname" name="vorname" autoComplete="given-name" required maxLength={60} />
          </div>
          <div className="feld">
            <label htmlFor="nachname">{t.nachname}</label>
            <input className="eingabe" id="nachname" name="nachname" autoComplete="family-name" required maxLength={60} />
          </div>
        </div>
        <div className="feld">
          <label htmlFor="benutzername">
            {t.benutzername}
            {stand === "frei" && <span className="reg-frei">{t.frei}</span>}
            {stand === "vergeben" && <span className="reg-vergeben">{t.vergeben}</span>}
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
              ? (m(pruefung?.text) ?? t.vergebenText)
              : t.nameHilfe}
          </span>
          {vorschlaege.length > 0 && (
            <div className="name-vorschlaege" data-test="name-vorschlaege">
              <span className="leise klein">{t.nochFrei}</span>
              {vorschlaege.map((v) => (
                <button key={v} type="button" className="name-vorschlag mono" onClick={() => vorschlagNehmen(v)}>
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="feld">
          <label htmlFor="email">{t.email}</label>
          <input className="eingabe" id="email" name="email" type="email" autoComplete="email" required maxLength={200} />
          <span className="hilfe">{t.emailHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="passwort">{t.passwort}</label>
          <div className="auth-anzeigen">
            <input className="eingabe" id="passwort" name="passwort" type={zeigen ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={128} />
            <button type="button" className="link" aria-pressed={zeigen} aria-controls="passwort" onClick={() => setZeigen((z) => !z)}>
              {zeigen ? t.verbergen : t.anzeigen}
            </button>
          </div>
          <span className="hilfe">{t.passwortHilfe}</span>
        </div>
        {status.fehler && (status.schritt ?? 2) === 1 && schritt === 1 && (
          <p className="meldung fehler" role="alert">
            {m(status.fehler)}
          </p>
        )}
        {/* Datenschutz-Hinweis (Art. 13 DSGVO): Wortlaut unverändert, nur aufklappbar */}
        <details className="leise klein" id="reg-datenschutz-kurz">
          <summary>
            {t.datenschutzKurz} <span className="leise">· {t.mehrDazu}</span>
          </summary>
          <p style={{ marginTop: 6 }}>
            {t.schritt1Datenschutz}{" "}
            <a href="/datenschutz" target="_blank" rel="noopener">
              {t.datenschutzerklaerung}
            </a>
            .
          </p>
        </details>
        <button className="auth-knopf" type="button" id="weiter" onClick={() => void weiter()}>
          {t.weiter} <span className="pfeil">→</span>
        </button>
      </div>

      <div className="reg-schritt auth-formular" data-schritt="2" hidden={schritt !== 2}>
        {!einladung && (
          <div className="feld">
            <label htmlFor="klassenCode">
              {t.codeLabel}
              {!codeNoetig && <span className="leise klein">{t.optional}</span>}
            </label>
            <input className="eingabe mono" id="klassenCode" name="klassenCode" autoComplete="off" autoCapitalize="none" maxLength={60} required={codeNoetig} placeholder={t.codeBeispiel} />
            <span className="hilfe">{t.codeHilfe}</span>
          </div>
        )}
        {festeSchule !== undefined ? (
          festeSchule && (
            <p className="leise" data-test="feste-schule">
              {t.deineSchuleFest} <b>{festeSchule}</b>
            </p>
          )
        ) : (
          <>
            <div className="feld">
              <label htmlFor="schulSuche">
                {t.deineSchule} <span className="leise klein">{t.optional}</span>
              </label>
              <SchulWahl id="schulSuche" name="schuleId" ohneSchule onWahl={setSchulWahl} />
              <span className="hilfe">{t.schuleHilfe}</span>
            </div>
            {schulformFrage && !schulWahl && (
              <div className="feld" data-test="reg-schulform">
                <label htmlFor="schulform">
                  {t.schulformLabel} <span className="leise klein">{t.optional}</span>
                </label>
                <Auswahl className="eingabe" id="schulform" name="schulform" defaultValue="">
                  <option value="">{t.schulformWeissNicht}</option>
                  {SCHULFORMEN.map((f) => (
                    <option key={f} value={f}>
                      {SCHULFORM_NAME[sprache][f]}
                    </option>
                  ))}
                </Auswahl>
                <span className="hilfe">{t.schulformHilfe}</span>
              </div>
            )}
            {/* Schul-Code erst nach der Schulwahl: er gehört zu einer Schule (ohne Schule lehnt der Server ihn ab) */}
            {schulWahl && (
              <div className="feld">
                <label htmlFor="schulCode">
                  {t.schulCode} <span className="leise klein">{t.fallsCode}</span>
                </label>
                <input className="eingabe mono" id="schulCode" name="schulCode" autoComplete="off" autoCapitalize="none" maxLength={40} />
                <span className="hilfe">{t.schulCodeHilfe}</span>
              </div>
            )}
          </>
        )}
        {!lehrkraft && (
          <fieldset className="feld reg-alter" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }} data-test="reg-alter">
            <legend style={{ padding: 0, fontWeight: 700, marginBottom: 6 }}>{t.alterFrage}</legend>
            <div className="reihe" style={{ gap: 16, justifyContent: "flex-start" }}>
              <label className="reihe" style={{ gap: 6, fontWeight: 500, justifyContent: "flex-start" }}>
                <input type="radio" name="mind14" value="ja" required checked={mind14 === "ja"} onChange={() => (setMind14("ja"), setFehlt((f) => ({ ...f, alter: false })))} aria-describedby={fehlt.alter ? "reg-alter-fehlt" : undefined} /> {t.ja}
              </label>
              <label className="reihe" style={{ gap: 6, fontWeight: 500, justifyContent: "flex-start" }}>
                <input type="radio" name="mind14" value="nein" required checked={mind14 === "nein"} onChange={() => (setMind14("nein"), setFehlt((f) => ({ ...f, alter: false })), nutzungStoppen())} aria-describedby={fehlt.alter ? "reg-alter-fehlt" : undefined} /> {t.nein}
              </label>
            </div>
            <details className="hilfe">
              <summary>{t.warum}</summary>
              {t.alterHilfe}
            </details>
            {fehlt.alter && (
              <p className="meldung fehler" role="alert" id="reg-alter-fehlt" data-test="reg-alter-fehlt">
                {t.alterFehlt}
              </p>
            )}
          </fieldset>
        )}
        {!lehrkraft && mind14 === "nein" && (
          <div className="feld">
            <label htmlFor="elternEmail">
              {t.elternEmail} <span className="leise klein">{t.optional}</span>
            </label>
            <input className="eingabe" id="elternEmail" name="elternEmail" type="email" autoComplete="off" maxLength={200} placeholder={t.elternBeispiel} />
            <span className="hilfe">{t.elternHilfe}</span>
          </div>
        )}
        {/* nur zur Info, kein Haken: die Statistik braucht keine Zustimmung */}
        <details className="leise klein" data-test="reg-statistik">
          <summary>
            <b>{t.statistikTitel}</b> <span className="leise">· {t.mehrDazu}</span>
          </summary>
          <p style={{ marginTop: 6 }}>
            {t.statistikText}{" "}
            <a href="/datenschutz" target="_blank" rel="noopener">
              {t.datenschutzerklaerung}
            </a>
            .
          </p>
        </details>
        {status.fehler && (status.schritt ?? 2) === 2 && schritt === 2 && (
          <p className="meldung fehler" role="alert">
            {m(status.fehler)}
          </p>
        )}
        {/* Pflicht-Haken (Feld hinweisGelesen, am Server geprüft): sichtbar als Checkbox, mit Meldung direkt darunter */}
        <div className="feld reg-zustimmung" data-test="reg-zustimmung">
          <label className="reihe" style={{ gap: 8, fontWeight: 600, justifyContent: "flex-start", alignItems: "flex-start" }}>
            <input
              type="checkbox"
              name="hinweisGelesen"
              value="ja"
              required
              style={{ marginTop: 3 }}
              aria-invalid={fehlt.zustimmung || undefined}
              aria-describedby={fehlt.zustimmung ? "reg-zustimmung-fehlt" : undefined}
              onChange={(e) => e.target.checked && setFehlt((f) => ({ ...f, zustimmung: false }))}
            />
            <span>
              {t.zustimmungVor}{" "}
              <a href="/nutzungsbedingungen" target="_blank" rel="noopener">
                {t.nutzungsbedingungen}
              </a>{" "}
              {t.zustimmungMitte}{" "}
              <a href="/datenschutz" target="_blank" rel="noopener">
                {t.datenschutzerklaerung}
              </a>
              {t.zustimmungNach} <span className="leise klein">({t.pflicht})</span>
            </span>
          </label>
          {fehlt.zustimmung && (
            <p className="meldung fehler" role="alert" id="reg-zustimmung-fehlt" data-test="reg-zustimmung-fehlt">
              {t.zustimmungFehlt}
            </p>
          )}
        </div>
        <button className="auth-knopf" type="submit" disabled={laeuft}>
          {laeuft ? (
            t.moment
          ) : (
            <>
              {t.accountAnlegen} <span className="pfeil">→</span>
            </>
          )}
        </button>
        <button type="button" className="link reg-zurueck" onClick={() => setSchritt(1)}>
          {t.zurueck}
        </button>
      </div>
    </form>
  );
}
