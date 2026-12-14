"use client";
import { useGrosseAktion } from "@/components/GrosseAktion";
import Auswahl from "@/components/Auswahl";
import { useActionState, useState } from "react";
import KopierKnopf from "../einladungen/KopierKnopf";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { kiBudgetSpeichern, offeneRegistrierungSpeichern, schulAdminEinladen, schuleAnlegen, schuleBearbeiten, schwelleSpeichern, verzeichnisAktualisieren, adressenErgaenzen, type SchulErgebnis } from "./aktionen";

type Aktion = (v: SchulErgebnis | null, f: FormData) => Promise<SchulErgebnis>;

function Meldung({ e }: { e: SchulErgebnis | null }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  if (!e) return null;
  return (
    <div className={`meldung ${e.ok ? "ok" : "fehler"} stapel`} role="status" style={{ gap: 8 }}>
      <span>{m(e.text)}</span>
      {e.link && (
        <span className="reihe" style={{ gap: 8 }}>
          <code className="link-kasten">{e.link}</code>
          <KopierKnopf text={e.link} />
        </span>
      )}
      {e.code && (
        <span className="reihe" style={{ gap: 8 }}>
          <span>{t.code}</span>
          <code className="link-kasten">{e.code}</code>
          <KopierKnopf text={e.code} beschriftung={t.codeKopieren} />
        </span>
      )}
    </div>
  );
}

/** Schwelle für den Hinweis „über der Schwelle“ */
export function SchwelleFormular({ wert, tage }: { wert: number; tage: number }) {
  const t = TEXTE[useSprache()];
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(schwelleSpeichern, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="schwelle">
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        <div className="feld">
          <label htmlFor="schwelle-wert">{t.schwelleLabel(tage)}</label>
          <input className="eingabe" id="schwelle-wert" name="schwelle" type="number" min={1} max={100000} defaultValue={wert} style={{ width: 120 }} />
        </div>
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.speichern}
        </button>
      </div>
      <span className="hilfe">{t.schwelleHilfe}</span>
      <Meldung e={e} />
    </form>
  );
}

const BUNDESLAENDER = ["Burgenland", "Kärnten", "Niederösterreich", "Oberösterreich", "Salzburg", "Steiermark", "Tirol", "Vorarlberg", "Wien"];
const SCHULTYPEN = ["AHS", "BHS", "MS", "PTS", "BMS", "Berufsschule", "Privatschule", "Sonstige"];

type Grund = { name: string; ort: string; plz: string; strasse?: string; bundesland: string; schultyp: string };

function GrundFelder({ w }: { w: Grund }) {
  const t = TEXTE[useSprache()];
  return (
    <div className="formular-raster">
      <div className="feld">
        <label htmlFor="s-name">{t.name}</label>
        <input className="eingabe" id="s-name" name="name" defaultValue={w.name} required minLength={2} maxLength={200} />
      </div>
      <div className="feld">
        <label htmlFor="s-ort">{t.ort}</label>
        <input className="eingabe" id="s-ort" name="ort" defaultValue={w.ort} maxLength={120} />
      </div>
      <div className="feld">
        <label htmlFor="s-plz">{t.plz}</label>
        <input className="eingabe" id="s-plz" name="plz" defaultValue={w.plz} inputMode="numeric" pattern="\d{4}" maxLength={4} />
      </div>
      <div className="feld">
        <label htmlFor="s-strasse">{t.strasse}</label>
        <input className="eingabe" id="s-strasse" name="strasse" defaultValue={w.strasse ?? ""} maxLength={160} placeholder={t.strasseBsp} />
      </div>
      <div className="feld">
        <label htmlFor="s-bundesland">{t.bundesland}</label>
        <Auswahl className="eingabe" id="s-bundesland" name="bundesland" defaultValue={w.bundesland}>
          <option value="">{t.offen}</option>
          {[...new Set([...BUNDESLAENDER, w.bundesland].filter(Boolean))].map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Auswahl>
      </div>
      <div className="feld">
        <label htmlFor="s-schultyp">{t.schultyp}</label>
        <input className="eingabe" id="s-schultyp" name="schultyp" defaultValue={w.schultyp} list="schultypen" maxLength={40} />
        <datalist id="schultypen">
          {SCHULTYPEN.map((typ) => (
            <option key={typ} value={typ} />
          ))}
        </datalist>
      </div>
    </div>
  );
}

/** Neue Schule (nicht im Verzeichnis, z. B. Privatschule) */
export function NeueSchuleFormular({ vorgabe, anfrage }: { vorgabe: Grund; anfrage: number }) {
  const t = TEXTE[useSprache()];
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(schuleAnlegen, null);
  return (
    <form action={aktion} className="panel stapel">
      <h2>{t.neuTitel}</h2>
      <p className="leise klein">{t.neuText}</p>
      <GrundFelder w={vorgabe} />
      {anfrage > 0 && <input type="hidden" name="anfrage" value={anfrage} />}
      <Meldung e={e} />
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.anlegen}
        </button>
      </div>
    </form>
  );
}

