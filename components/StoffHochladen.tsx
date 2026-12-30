"use client";
import Auswahl from "@/components/Auswahl";
import { STUFEN } from "@/lib/stufen";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { verkleinern } from "@/lib/browser/bild";
import { hochladen } from "@/app/unterricht/stoff/MaterialHochladen";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { umfrageAnfragen } from "@/components/umfrage/umfrage-client";
import { funktionGenutzt } from "@/lib/browser/nutzung";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { SPRACHEN } from "@/lib/sprache";
import { ersterNaechsterMonat } from "@/lib/zeit";
import { STOFF_TEXTE } from "./StoffTexte";

/**
 * Gemeinsame Bausteine für „Stoff hochladen → die KI macht Themen daraus“: Admin (/admin/hochladen), Lehrkraft
 * (/unterricht/stoff/hochladen) und – Etappe 4 – Schüler in einer Gruppe (/gruppen/[id]/hochladen, Prop gruppeId). Die Server-Aktionen kommen als Props, damit jede Seite ihre eigenen (mit eigener Rechteprüfung) nutzt.
 */

export type Antwort = { ok: boolean; text: string };
export type StartDaten = {
  fach: string;
  stufe?: number | null;
  kursId?: number | null;
  pruefungId: number | null;
  wofuer: string;
  hinweis: string;
  materialIds: number[];
  /** eingefügter Stoff als Text (der Server macht daraus eine .txt-Datei im Stapel); "" = keiner */
  text?: string;
  /** true = ohne Rückfragen gleich bauen; false = zuerst mit der KI klären */
  gleich: boolean;
  /** Selbst bauen: Ziel Lerngruppe (sonst „fach“ = nur für mich) */
  gruppeId?: number | null;
  /** Selbst bauen: gleich eine eigene Prüfung anlegen (nur mit Fach) */
  pruefungNeu?: { art: string; datum: string; zeit: string } | null;
};
export type StartAktion = (daten: StartDaten) => Promise<Antwort>;
export type EntscheidenAktion = (id: number, uebernehmen: boolean) => Promise<Antwort>;
export type ThemaAktion = (id: number, themaId: string, was: "freigeben" | "verwerfen" | "nochmal", opt?: { kursId?: number | null; hinweis?: string }) => Promise<Antwort>;
export type ChatAktion = (id: number, was: "antworten" | "bauen" | "abbrechen", text?: string) => Promise<Antwort>;
export type ChatNachrichtAnzeige = { von: "ki" | "ich"; text: string; fragen?: string[] };
export type SchaetzungAktion = (dateien: { groesse: number; typ: string }[]) => Promise<{ vonMikro: number; bisMikro: number }>;

import { dollarText } from "@/lib/dollar-text";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type Fach = { slug: string; name: string };

/**
 * Etappe 3: Grenzen des Stapels laut Plan (lib/stoff-bau.ts stapelGrenzen) für die Anzeige. plus = diese Funktion ist
 * Plus (Abzeichen), mehrSeiten/nochmal = die Person darf sie gerade.
 */
export type StapelAnzeige = {
  maxDateien: number;
  proMonat: number;
  diesenMonat: number;
  mehrSeiten: boolean;
  nochmal: boolean;
  plus: { mehrSeiten: boolean; nochmal: boolean };
  plusTitel: string;
};
const UNBEGRENZT = 100_000;
type Pruefung = { id: number; fach: string; text: string };
export type KursWahl = { id: number; name: string; fach: string };
/** eingefügter Text: so viele Zeichen höchstens bzw. mindestens (wie lib/material.ts EINGEFUEGT_MAX/_MIN) */
const TEXT_MAX = 100_000;
const TEXT_MIN = 20;
type Datei = { name: string; prozent: number; groesse: number; typ: string; id?: number; fehler?: string };


