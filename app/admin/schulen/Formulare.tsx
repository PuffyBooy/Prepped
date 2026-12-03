"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useState } from "react";
import KopierKnopf from "../einladungen/KopierKnopf";
import { kiBudgetSpeichern, offeneRegistrierungSpeichern, schulAdminEinladen, schuleAnlegen, schuleBearbeiten, schwelleSpeichern, verzeichnisAktualisieren, adressenErgaenzen, type SchulErgebnis } from "./aktionen";

type Aktion = (v: SchulErgebnis | null, f: FormData) => Promise<SchulErgebnis>;

function Meldung({ e }: { e: SchulErgebnis | null }) {
  if (!e) return null;
  return (
    <div className={`meldung ${e.ok ? "ok" : "fehler"} stapel`} role="status" style={{ gap: 8 }}>
      <span>{e.text}</span>
      {e.link && (
        <span className="reihe" style={{ gap: 8 }}>
          <code className="link-kasten">{e.link}</code>
          <KopierKnopf text={e.link} />
        </span>
      )}
      {e.code && (
        <span className="reihe" style={{ gap: 8 }}>
          <span>Code:</span>
          <code className="link-kasten">{e.code}</code>
          <KopierKnopf text={e.code} beschriftung="Code kopieren" />
        </span>
      )}
    </div>
  );
}

/** Schwelle für den Hinweis „über der Schwelle“ */
export function SchwelleFormular({ wert, tage }: { wert: number; tage: number }) {
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(schwelleSpeichern, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="schwelle">
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        <div className="feld">
          <label htmlFor="schwelle-wert">Hinweis ab so vielen aktiven Schülern ({tage} Tage)</label>
          <input className="eingabe" id="schwelle-wert" name="schwelle" type="number" min={1} max={100000} defaultValue={wert} style={{ width: 120 }} />
        </div>
        <button className="knopf" type="submit" disabled={laeuft}>
          Speichern
        </button>
      </div>
      <span className="hilfe">Nur ein Hinweis für dich – an die Schule geht nichts automatisch. Inoffizielle Schulen werden dabei „aktiv“.</span>
      <Meldung e={e} />
    </form>
  );
}

const BUNDESLAENDER = ["Burgenland", "Kärnten", "Niederösterreich", "Oberösterreich", "Salzburg", "Steiermark", "Tirol", "Vorarlberg", "Wien"];
const SCHULTYPEN = ["AHS", "BHS", "MS", "PTS", "BMS", "Berufsschule", "Privatschule", "Sonstige"];

type Grund = { name: string; ort: string; plz: string; strasse?: string; bundesland: string; schultyp: string };