type Bearbeiten = Grund & { status: string; offiziell: boolean; subdomain: string; mailDomains: string };

export function SchuleFormular({ id, w, status }: { id: number; w: Bearbeiten; status: { wert: string; text: string }[] }) {
  const t = TEXTE[useSprache()];
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(schuleBearbeiten.bind(null, id) as Aktion, null);
  return (
    <form action={aktion} className="panel stapel" id="bearbeiten">
      <h2>{t.angaben}</h2>
      <GrundFelder w={w} />
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="s-status">{t.spalte.status}</label>
          <Auswahl className="eingabe" id="s-status" name="status" defaultValue={w.status}>
            {status.map((s) => (
              <option key={s.wert} value={s.wert}>
                {s.text}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="s-subdomain">{t.subdomain}</label>
          <input
            className="eingabe mono"
            id="s-subdomain"
            name="subdomain"
            defaultValue={w.subdomain}
            maxLength={63}
            placeholder={t.subdomainBsp}
            autoComplete="off"
          />
          <span className="hilfe">{t.subdomainHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="s-domains">{t.domains}</label>
          <input className="eingabe mono" id="s-domains" name="mailDomains" defaultValue={w.mailDomains} placeholder="schule.at, schueler.schule.at" maxLength={1000} />
          <span className="hilfe">{t.domainsHilfe}</span>
        </div>
      </div>
      <label className="reihe" style={{ gap: 8 }}>
        <input type="checkbox" name="offiziell" id="s-offiziell" defaultChecked={w.offiziell} />
        <span>{t.offiziell}</span>
      </label>
      <Meldung e={e} />
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.speichern}
        </button>
      </div>
    </form>
  );
}

export function SchulAdminFormular({ id }: { id: number }) {
  const t = TEXTE[useSprache()];
  // Schul-Admin machen = große Aktion (Pflicht-2FA, lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(async (v, f) => (await bestaetigt(() => schulAdminEinladen(id, v, f))) ?? v, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="schul-admin">
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        <div className="feld" style={{ flex: "1 1 260px" }}>
          <label htmlFor="sa-person">{t.saPerson}</label>
          <input className="eingabe" id="sa-person" name="person" required minLength={2} maxLength={200} autoComplete="off" />
        </div>
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.saEinladen}
        </button>
      </div>
      <span className="hilfe">{t.saHilfe}</span>
      <Meldung e={e} />
    </form>
  );
}

/** „Schule kontaktieren“: Vorlage zeigen, als Mail öffnen oder kopieren – verschickt nichts selbst */
export function KontaktVorlage({ betreff, text }: { betreff: string; text: string }) {
  const t = TEXTE[useSprache()];
  const [offen, setOffen] = useState(false);
  const mailto = `mailto:?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        <button type="button" className="knopf" onClick={() => setOffen(!offen)} aria-expanded={offen}>
          {t.kontaktieren}
        </button>
      </div>
      {offen && (
        <div className="stapel kontakt-vorlage" style={{ gap: 8 }}>
          <div className="feld">
            <label htmlFor="kontakt-betreff">{t.betreff}</label>
            <input className="eingabe" id="kontakt-betreff" readOnly value={betreff} />
          </div>
          <div className="feld">
            <label htmlFor="kontakt-text">{t.text}</label>
            <textarea className="eingabe" id="kontakt-text" readOnly value={text} rows={16} />
          </div>
          <div className="reihe" style={{ gap: 8 }}>
            <a className="knopf" href={mailto}>
              {t.mailprogramm}
            </a>
            <KopierKnopf text={`${betreff}\n\n${text}`} klein={false} beschriftung={t.textKopieren} />
          </div>
          <span className="hilfe">{t.kontaktHilfe}</span>
        </div>
      )}
    </div>
  );
}

/** Schulverzeichnis von Statistik Austria holen (mit Trockenlauf) */
export function VerzeichnisFormular({ haupt = false }: { haupt?: boolean }) {
  const t = TEXTE[useSprache()];
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(verzeichnisAktualisieren, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="verzeichnis">
      <div className="reihe" style={{ gap: 12, alignItems: "center" }}>
        <button className={haupt ? "knopf lime" : "knopf"} type="submit" disabled={laeuft}>
          {laeuft ? t.wirdGeholt : t.verzeichnisKnopf}
        </button>
        <label className="reihe" style={{ gap: 6 }}>
          <input type="checkbox" name="trocken" value="1" /> {t.trocken}
        </label>
      </div>
      <span className="hilfe">{t.verzeichnisHilfe}</span>
      <Meldung e={e} />
    </form>
  );
}

/** Adressen aus dem BEV-Adressregister ergänzen (im Hintergrund) */
export function AdressenFormular() {
  const t = TEXTE[useSprache()];
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(adressenErgaenzen, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="adressen">
      <div className="reihe" style={{ gap: 12, alignItems: "center" }}>
        <button className="knopf" type="submit" disabled={laeuft}>
          {laeuft ? t.wirdGestartet : t.adressenKnopf}
        </button>
        <label className="reihe" style={{ gap: 6 }}>
          <input type="checkbox" name="trocken" value="1" /> {t.trocken}
        </label>
      </div>
      <span className="hilfe">{t.adressenHilfe}</span>
      <Meldung e={e} />
    </form>
  );
}

/** Schalter: Registrieren ohne Code */
export function OffeneRegistrierungFormular({ an }: { an: boolean }) {
  const t = TEXTE[useSprache()];
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(offeneRegistrierungSpeichern, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="offene-registrierung">
      <h2>{t.ohneCode}</h2>
      <label className="reihe" style={{ gap: 8 }}>
        <input type="checkbox" name="offen" value="1" defaultChecked={an} /> {t.ohneCodeLabel}
      </label>
      <span className="hilfe">{t.ohneCodeHilfe}</span>
      <div>
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.speichern}
        </button>
      </div>
      <Meldung e={e} />
    </form>
  );
}

/** Etappe 3: KI-Monatsbudget der Schule (leer = keins) */
export function KiBudgetFormular({ id, wert }: { id: number; wert: number | null }) {
  const t = TEXTE[useSprache()];
  const [e, aktion, laeuft] = useActionState<SchulErgebnis | null, FormData>(kiBudgetSpeichern.bind(null, id) as Aktion, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 8 }} id="ki-budget">
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        <div className="feld">
          <label htmlFor="s-ki-budget">{t.budget}</label>
          <input className="eingabe mono" id="s-ki-budget" name="kiBudgetDollar" type="number" min={0} max={1000000} step={0.01} defaultValue={wert ?? ""} placeholder={t.keins} style={{ width: 160 }} />
        </div>
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.speichern}
        </button>
      </div>
      <span className="hilfe">{t.budgetHilfe}</span>
      <Meldung e={e} />
    </form>
  );
}