/**
 * Formular: Fach (oder „KI erkennt das Fach“), Stufe (Admin) bzw. Kurs (Lehrkraft), wofür, Dateien, Hinweis → „Mach daraus Stoff“.
 * Gruppe (gruppeId): ohne Fach, Stufe, Kurs und Prüfung – nur Dateien, „wofür“ und Hinweis; Fotos werden immer im Browser
 * neu gespeichert (ohne Standort- und Kamera-Daten).
 * Selbst bauen (selbst, /hochladen): statt Fach/Stufe/Prüfung nur „Wofür baust du?“ – „KI erkennt das Fach“ (Vorgabe), ein Fach
 * (beides nur für mich) oder eine eigene Lerngruppe –, „Wofür?“ als Text und freiwillig eine eigene Prüfung (Art, Datum, Uhrzeit). Hochladen mit ?selbst=1.
 */
export function HochladenFormular({
  faecher,
  pruefungen,
  accept,
  maxMb,
  aus,
  startFach,
  kurse,
  starten: startAktion,
  schaetzen,
  grenzen,
  gruppeId,
  selbst,
}: {
  faecher: Fach[];
  pruefungen: Pruefung[];
  accept: string;
  maxMb: number;
  aus: boolean;
  startFach?: string;
  /** nur Lehrkraft: ihre Kurse (dann ohne „Für welche Klasse?“) */
  kurse?: KursWahl[];
  starten: StartAktion;
  /** grobe Kostenschätzung (ohne: keine Anzeige) */
  schaetzen?: SchaetzungAktion;
  /** Etappe 3: Grenzen laut Plan (ohne Angabe: keine Anzeige) */
  grenzen?: StapelAnzeige;
  /** Etappe 4: Schüler-Upload in dieser Gruppe */
  gruppeId?: number;
  /** Selbst bauen: eigene Lerngruppen und Prüfungs-Arten (Fächer kommen über „faecher“) */
  selbst?: { gruppen: { id: number; name: string }[]; arten: readonly string[] };
}) {
  const router = useRouter();
  const eingabe = useRef<HTMLInputElement>(null);
  const sprache = useSprache();
  const t = STOFF_TEXTE[sprache];
  const m = useMeldung();
  const lehrkraft = Boolean(kurse);
  const [fach, setFach] = useState(faecher.some((f) => f.slug === startFach) ? startFach! : "");
  const [stufe, setStufe] = useState("");
  const [kurs, setKurs] = useState("");
  const [pruefung, setPruefung] = useState("");
  const [wofuer, setWofuer] = useState("");
  const [hinweis, setHinweis] = useState("");
  const [text, setText] = useState("");
  const [erlaubt, setErlaubt] = useState(false);
  const [gleich, setGleich] = useState(false);
  const [dateien, setDateien] = useState<Datei[]>([]);
  // Selbst bauen: Ziel „f:<fach>“ oder „g:<gruppe>“, optional eigene Prüfung
  // „ki“ (Vorgabe) = nur für mich, die KI erkennt das Fach – niemand muss vorher ein Fach haben oder wissen
  const [ziel, setZiel] = useState(selbst && faecher.some((f) => f.slug === startFach) ? `f:${startFach}` : "ki");
  const [mitPruefung, setMitPruefung] = useState(false);
  const [art, setArt] = useState(selbst?.arten[0] ?? "");
  const [datum, setDatum] = useState("");
  const [zeit, setZeit] = useState("");
  const zielFach = ziel.startsWith("f:") ? ziel.slice(2) : "";
  const zielGruppe = ziel.startsWith("g:") ? Number(ziel.slice(2)) : null;
  const schueler = Boolean(gruppeId || selbst);
  const [laedt, setLaedt] = useState(false);
  const [ergebnis, setErgebnis] = useState<Antwort | null>(null);
  const [schaetzung, setSchaetzung] = useState<{ vonMikro: number; bisMikro: number } | null>(null);
  const [startet, uebergang] = useTransition();
  const passende = fach ? pruefungen.filter((p) => p.fach === fach) : pruefungen;
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));

  const fertige = dateien.filter((d) => d.id);
  const ids = fertige.map((d) => d.id!);
  const textLaenge = text.trim().length;
  const mitText = textLaenge >= TEXT_MIN;
  // der eingefügte Text zählt wie eine Datei (Grenzen, Kostenschätzung)
  const anzahl = ids.length + (mitText ? 1 : 0);
  const monatVoll = Boolean(grenzen && grenzen.proMonat < UNBEGRENZT && grenzen.diesenMonat >= grenzen.proMonat);
  const zuVieleDateien = Boolean(grenzen && anzahl > grenzen.maxDateien);
  const textBytes = mitText ? new TextEncoder().encode(text.trim()).length : 0;
  const nutzlast = JSON.stringify([
    ...fertige.map((d) => ({ groesse: d.groesse, typ: d.typ })),
    ...(mitText ? [{ groesse: Math.ceil(textBytes / 2000) * 2000, typ: "text/plain" }] : []),
  ]);

  // Grobe Kostenschätzung, sobald sich die fertigen Dateien ändern
  useEffect(() => {
    const liste = JSON.parse(nutzlast) as { groesse: number; typ: string }[];
    if (!liste.length || !schaetzen) return;
    let aktuell = true;
    schaetzen(liste)
      .then((s) => aktuell && setSchaetzung(s))
      .catch(() => aktuell && setSchaetzung(null));
    return () => {
      aktuell = false;
    };
  }, [nutzlast, schaetzen]);

  async function dazu(liste: FileList | null) {
    if (!liste?.length) return;
    setLaedt(true);
    let index = dateien.length - 1;
    for (const roh of [...liste]) {
      const datei = await verkleinern(roh, { immer: schueler });
      index++;
      const hier = index;
      setDateien((d) => [...d, { name: datei.name, prozent: 0, groesse: datei.size, typ: datei.type }]);
      const setzen = (x: Partial<Datei>) => setDateien((d) => d.map((y, j) => (j === hier ? { ...y, ...x } : y)));
      if (datei.size > maxMb * 1024 * 1024) {
        setzen({ fehler: t.zuGross(maxMb) });
        continue;
      }
      const p = new URLSearchParams({ name: datei.name, urheberrecht: "1", ...(gruppeId ? { gruppe: String(gruppeId) } : selbst ? { selbst: "1" } : {}) });
      const r = await hochladen(datei, `/api/material/hochladen?${p}`, (prozent) => setzen({ prozent }));
      setzen({ prozent: 100, id: r.ok ? r.id : undefined, fehler: r.ok ? undefined : r.text });
    }
    setLaedt(false);
    if (eingabe.current) eingabe.current.value = "";
  }

  return (
    <form
      className="panel stapel"
      onSubmit={(e) => {
        e.preventDefault();
        uebergang(async () => {
          const r = selbst
            ? await startAktion({
                fach: zielFach,
                gruppeId: zielGruppe,
                pruefungId: null,
                pruefungNeu: zielFach && mitPruefung ? { art, datum, zeit } : null,
                wofuer,
                hinweis,
                materialIds: ids,
                text: mitText ? text : "",
                gleich,
              })
            : await startAktion({
                fach,
                ...(lehrkraft ? { kursId: kurs ? Number(kurs) : null } : { stufe: stufe ? Number(stufe) : null }),
                pruefungId: pruefung ? Number(pruefung) : null,
                wofuer,
                hinweis,
                materialIds: ids,
                text: mitText ? text : "",
                gleich,
              });
          setErgebnis(r);
          if (r.ok) {
            funktionGenutzt("hochladen");
            setDateien([]);
            setText("");
            setHinweis("");
            setSchaetzung(null);
            setMitPruefung(false);
            router.refresh();
          }
        });
      }}
    >
      <div className="formular-raster">
        {selbst && (
          <div className="feld">
            <label htmlFor="h-ziel">{t.wohin}</label>
            <Auswahl id="h-ziel" className="eingabe" value={ziel} onChange={(e) => setZiel(e.target.value)}>
              <option value="ki">{t.wohinKi}</option>
              <optgroup label={t.nurFuerMich}>
                {faecher.map((f) => (
                  <option key={f.slug} value={`f:${f.slug}`}>
                    {f.name}
                  </option>
                ))}
              </optgroup>
              {selbst.gruppen.length > 0 && (
                <optgroup label={t.lerngruppen}>
                  {selbst.gruppen.map((g) => (
                    <option key={g.id} value={`g:${g.id}`}>
                      {g.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </Auswahl>
            <p className="leise klein" data-test="sichtbar-vorher">{zielGruppe ? t.vorherGruppe : t.vorherIch}</p>
          </div>
        )}
        {!gruppeId && !selbst && (
          <>
        <div className="feld">
          <label htmlFor="h-fach">{t.fach}</label>
          <Auswahl id="h-fach" className="eingabe" value={fach} onChange={(e) => (setFach(e.target.value), setPruefung(""), setKurs(""))}>
            <option value="">{t.kiErkenntFach}</option>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
          </Auswahl>
        </div>
        {kurse ? (
          <div className="feld">
            <label htmlFor="h-kurs">
              {t.welcherKurs} <span className="leise">{t.optional}</span>
            </label>
            <Auswahl id="h-kurs" className="eingabe" value={kurs} onChange={(e) => setKurs(e.target.value)}>
              <option value="">{t.keinKurs}</option>
              {kurse
                .filter((k) => !fach || k.fach === fach)
                .map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
            </Auswahl>
          </div>
        ) : (
          <div className="feld">
            <label htmlFor="h-stufe">{t.welcheKlasse}</label>
            <Auswahl id="h-stufe" className="eingabe" value={stufe} onChange={(e) => setStufe(e.target.value)}>
              <option value="">{t.alleKlassen}</option>
              {STUFEN.map((s) => (
                <option key={s} value={s}>
                  {t.stufe(s)}
                </option>
              ))}
            </Auswahl>
          </div>
        )}
        <div className="feld">
          <label htmlFor="h-pruefung">
            {t.wofuer} <span className="leise">{t.optional}</span>
          </label>
          <Auswahl id="h-pruefung" className="eingabe" value={pruefung} onChange={(e) => setPruefung(e.target.value)}>
            <option value="">{t.keinePruefung}</option>
            {passende.map((p) => (
              <option key={p.id} value={p.id}>
                {t.fuerPruefung(p.text)}
                {!fach && fachName.get(p.fach) && !p.text.includes(fachName.get(p.fach)!) ? ` (${fachName.get(p.fach)})` : ""}
              </option>
            ))}
          </Auswahl>
        </div>
          </>
        )}
      </div>
      <label className="haken klein">
        <input type="checkbox" checked={erlaubt} onChange={(e) => setErlaubt(e.target.checked)} />
        <span>
          {schueler
            ? t.eigeneUnterlagen
            : t.darfVerwenden}
        </span>
      </label>
      <div className="feld">
        <label htmlFor="h-dateien">{schueler ? t.dateiartenGruppe : t.dateiarten}</label>
        {/* Eigener Knopf statt „Choose Files / No file chosen“ des Browsers; das Feld bleibt (unsichtbar) für Tastatur und Tests */}
        <div className="datei-wahl">
          <input ref={eingabe} id="h-dateien" className="sr-only" type="file" multiple accept={accept} disabled={!erlaubt || laedt || aus} onChange={(e) => dazu(e.target.files)} />
          <label htmlFor="h-dateien" className="knopf hell klein" aria-hidden>
            {t.dateienWaehlen}
          </label>
          <span className="leise klein">{dateien.length ? t.gewaehlt(dateien.length) : t.keineDatei}</span>
        </div>
      </div>
      {dateien.length > 0 && (
        <ul className="einfach-liste klein bau-dateien">
          {dateien.map((d, i) => (
            <li key={i}>
              {d.name}: {d.fehler ? <span className="fehler-text">{m(d.fehler)}<KiZustimmenLink text={d.fehler} /></span> : d.id ? "✓" : `${d.prozent} %`}
            </li>
          ))}
        </ul>
      )}
      {/* Weniger Text auf einen Blick: Text einfügen und alles Optionale aufklappbar (Copy-Audit 20.12.) */}
      <details className="bau-mehr" open={text.length > 0 || undefined}>
        <summary className="klein">{t.textEinfuegen}</summary>
        <div className="feld">
          <label htmlFor="h-text" className="sr-only">
            {t.textEinfuegen} <span className="leise">{t.textOptional}</span>
          </label>
          <textarea
            id="h-text"
            className="eingabe"
            rows={8}
            maxLength={TEXT_MAX}
            value={text}
            disabled={aus}
            placeholder={t.textPlatzhalter}
            onChange={(e) => setText(e.target.value)}
          />
          {textLaenge > 0 && (
            <p className="hilfe">
              {textLaenge < TEXT_MIN
                ? t.zuKurz(TEXT_MIN)
                : t.zeichen(textLaenge.toLocaleString(SPRACHEN[sprache].intl))}
              {mitText && !erlaubt && t.bestaetigen}
            </p>
          )}
        </div>
      </details>
      <details className="bau-mehr mehr-optionen">
        <summary className="klein">{t.mehrOptionen}</summary>
        <div className="stapel" style={{ gap: 12, marginTop: 8 }}>
          <div className="feld">
            <label htmlFor="h-wofuer">
              {selbst ? t.wofuerText : gruppeId ? t.wofuer : t.alsText} <span className="leise">{t.optional}</span>
            </label>
            <input id="h-wofuer" className="eingabe" value={wofuer} maxLength={120} placeholder={t.wofuerPlatzhalter} onChange={(e) => setWofuer(e.target.value)} />
          </div>
          {selbst && (
            <div className="stapel" style={{ gap: 8 }}>
              <label className="haken klein">
                <input id="h-mit-pruefung" type="checkbox" checked={mitPruefung} disabled={!zielFach} onChange={(e) => setMitPruefung(e.target.checked)} />
                <span>
                  {t.pruefungDazu} <span className="leise">{zielFach ? t.optional : t.pruefungNurFach}</span>
                </span>
              </label>
              {mitPruefung && zielFach && (
                <div className="formular-raster">
                  <div className="feld">
                    <label htmlFor="h-p-art">{t.pruefungArt}</label>
                    <Auswahl id="h-p-art" className="eingabe" value={art} onChange={(e) => setArt(e.target.value)}>
                      {selbst.arten.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </Auswahl>
                  </div>
                  <div className="feld">
                    <label htmlFor="h-p-datum">{t.pruefungDatum}</label>
                    <input id="h-p-datum" className="eingabe" type="date" value={datum} onChange={(e) => setDatum(e.target.value)} required />
                  </div>
                  <div className="feld">
                    <label htmlFor="h-p-zeit">
                      {t.pruefungZeit} <span className="leise">{t.optional}</span>
                    </label>
                    <input id="h-p-zeit" className="eingabe" type="time" value={zeit} onChange={(e) => setZeit(e.target.value)} />
                  </div>
                </div>
              )}
            </div>
          )}
          <div className="feld">
            <label htmlFor="h-hinweis">
              {t.hinweisKi} <span className="leise">{t.optional}</span>
            </label>
            <textarea id="h-hinweis" className="eingabe" rows={2} maxLength={1000} value={hinweis} placeholder={t.hinweisPlatzhalter} onChange={(e) => setHinweis(e.target.value)} />
          </div>
          <label className="haken klein">
            <input id="h-gleich" type="checkbox" checked={gleich} onChange={(e) => setGleich(e.target.checked)} />
            <span>
              {t.gleich} <span className="leise">{t.gleichErklaerung}</span>
            </span>
          </label>
          {grenzen && <StapelGrenzenZeile g={grenzen} />}
        </div>
      </details>
      {anzahl > 0 && schaetzung && (
        <p className="bau-schaetzung leise klein">
          {t.schaetzung}{" "}
          {schaetzung.vonMikro === schaetzung.bisMikro ? dollarText(schaetzung.vonMikro) : `${dollarText(schaetzung.vonMikro).replace(" $", "")} ${t.bis} ${dollarText(schaetzung.bisMikro)}`}
          {t.schaetzungRest}
        </p>
      )}
      {zuVieleDateien && grenzen && (
        <p className="meldung fehler klein">
          {t.zuViele(grenzen.maxDateien, mitText, anzahl - grenzen.maxDateien)}
        </p>
      )}
      {monatVoll && grenzen && (
        <p className="meldung fehler klein" data-stapel-voll="">
          {t.monatVoll(grenzen.diesenMonat, grenzen.proMonat, ersterNaechsterMonat(SPRACHEN[sprache].intl))}
        </p>
      )}
      {selbst && !ziel && anzahl > 0 && <p className="leise klein">{t.wohinFehlt}</p>}
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{m(ergebnis.text)}{!ergebnis.ok && <KiZustimmenLink text={ergebnis.text} />}</p>}
      <div className="reihe">
        <button
          className="knopf"
          type="submit"
          disabled={aus || laedt || startet || anzahl === 0 || (mitText && !erlaubt) || monatVoll || zuVieleDateien || (selbst && !ziel) || (selbst && mitPruefung && Boolean(zielFach) && !datum)}
        >
          {startet ? t.startet : selbst ? t.machLernseiten : t.machStoff}
        </button>
        {anzahl > 0 && (
          <span className="leise klein">
            {ids.length > 0 && t.dateien(ids.length)}
            {ids.length > 0 && mitText && " + "}
            {mitText && t.text}
            {t.bereit}
          </span>
        )}
      </div>
    </form>
  );
}

/** Etappe 3: „2 von 3 Stapeln diesen Monat · bis zu 10 Dateien · Seiten: Zusammenfassung, Lernkarten, Übungen (Plus) …“ */
function StapelGrenzenZeile({ g }: { g: StapelAnzeige }) {
  const t = STOFF_TEXTE[useSprache()];
  const seite = (name: string) => (
    <span key={name} className={g.mehrSeiten ? undefined : "leise"}>
      {name}
      {g.plus.mehrSeiten && (
        <>
          {" "}
          <PlusAbzeichen titel={g.plusTitel} />
        </>
      )}
    </span>
  );
  return (
    <p className="bau-grenzen leise klein" data-stapel-grenzen="">
      {g.proMonat < UNBEGRENZT && (
        <>
          <b data-stapel-monat="">
            {t.stapelMonat(g.diesenMonat, g.proMonat)}
          </b>
          {" · "}
        </>
      )}
      {g.maxDateien < 100 && t.bisZu(g.maxDateien)}
      {t.seitenArten}
      {seite(t.uebungen)}, {seite(t.probetest)}
      {!g.mehrSeiten && t.nurPlus}
    </p>
  );
}

/** Solange etwas läuft: alle paar Sekunden neu laden, damit der Stand stimmt */
export function NeuLaden() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}

/** Knöpfe für ein Thema im Stapel: Freigeben (Lehrkraft mit Kurs), Verwerfen, Nochmal mit Hinweis */
export function ThemaKnoepfe({
  bauId,
  themaId,
  aktion,
  bereit,
  kurse,
  kursVorauswahl,
  nochmalPlus,
  freigebenText,
  ohneFreigeben,
}: {
  bauId: number;
  themaId: string;
  aktion: ThemaAktion;
  /** alle Seiten des Themas gebaut (oder mit Fehler fertig) */
  bereit: boolean;
  /** nur Lehrkraft: Kurs-Auswahl beim Freigeben */
  kurse?: KursWahl[];
  kursVorauswahl?: number | null;
  /** Etappe 3: „Nochmal mit Hinweis“ ist Plus – titel fürs Abzeichen, frei = darf die Person es */
  nochmalPlus?: { frei: boolean; titel: string | null };
  /** Etappe 4: in der Gruppe „Für die Gruppe freigeben“ */
  freigebenText?: string;
  /** „Nur für mich“: das Thema wird nach dem Bauen von selbst freigegeben – dann gibt es keinen Freigeben-Knopf */
  ohneFreigeben?: boolean;
}) {
  const router = useRouter();
  const [e, setE] = useState<Antwort | null>(null);
  const t = STOFF_TEXTE[useSprache()];
  const m = useMeldung();
  const [kurs, setKurs] = useState(kursVorauswahl ? String(kursVorauswahl) : "");
  const [nochmal, setNochmal] = useState(false);
  const [hinweis, setHinweis] = useState("");
  const [laeuft, uebergang] = useTransition();
  const los = (was: "freigeben" | "verwerfen" | "nochmal") =>
    uebergang(async () => {
      const r = await aktion(bauId, themaId, was, was === "freigeben" && kurse ? { kursId: kurs ? Number(kurs) : null } : was === "nochmal" ? { hinweis } : undefined);
      setE(r);
      if (r.ok && was === "nochmal") {
        setNochmal(false);
        setHinweis("");
      }
      router.refresh();
      // Aktives Feedback (lib/umfragen.ts): nach dem Freigeben vielleicht fragen, ob der KI-Stoff passt (nur Lehrkraft/Admin, entscheidet der Server)
      if (r.ok && was === "freigeben") umfrageAnfragen("ki_freigabe", { bezug: themaId, fach: themaId.split("/")[0] || undefined, verzoegerung: 1200 });
    });

  return (
    <div className="stapel bau-knoepfe">
      {kurse && (
        <div className="feld">
          <label className="klein" htmlFor={`kurs-${bauId}-${themaId}`}>
            {t.kursFreigeben}
          </label>
          <Auswahl id={`kurs-${bauId}-${themaId}`} name="kurs" className="eingabe" value={kurs} onChange={(x) => setKurs(x.target.value)}>
            <option value="">{t.keinemKurs}</option>
            {kurse.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </Auswahl>
        </div>
      )}
      <div className="reihe">
        {!ohneFreigeben && (
          <button type="button" className="knopf klein" disabled={laeuft || !bereit} onClick={() => los("freigeben")}>
            {freigebenText ?? t.freigeben}
          </button>
        )}
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => los("verwerfen")}>
          {t.verwerfen}
        </button>
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft || !bereit || nochmalPlus?.frei === false}
          aria-expanded={nochmal}
          title={nochmalPlus?.frei === false ? t.plusTitel : undefined}
          onClick={() => setNochmal((x) => !x)}
        >
          {t.nochmalHinweis}
          {nochmalPlus?.titel && <PlusAbzeichen titel={nochmalPlus.titel} />}
        </button>
      </div>
      {nochmal && (
        <div className="stapel bau-nochmal">
          <label className="klein" htmlFor={`nochmal-${bauId}-${themaId}`}>
            {t.wasAnders}
          </label>
          <textarea
            id={`nochmal-${bauId}-${themaId}`}
            name="nochmal"
            className="eingabe"
            rows={2}
            maxLength={1000}
            value={hinweis}
            placeholder={t.nochmalPlatzhalter}
            onChange={(x) => setHinweis(x.target.value)}
          />
          <div className="reihe">
            <button type="button" className="knopf klein" disabled={laeuft || !hinweis.trim()} onClick={() => los("nochmal")}>
              {t.nochmalBauen}
            </button>
          </div>
        </div>
      )}
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
    </div>
  );
}

/** Unten in der Stapel-Karte: „Alle freigeben“ und „Alle übrigen verwerfen“ */
export function BauEntscheiden({ id, fertig, aktion, freigebenText }: { id: number; fertig: boolean; aktion: EntscheidenAktion; freigebenText?: string }) {
  const router = useRouter();
  const t = STOFF_TEXTE[useSprache()];
  const m = useMeldung();
  const [e, setE] = useState<Antwort | null>(null);
  const [laeuft, uebergang] = useTransition();
  const los = (uebernehmen: boolean) =>
    uebergang(async () => {
      const r = await aktion(id, uebernehmen);
      setE(r);
      router.refresh();
      // Aktives Feedback (lib/umfragen.ts): nach „Alle freigeben“ vielleicht fragen, ob der KI-Stoff passt
      if (r.ok && uebernehmen) umfrageAnfragen("ki_freigabe", { bezug: `bau:${id}`, verzoegerung: 1200 });
    });
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <div className="reihe">
        {fertig && (
          <button type="button" className="knopf" disabled={laeuft} onClick={() => los(true)}>
            {freigebenText ?? t.alleFreigeben}
          </button>
        )}
        <button
          type="button"
          className="knopf geist"
          disabled={laeuft}
          onClick={() => window.confirm(t.alleVerwerfenFrage) && los(false)}
        >
          {t.alleVerwerfen}
        </button>
      </div>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
    </div>
  );
}

/**
 * Gespräch mit der KI vor dem Bauen (Stapel im Status denkt/klaert): links der Chat, rechts der Vorschlag (am Handy untereinander).
 * Die eigene Nachricht steht sofort da, darunter „Die KI liest und denkt …“, bis die Antwort kommt (NeuLaden).
 */
export function BauChat({
  id,
  status,
  chat,
  darfAntworten,
  hatVorschlag,
  vorschlag,
  aktion,
}: {
  id: number;
  status: string;
  chat: ChatNachrichtAnzeige[];
  darfAntworten: boolean;
  hatVorschlag: boolean;
  /** der Vorschlag, schon fertig gezeichnet (Server-Komponente) */
  vorschlag: ReactNode;
  aktion: ChatAktion;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  // die eigene Nachricht, bis sie vom Server zurückkommt (ab = so viele eigene Nachrichten gab es beim Senden)
  const [wartend, setWartend] = useState<{ text: string; ab: number } | null>(null);
  const [e, setE] = useState<Antwort | null>(null);
  const [laeuft, uebergang] = useTransition();
  const ende = useRef<HTMLDivElement>(null);
  const tx = STOFF_TEXTE[useSprache()];
  const m = useMeldung();
  const eigene = chat.filter((n) => n.von === "ich").length;
  const zeigeWartend = wartend !== null && eigene <= wartend.ab;
  const denkt = status === "denkt" || zeigeWartend;
  const anzahl = chat.length + (zeigeWartend ? 1 : 0);

  useEffect(() => {
    ende.current?.scrollIntoView({ block: "nearest" });
  }, [anzahl, denkt]);

  const senden = () => {
    const t = text.trim();
    if (!t || denkt || !darfAntworten) return;
    setWartend({ text: t.slice(0, 2000), ab: eigene });
    setText("");
    setE(null);
    uebergang(async () => {
      const r = await aktion(id, "antworten", t);
      if (!r.ok) {
        setWartend(null);
        setText(t);
        setE(r);
      }
      router.refresh();
    });
  };
  const los = (was: "bauen" | "abbrechen") =>
    uebergang(async () => {
      const r = await aktion(id, was);
      setE(r);
      router.refresh();
    });

  return (
    <div className="bau-chat-raster">
      {zeigeWartend && <NeuLaden />}
      <div className="bau-chat stapel">
        <div className="bau-chat-verlauf" aria-live="polite">
          {chat.map((n, i) => (
            <div key={i} className={`bau-nachricht ${n.von}`}>
              <span className="bau-nachricht-wer leise klein">{n.von === "ki" ? tx.ki : tx.du}</span>
              <p>{n.text}</p>
              {n.fragen && n.fragen.length > 0 && (
                <ul className="bau-fragen">
                  {n.fragen.map((f, j) => (
                    <li key={j}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {zeigeWartend && (
            <div className="bau-nachricht ich">
              <span className="bau-nachricht-wer leise klein">{tx.du}</span>
              <p>{wartend?.text}</p>
            </div>
          )}
          {denkt && <p className="bau-chat-denkt leise klein">{tx.denkt}</p>}
          <div ref={ende} />
        </div>
        {darfAntworten || denkt ? (
          <form
            className="stapel bau-chat-eingabe"
            onSubmit={(x) => {
              x.preventDefault();
              senden();
            }}
          >
            <label className="klein" htmlFor={`antwort-${id}`}>
              {tx.deineAntwort} <span className="leise">{tx.strgEnter}</span>
            </label>
            <textarea
              id={`antwort-${id}`}
              name="antwort"
              className="eingabe"
              rows={3}
              maxLength={2000}
              value={text}
              placeholder={tx.antwortPlatzhalter}
              onChange={(x) => setText(x.target.value)}
              onKeyDown={(x) => {
                if (x.key === "Enter" && (x.ctrlKey || x.metaKey)) {
                  x.preventDefault();
                  senden();
                }
              }}
            />
            <div className="reihe">
              <button type="submit" className="knopf klein" disabled={laeuft || denkt || !darfAntworten || !text.trim()}>
                {tx.senden}
              </button>
            </div>
          </form>
        ) : (
          <p className="leise klein">{tx.genug}</p>
        )}
      </div>
      <div className="bau-vorschlag-spalte stapel">
        {vorschlag}
        <div className="reihe">
          <button type="button" className="knopf" disabled={laeuft || denkt || !hatVorschlag} onClick={() => los("bauen")}>
            {tx.jetztBauen}
          </button>
          <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("abbrechen")}>
            {tx.abbrechen}
          </button>
        </div>
        {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
      </div>
    </div>
  );
}