function GrundFelder({ w }: { w: Grund }) {
  return (
    <div className="formular-raster">
      <div className="feld">
        <label htmlFor="s-name">Name</label>
        <input className="eingabe" id="s-name" name="name" defaultValue={w.name} required minLength={2} maxLength={200} />
      </div>
      <div className="feld">
        <label htmlFor="s-ort">Ort</label>
        <input className="eingabe" id="s-ort" name="ort" defaultValue={w.ort} maxLength={120} />
      </div>
      <div className="feld">
        <label htmlFor="s-plz">PLZ</label>
        <input className="eingabe" id="s-plz" name="plz" defaultValue={w.plz} inputMode="numeric" pattern="\d{4}" maxLength={4} />
      </div>
      <div className="feld">
        <label htmlFor="s-strasse">Straße und Hausnummer</label>
        <input className="eingabe" id="s-strasse" name="strasse" defaultValue={w.strasse ?? ""} maxLength={160} placeholder="z. B. Schopenhauerstraße 49" />
      </div>
      <div className="feld">
        <label htmlFor="s-bundesland">Bundesland</label>
        <Auswahl className="eingabe" id="s-bundesland" name="bundesland" defaultValue={w.bundesland}>
          <option value="">– offen –</option>
          {[...new Set([...BUNDESLAENDER, w.bundesland].filter(Boolean))].map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Auswahl>
      </div>
      <div className="feld">
        <label htmlFor="s-schultyp">Schultyp</label>
        <input className="eingabe" id="s-schultyp" name="schultyp" defaultValue={w.schultyp} list="schultypen" maxLength={40} />
        <datalist id="schultypen">
          {SCHULTYPEN.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </div>
    </div>
  );
}

/** Neue Schule (nicht im Verzeichnis, z. B. Privatschule) */
export function NeueSchuleFormular({ vorgabe, anfrage }: { vorgabe: Grund; anfrage: number }) {
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(schuleAnlegen, null);
  return (
    <form action={aktion} className="panel stapel">
      <h2>Neue Schule anlegen</h2>
      <p className="leise klein">Für Schulen, die nicht im Schulverzeichnis stehen (z. B. Privatschulen). Sie startet als „inoffiziell“.</p>
      <GrundFelder w={vorgabe} />
      {anfrage > 0 && <input type="hidden" name="anfrage" value={anfrage} />}
      <Meldung e={e} />
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          Schule anlegen
        </button>
      </div>
    </form>
  );
}

type Bearbeiten = Grund & { status: string; offiziell: boolean; subdomain: string; mailDomains: string };

export function SchuleFormular({ id, w, status }: { id: number; w: Bearbeiten; status: { wert: string; text: string }[] }) {
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(schuleBearbeiten.bind(null, id) as Aktion, null);
  return (
    <form action={aktion} className="panel stapel" id="bearbeiten">
      <h2>Angaben</h2>
      <GrundFelder w={w} />
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="s-status">Status</label>
          <Auswahl className="eingabe" id="s-status" name="status" defaultValue={w.status}>
            {status.map((s) => (
              <option key={s.wert} value={s.wert}>
                {s.text}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="s-subdomain">Subdomain</label>
          <input
            className="eingabe mono"
            id="s-subdomain"
            name="subdomain"
            defaultValue={w.subdomain}
            maxLength={63}
            placeholder="z. B. brg18"
            autoComplete="off"
          />
          <span className="hilfe">Nur Kleinbuchstaben, Ziffern, Bindestrich. Wird erst aktiv, wenn der gemeinsame Eingang Schul-Subdomains bedient.</span>
        </div>
        <div className="feld">
          <label htmlFor="s-domains">Mail-Domains der Schule</label>
          <input className="eingabe mono" id="s-domains" name="mailDomains" defaultValue={w.mailDomains} placeholder="schule.at, schueler.schule.at" maxLength={1000} />
          <span className="hilfe">Wer sich mit so einer Adresse anmeldet, ist automatisch bestätigt.</span>
        </div>
      </div>
      <label className="reihe" style={{ gap: 8 }}>
        <input type="checkbox" name="offiziell" id="s-offiziell" defaultChecked={w.offiziell} />
        <span>Offizielle Schule (Logo, Akzentfarbe, Schul-Admin, Subdomain)</span>
      </label>
      <Meldung e={e} />
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          Speichern
        </button>
      </div>
    </form>
  );
}

export function SchulAdminFormular({ id }: { id: number }) {
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(schulAdminEinladen.bind(null, id) as Aktion, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="schul-admin">
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        <div className="feld" style={{ flex: "1 1 260px" }}>
          <label htmlFor="sa-person">Benutzername, Nummer (#1042) oder E-Mail</label>
          <input className="eingabe" id="sa-person" name="person" required minLength={2} maxLength={200} autoComplete="off" />
        </div>
        <button className="knopf" type="submit" disabled={laeuft}>
          Schul-Admin einladen
        </button>
      </div>
      <span className="hilfe">
        Gibt es die Person schon, wird sie sofort Schul-Admin. Sonst gibt es einen Einladungslink als Lehrkraft – nach der Registrierung hier nochmal eintragen.
      </span>
      <Meldung e={e} />
    </form>
  );
}

/** „Schule kontaktieren“: Vorlage zeigen, als Mail öffnen oder kopieren – verschickt nichts selbst */
export function KontaktVorlage({ betreff, text }: { betreff: string; text: string }) {
  const [offen, setOffen] = useState(false);
  const mailto = `mailto:?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        <button type="button" className="knopf" onClick={() => setOffen(!offen)} aria-expanded={offen}>
          Schule kontaktieren
        </button>
      </div>
      {offen && (
        <div className="stapel kontakt-vorlage" style={{ gap: 8 }}>
          <div className="feld">
            <label htmlFor="kontakt-betreff">Betreff</label>
            <input className="eingabe" id="kontakt-betreff" readOnly value={betreff} />
          </div>
          <div className="feld">
            <label htmlFor="kontakt-text">Text</label>
            <textarea className="eingabe" id="kontakt-text" readOnly value={text} rows={16} />
          </div>
          <div className="reihe" style={{ gap: 8 }}>
            <a className="knopf" href={mailto}>
              Im Mailprogramm öffnen
            </a>
            <KopierKnopf text={`${betreff}\n\n${text}`} klein={false} beschriftung="Text kopieren" />
          </div>
          <span className="hilfe">Nur Zahlen, keine Namen. Prepped verschickt hier nichts – die Mail schickst du selbst.</span>
        </div>
      )}
    </div>
  );
}

/** Schulverzeichnis von Statistik Austria holen (mit Trockenlauf) */
export function VerzeichnisFormular({ haupt = false }: { haupt?: boolean }) {
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(verzeichnisAktualisieren, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="verzeichnis">
      <div className="reihe" style={{ gap: 12, alignItems: "center" }}>
        <button className={haupt ? "knopf lime" : "knopf"} type="submit" disabled={laeuft}>
          {laeuft ? "Wird geholt …" : "Verzeichnis aktualisieren"}
        </button>
        <label className="reihe" style={{ gap: 6 }}>
          <input type="checkbox" name="trocken" value="1" /> nur nachsehen (Trockenlauf)
        </label>
      </div>
      <span className="hilfe">
        AHS, BHS und Mittelschulen aus „Schulen in Österreich“ von Statistik Austria (CC BY 4.0). Neue Schulen kommen dazu, fehlende werden als
        aufgelassen markiert – gelöscht wird nichts.
      </span>
      <Meldung e={e} />
    </form>
  );
}

/** Adressen aus dem BEV-Adressregister ergänzen (im Hintergrund) */
export function AdressenFormular() {
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(adressenErgaenzen, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="adressen">
      <div className="reihe" style={{ gap: 12, alignItems: "center" }}>
        <button className="knopf" type="submit" disabled={laeuft}>
          {laeuft ? "Wird gestartet …" : "Adressen ergänzen"}
        </button>
        <label className="reihe" style={{ gap: 6 }}>
          <input type="checkbox" name="trocken" value="1" /> nur nachsehen (Trockenlauf)
        </label>
      </div>
      <span className="hilfe">
        Straße, Hausnummer und PLZ aus dem Österreichischen Adressregister des BEV (CC BY 4.0): die nächste Adresse beim Punkt der Schule in derselben
        Gemeinde. Von Hand eingetragene Adressen bleiben. Neue Stichtage gibt es im April und Oktober.
      </span>
      <Meldung e={e} />
    </form>
  );
}

/** Schalter: Registrieren ohne Code */
export function OffeneRegistrierungFormular({ an }: { an: boolean }) {
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(offeneRegistrierungSpeichern, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="offene-registrierung">
      <h2>Registrieren ohne Code</h2>
      <label className="reihe" style={{ gap: 8 }}>
        <input type="checkbox" name="offen" value="1" defaultChecked={an} /> Jede:r darf sich registrieren, auch ohne Code (Schule frei wählbar)
      </label>
      <span className="hilfe">Aus: wie früher nur mit Einladung, Klassen-Code oder dem allgemeinen Code. Bot-Schutz und Mail-Bestätigung gelten immer.</span>
      <div>
        <button className="knopf" type="submit" disabled={laeuft}>
          Speichern
        </button>
      </div>
      <Meldung e={e} />
    </form>
  );
}

/** Etappe 3: KI-Monatsbudget der Schule (leer = keins) */
export function KiBudgetFormular({ id, wert }: { id: number; wert: number | null }) {
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(kiBudgetSpeichern.bind(null, id) as Aktion, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="ki-budget">
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        <div className="feld">
          <label htmlFor="s-ki-budget">KI-Budget der Schule pro Monat ($)</label>
          <input className="eingabe mono" id="s-ki-budget" name="kiBudgetDollar" type="number" min={0} max={1000000} step={0.01} defaultValue={wert ?? ""} placeholder="keins" style={{ width: 160 }} />
        </div>
        <button className="knopf" type="submit" disabled={laeuft}>
          Speichern
        </button>
      </div>
      <span className="hilfe">Leer = kein eigenes Budget. Ist es aufgebraucht, bremst die KI für Personen dieser Schule bis zum nächsten Monat.</span>
      <Meldung e={e} />
    </form>
  );
}
