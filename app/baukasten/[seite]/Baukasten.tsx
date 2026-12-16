"use client";

import "@puckeditor/core/puck.css";
import "../baukasten.css";
import { createUsePuck, Puck, useGetPuck, type ComponentData, type Config } from "@puckeditor/core";
import Link from "next/link";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import Ikon from "@/components/Ikon";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";
import { seiteSichtbarAktion } from "@/app/unterricht/stoff/aktionen";
import KiKlaeren from "@/app/unterricht/stoff/KiKlaeren";
import { baukastenConfig } from "@/lib/baukasten/puck-config";
import { MatheInteraktiv } from "@/components/bloecke/mathe-kontext";
import { FaecherBausteineAn } from "@/components/bloecke/faecher-kontext";
import { SimulationenAn } from "@/components/bloecke/simulation-kontext";
import { PhysikAn, PHYSIK_AUS, type PhysikSchalter } from "@/components/bloecke/physik-kontext";
import { ChemieAn } from "@/components/bloecke/chemie-kontext";
import { KarteNetzAn } from "@/components/bloecke/karte-netz-kontext";
import { BilderBausteineAn } from "@/components/bloecke/bilder-kontext";
import { ausPuck, LAYOUT_KOMPONENTEN, zuPuck, type PuckDaten } from "@/lib/baukasten/umwandler";
import { VORLAGEN } from "@/lib/baukasten/vorlagen";
import { BLOCK_TYPEN, bloeckeFlach, LAYOUT_TYPEN, neueId, type SeitenBlock } from "@/lib/bloecke";
import { EINFACH_TYPEN, EinfachKi, KiZaehlerAnzeige, ModusSchalter, type Modi } from "./Einfach";
import { PlusMarke } from "@/components/PlusAbzeichen";
import KiSeite from "./KiSeite";
import { baukastenKiZaehlerAktion } from "./modus-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { funktionGenutzt } from "@/lib/browser/nutzung";
import { unklarErledigtAktion } from "./unklar-aktionen";
import { UNKLAR_BAUKASTEN_TEXTE, UnklarZahlenAn, useUnklarZahlen } from "@/components/baukasten/unklar-kontext";
import { baukastenKiAktion, baukastenKlaerenAktion, baukastenSpeichernAktion, baukastenVersionenAktion, baukastenVersionHolenAktion, type Versionen } from "./aktionen";
import { KiZustimmenLink } from "@/components/KiZustimmen";

/**
 * Der Baukasten (Puck): Palette | Leinwand | Eigenschaften, oben Geräte-Vorschau, Rückgängig/Wiederholen,
 * Versionen, Vorschau und Veröffentlichen. Speichert von selbst (kurz nach jeder Änderung) die Blöcke mit
 * Layout-Blöcken; Strg+S speichert sofort und sichert die alte Fassung als Version.
 * Selbst bauen: seite.schueler ohne gruppeId = Schüler:in bearbeitet eigenen privaten Stoff (gleiche Grenzen).
 * Etappe 5: seite.gruppeId gesetzt = Schüler:in bearbeitet Gruppen-Lernstoff (lib/baukasten-schueler.ts) – dann ohne
 * Veröffentlichen/Verstecken und alten Editor (Lehrkraft-Funktionen), „Zurück“ führt zur Lernseite.
 */

type Seite = { id: number; titel: string; themaId: string; slug: string; sichtbar: boolean; fach: string; thema: string; gruppeId: number | null; /** Schüler-Weg (Gruppen-Stoff oder selbst gebauter Stoff) */ schueler?: boolean; /** Etappe 8: Pfad der Gruppe (lib/gruppen-link.ts) */ gruppenLink?: string | null; beta?: boolean };
type Props = {
  seite: Seite;
  start: SeitenBlock[];
  materialien: Record<number, MaterialInfo>;
  eigenesMaterial: { id: number; titel: string }[];
  versionen: Versionen;
  ki: { aktiv: boolean; grund: string };
  gespeichertAm: string;
  /** Etappe 12: Schalter mathe_interaktiv – Mathe-Bausteine in der Palette und interaktiv in der Vorschau */
  mathe?: boolean;
  /** Etappe 13: Schalter faecher_bausteine */
  faecher?: boolean;
  /** Schalter lernen_interaktiv: Baustein „Erst raten, dann aufdecken“ in der Palette */
  lernen?: boolean;
  /** Schalter simulationen: Baustein „Simulation“ in der Palette und interaktiv in der Vorschau */
  simulationen?: boolean;
  /** Paket C Physik: Schalter bewegung, kraefte, welle – Bausteine in der Palette und interaktiv in der Vorschau */
  physik?: PhysikSchalter;
  /** Schalter molekuel / reaktionsgleichung: Chemie-Bausteine in der Palette und interaktiv in der Vorschau */
  molekuel?: boolean;
  reaktion?: boolean;
  /** Schalter code_feld: Baustein „Code ausführen“ in der Palette und interaktiv in der Vorschau */
  code?: boolean;
  /** Schalter sql_uebung: SQL-Übung in der Palette und interaktiv in der Vorschau */
  sql?: boolean;
  /** Schalter er_diagramm: Baustein „ER-Diagramm“ in der Palette und interaktiv in der Vorschau */
  er?: boolean;
  /** Schalter karte bzw. begriffsnetz: Bausteine in der Palette und interaktiv in der Vorschau */
  karte?: boolean;
  begriffsnetz?: boolean;
  /** Schalter bild_antippen / bilder_quiz: Gruppe „Bilder“ in der Palette und interaktiv in der Vorschau */
  bildAntippen?: boolean;
  bilderQuiz?: boolean;
  /** Schalter freie_bilder: „Bild aus dem Internet suchen“ im Bild-Baustein */
  freieBilder?: boolean;
  /** Schalter unklar_markieren: wie viele Personen welchen Baustein als unklar markiert haben (lib/unklar.ts); null = aus */
  unklar?: Record<string, number> | null;
  /** Etappe 15 (Schalter baukasten_modi): Einfach/Profi, KI-Zähler, Plus-Abzeichen; null/fehlt = wie bisher (Profi) */
  modi?: Modi | null;
};

type Status = { art: "gespeichert" | "ungespeichert" | "speichert" | "fehler"; text?: string; am?: number };
type Geraet = "computer" | "tablet" | "handy";
const GERAETE: { id: Geraet; breite: number | null }[] = [
  { id: "computer", breite: null },
  { id: "tablet", breite: 820 },
  { id: "handy", breite: 390 },
];

const usePuck = createUsePuck();
const istLayoutTyp = (t: string) => (LAYOUT_KOMPONENTEN as readonly string[]).includes(t);

/** Hilfetexte zu den Komponenten (Palette, Eigenschaften) */
const HILFE: Record<string, string> = {
  ...Object.fromEntries(BLOCK_TYPEN.map((t) => [t.typ, t.hilfe])),
  ...Object.fromEntries(LAYOUT_TYPEN.map((t) => [t.typ, t.hilfe])),
};

/** Hilfetext eines Bausteins; Spalten aus der Sprachdatei */
function hilfeVon(typ: string, t: (typeof TEXTE)["de"]) {
  if (typ === "spalten2") return t.hilfeSpalten2;
  if (typ === "spalten3") return t.hilfeSpalten3;
  return HILFE[typ];
}

/** Puck auf Deutsch (bzw. in der Sprache der Seite): TEXTE[sprache].woerter */

/* ------------------------------ Daten-Helfer ------------------------------ */

type Liste = ComponentData[];

/** Liste (Seite oder Slot), in der der Block mit dieser id steht */
function finden(liste: Liste, id: string): { liste: Liste; index: number } | null {
  for (let i = 0; i < liste.length; i++) {
    if (liste[i].props.id === id) return { liste, index: i };
    for (const kinder of slotListen(liste[i])) {
      const f = finden(kinder, id);
      if (f) return f;
    }
  }
  return null;
}

/** Alle Slot-Listen eines Layout-Blocks (auch in Karten/Tabs) in Anzeige-Reihenfolge (siehe lib/baukasten/umwandler.ts) */
function slotListen(e: ComponentData): Liste[] {
  const p = e.props as Record<string, unknown>;
  const liste = (w: unknown): Liste[] => (Array.isArray(w) ? [w as Liste] : []);
  const eintraege = (w: unknown): Liste[] => (Array.isArray(w) ? (w as { inhalt?: unknown }[]).flatMap((x) => liste(x?.inhalt)) : []);
  switch (e.type) {
    case "abschnitt":
    case "aufklappen":
    case "vorhersage":
      return liste(p.inhalt);
    case "spalten2":
    case "spalten3":
      return ["spalte1", "spalte2", "spalte3"].flatMap((k) => liste(p[k]));
    case "raster":
      return eintraege(p.karten);
    case "tabs":
      return eintraege(p.tabs);
    default:
      return [];
  }
}

function neuerEintrag(config: Config, typ: string): ComponentData {
  const vorgabe = structuredClone(config.components[typ]?.defaultProps ?? {});
  return { type: typ, props: { ...vorgabe, id: `${typ}-${neueId()}` } } as ComponentData;
}

function anzahlBloecke(liste: Liste): number {
  return liste.reduce((n, e) => n + 1 + slotListen(e).reduce((m, l) => m + anzahlBloecke(l), 0), 0);
}

/* ------------------------------ Baukasten ------------------------------ */

const Kontext = createContext<{
  seite: Seite;
  config: Config;
  suche: string;
  einfuegen: (eintraege: ComponentData[]) => void;
  /** Etappe 15: Einfach-Modus – Palette und „/“-Menü nur mit EINFACH_TYPEN */
  einfach?: boolean;
} | null>(null);
const useBk = () => useContext(Kontext)!;

export default function Baukasten({ seite, start, materialien: startMaterialien, eigenesMaterial, versionen: startVersionen, ki, gespeichertAm, mathe = false, faecher = false, lernen = false, simulationen = false, physik = PHYSIK_AUS, molekuel = false, reaktion = false, code = false, sql = false, er = false, karte = false, begriffsnetz = false, bildAntippen = false, bilderQuiz = false, freieBilder = false, modi = null, unklar = null }: Props) {
  const t = TEXTE[useSprache()];
  // Schalter unklar_markieren: „3× unklar“ an Bausteinen, „Erledigt“ setzt die Zählung zurück
  const [unklarZahlen, setUnklarZahlen] = useState(unklar);
  const unklarErledigt = useCallback(
    async (blockId: string) => {
      const r = await unklarErledigtAktion(seite.id, blockId).catch(() => ({ ok: false }));
      if (r.ok) setUnklarZahlen((z) => (z ? Object.fromEntries(Object.entries(z).filter(([k]) => k !== blockId)) : z));
      return r.ok;
    },
    [seite.id],
  );
  const unklarStand = useMemo(() => (unklarZahlen ? { zahlen: unklarZahlen, erledigt: unklarErledigt } : null), [unklarZahlen, unklarErledigt]);
  // neue Bilder aus dem Internet kommen während des Bearbeitens dazu (BildSuche)
  const [materialien, setMaterialien] = useState(startMaterialien);
  const bildSuche = useMemo(() => (freieBilder ? { seiteId: seite.id, hinzu: (m: MaterialInfo) => setMaterialien((alt) => ({ ...alt, [m.id]: m })) } : undefined), [freieBilder, seite.id]);
  const config = useMemo(() => baukastenConfig(materialien, { mathe, faecher, lernen, simulationen, physik, molekuel, reaktion, code, sql, er, karte, begriffsnetz, bildAntippen, bilderQuiz, bildSuche }), [materialien, mathe, faecher, lernen, simulationen, physik, molekuel, reaktion, code, sql, er, karte, begriffsnetz, bildAntippen, bilderQuiz, bildSuche]);
  const [startDaten] = useState<PuckDaten>(() => zuPuck(start));
  const [status, setStatus] = useState<Status>({ art: "gespeichert", am: new Date(gespeichertAm).getTime() });
  const [versionen, setVersionen] = useState(startVersionen);
  const gespeichert = useRef(JSON.stringify(start));
  const aktuell = useRef<SeitenBlock[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const laeuft = useRef<Promise<void> | null>(null);

  const speichern = useCallback(
    async (version = false) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      // nacheinander, nie zwei Speichervorgänge gleichzeitig
      while (laeuft.current) await laeuft.current;
      const bloecke = aktuell.current;
      const json = bloecke ? JSON.stringify(bloecke) : gespeichert.current;
      if (json === gespeichert.current && !version) return;
      setStatus({ art: "speichert" });
      const p = (async () => {
        const r = await baukastenSpeichernAktion(seite.id, bloecke ?? JSON.parse(gespeichert.current), version).catch(() => ({ ok: false, text: t.keineVerbindung }) as const);
        if (r.ok) {
          funktionGenutzt("baukasten");
          gespeichert.current = json;
          if ("versionen" in r && r.versionen) setVersionen(r.versionen);
          setStatus(JSON.stringify(aktuell.current ?? []) === json || !aktuell.current ? { art: "gespeichert", am: Date.now(), text: "version" in r && r.version ? t.versionGesichert : undefined } : { art: "ungespeichert" });
        } else setStatus({ art: "fehler", text: r.text });
      })();
      laeuft.current = p;
      await p;
      laeuft.current = null;
    },
    [seite.id, t],
  );

  const geaendert = useCallback(
    (daten: PuckDaten) => {
      let bloecke: SeitenBlock[];
      try {
        bloecke = ausPuck(daten);
      } catch (e) {
        setStatus({ art: "fehler", text: e instanceof Error ? e.message : String(e) });
        return;
      }
      aktuell.current = bloecke;
      if (JSON.stringify(bloecke) === gespeichert.current) return;
      setStatus((s) => (s.art === "speichert" ? s : { art: "ungespeichert" }));
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void speichern(false), 1200);
    },
    [speichern],
  );

  // Nicht gespeichert und Seite verlassen? Nachfragen.
  useEffect(() => {
    const warnen = (e: BeforeUnloadEvent) => {
      if (aktuell.current && JSON.stringify(aktuell.current) !== gespeichert.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warnen);
    return () => window.removeEventListener("beforeunload", warnen);
  }, []);

  return (
    <MatheInteraktiv an={mathe}>
    <FaecherBausteineAn an={faecher}>
    <SimulationenAn an={simulationen}>
    <PhysikAn an={physik}>
    <ChemieAn molekuel={molekuel} reaktion={reaktion}>
    <KarteNetzAn karte={karte} begriffsnetz={begriffsnetz}>
    <BilderBausteineAn antippen={bildAntippen} quiz={bilderQuiz}>
    <UnklarZahlenAn value={unklarStand}>
    <Puck config={config} data={startDaten} onChange={geaendert} iframe={{ enabled: false }} dictionary={t.woerter} overrides={{ drawerItem: PalettenEintrag }}>
      <Oberflaeche
        seite={seite}
        config={config}
        status={status}
        speichern={speichern}
        versionen={versionen}
        setVersionen={setVersionen}
        eigenesMaterial={eigenesMaterial}
        ki={ki}
        modi={modi}
      />
    </Puck>
    </UnklarZahlenAn>
    </BilderBausteineAn>
    </KarteNetzAn>
    </ChemieAn>
    </PhysikAn>
    </SimulationenAn>
    </FaecherBausteineAn>
    </MatheInteraktiv>
  );
}

/* ------------------------------ Oberfläche ------------------------------ */

function Oberflaeche({
  seite,
  config,
  status,
  speichern,
  versionen,
  setVersionen,
  eigenesMaterial,
  ki,
  modi,
}: {
  seite: Seite;
  config: Config;
  status: Status;
  speichern: (version?: boolean) => Promise<void>;
  versionen: Versionen;
  setVersionen: (v: Versionen) => void;
  eigenesMaterial: { id: number; titel: string }[];
  ki: Props["ki"];
  modi: Modi | null;
}) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const dispatch = usePuck((s) => s.dispatch);
  const history = usePuck((s) => s.history);
  const selected = usePuck((s) => s.selectedItem);
  const content = usePuck((s) => s.appState.data.content);
  const getPuck = useGetPuck();
  const [geraet, setGeraet] = useState<Geraet>("computer");
  const [links, setLinks] = useState<"bloecke" | "vorlagen" | "gliederung">("bloecke");
  const [suche, setSuche] = useState("");
  const [menue, setMenue] = useState(false);
  const [versionenOffen, setVersionenOffen] = useState(false);
  const [sichtbar, setSichtbar] = useState(seite.sichtbar);
  const [meldung, setMeldung] = useState("");
  // erst nach dem Laden (sonst passt der Text vom Server nicht zum Browser)
  const [jetzt, setJetzt] = useState<number | null>(null);
  const leinwand = useRef<HTMLDivElement>(null);
  // Etappe 15: Einfach/Profi (ohne Schalter immer Profi) und KI-Zähler
  const [modus, setModus] = useState(modi?.modus ?? "profi");
  const einfach = modi !== null && modus === "einfach";
  const [zaehler, setZaehler] = useState(modi?.zaehler ?? null);
  // Start-Panel „Womit willst du anfangen?“ auf der leeren Seite; „Leer starten“ blendet es aus, Bausteine auch
  const [startZu, setStartZu] = useState(false);
  // Schüler:innen: „Mit KI“ im Start-Panel öffnet den KI-Knopf aus dem Einfach-Modus (auch in Profi)
  const [kiOffen, setKiOffen] = useState(false);

  useEffect(() => {
    const anfang = setTimeout(() => setJetzt(Date.now()), 0);
    const t = setInterval(() => setJetzt(Date.now()), 5000);
    return () => {
      clearTimeout(anfang);
      clearInterval(t);
    };
  }, []);

  /** Einfügen: in den gewählten Layout-Block (erster Bereich), sonst nach dem gewählten Block, sonst ans Ende */
  const einfuegen = useCallback(
    (eintraege: ComponentData[]) => {
      if (!eintraege.length) return;
      const p = getPuck();
      const daten = structuredClone(p.appState.data) as PuckDaten;
      const gewaehlt = p.selectedItem;
      let ziel: { liste: Liste; index: number } = { liste: daten.content, index: daten.content.length };
      if (gewaehlt) {
        const f = finden(daten.content, gewaehlt.props.id);
        if (f) {
          const e = f.liste[f.index];
          const slots = slotListen(e);
          ziel = slots.length ? { liste: slots[0], index: slots[0].length } : { liste: f.liste, index: f.index + 1 };
        }
      }
      ziel.liste.splice(ziel.index, 0, ...eintraege);
      dispatch({ type: "setData", data: daten, recordHistory: true });
      // den (ersten) neuen Block wählen, sobald Puck ihn kennt
      const id = eintraege[0].props.id;
      setTimeout(() => {
        const sel = getPuck().getSelectorForId(id);
        if (sel) dispatch({ type: "setUi", ui: { itemSelector: sel } });
        document.querySelector(`[data-puck-component="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }, 60);
    },
    [dispatch, getPuck],
  );

  // Tastenkürzel: Strg+S speichert sofort (mit Version), „/“ öffnet das Baustein-Menü. Strg+Z/Y hat Puck selbst.
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void speichern(true);
        return;
      }
      const t = e.target as HTMLElement | null;
      const schreibt = t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
      if (e.key === "/" && !schreibt && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setMenue(true);
      }
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [speichern]);

  const versionHolen = async (id: number, text: string) => {
    if (!window.confirm(t.versionHolenFrage(text))) return;
    const v = await baukastenVersionHolenAktion(seite.id, id);
    if (!v) return setMeldung(t.versionUnlesbar);
    await speichern(false);
    dispatch({ type: "setData", data: zuPuck(v.bloecke), recordHistory: true });
    setVersionenOffen(false);
    setMeldung(t.versionZurueck(text.split(" – ")[0]));
    // nach dem Einsetzen sofort speichern, die bisherige Fassung kommt in die Versionen
    setTimeout(() => void speichern(true), 50);
  };

  const anzahl = anzahlBloecke(content);
  const breite = GERAETE.find((g) => g.id === geraet)!;
  const statusText =
    status.art === "speichert"
      ? t.speichert
      : status.art === "ungespeichert"
        ? t.ungespeichert
        : status.art === "fehler"
          ? t.nichtGespeichert(m(status.text) ?? "")
          : `${status.text ?? `${sichtbar ? t.veroeffentlicht : t.entwurf} · ${t.gespeichert}`}${jetzt === null ? "" : ` · ${vorZeit(jetzt - (status.am ?? jetzt), t)}`}`;
  const hilfeTyp = selected?.type ?? "";
  const startPanel = anzahl === 0 && !startZu;
  // „Mit KI aus Material“: Lehrkräfte → KI aus Material auf der Seite des Themas; Schüler:innen → KI-Knopf (Einfach)
  const kiWeg: StartKi =
    !seite.schueler
      ? { href: `/unterricht/stoff/thema/${seite.themaId}#neu` }
      : modi && ki.aktiv
        ? {
            onClick: () => {
              setStartZu(true);
              setKiOffen(true);
              setTimeout(() => document.querySelector<HTMLInputElement>(".bkx-einfach-thema input")?.focus(), 50);
            },
          }
        : null;

  return (
    <Kontext.Provider value={{ seite, config, suche, einfuegen, einfach }}>
      <div className="bkx-voll" data-geraet={einfach ? "computer" : geraet} data-modus={modi ? modus : undefined}>
        <header className="bkx-leiste">
          <Link
            href={seite.schueler ? `/${seite.themaId}/${seite.slug}` : `/unterricht/stoff/thema/${seite.themaId}`}
            className="knopf geist klein"
            aria-label={seite.schueler ? t.zurueckLernseite : t.zurueckThema}
          >
            ←
          </Link>
          <div className="bkx-leiste-titel">
            <b>
              {seite.titel}
              {seite.gruppeId !== null && seite.schueler && seite.beta !== false && <BetaAbzeichen titel={t.betaTitel} />}
            </b>
            <span className={`bkx-status bkx-status-${status.art}`} role="status" aria-live="polite" data-speichern={status.art}>
              {statusText}
            </span>
          </div>
          <div className="bkx-gruppe" role="group" aria-label={t.rueckWieder}>
            <button type="button" className="knopf geist klein" title={t.rueckgaengigTitel} aria-label={t.rueckgaengig} disabled={!history.hasPast} onClick={() => history.back()}>
              ↶
            </button>
            <button type="button" className="knopf geist klein" title={t.wiederholenTitel} aria-label={t.wiederholen} disabled={!history.hasFuture} onClick={() => history.forward()}>
              ↷
            </button>
          </div>
          {!einfach && (
          <div className="bkx-geraete" role="radiogroup" aria-label={t.vorschauBreite}>
            {GERAETE.map((g) => (
              <button key={g.id} type="button" role="radio" aria-checked={geraet === g.id} className={geraet === g.id ? "aktiv" : ""} onClick={() => setGeraet(g.id)}>
                {t.geraete[g.id]}
              </button>
            ))}
          </div>
          )}
          <span className="bkx-luecke" />
          {/* „Ganze Seite mit KI verbessern“ – in Einfach und Profi, ohne gewählten Baustein */}
          <KiSeite seiteId={seite.id} ki={ki} modi={modi} zaehler={zaehler} setZaehler={setZaehler} setMeldung={setMeldung} />
          {modi && <ModusSchalter modus={modus} setModus={setModus} />}
          {!einfach && (
          <div className="bkx-versionen-wrap">
            <button
              type="button"
              className="knopf geist klein"
              aria-expanded={versionenOffen}
              onClick={async () => {
                setVersionenOffen((o) => !o);
                if (!versionenOffen) setVersionen(await baukastenVersionenAktion(seite.id));
              }}
            >
              {t.verlauf}
            </button>
            {versionenOffen && (
              <div className="bkx-versionen panel" role="dialog" aria-label={t.verlauf}>
                <p className="leise">{t.verlaufText}</p>
                {versionen.length === 0 ? (
                  <p className="leise">{t.verlaufLeer}</p>
                ) : (
                  <ul>
                    {versionen.map((v) => (
                      <li key={v.id}>
                        <span>{v.text}</span>
                        <button type="button" className="knopf geist klein" onClick={() => void versionHolen(v.id, v.text)}>
                          {t.zurueckholen}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          )}
          <Link href={`/${seite.themaId}/${seite.slug}`} target="_blank" className="knopf geist klein">
            {t.vorschau}
          </Link>
          {/* Veröffentlichen/Verstecken nur für Lehrkräfte (die Aktionen prüfen das auch am Server). Der alte Editor hat
              keinen Knopf mehr, seine Adresse /unterricht/stoff/seite/<id> bleibt (Vorschläge, Links von früher). */}
          {!seite.schueler && (
            <>
              <button
                type="button"
                className={`knopf klein${sichtbar ? " geist" : " lime"}`}
                data-veroeffentlichen=""
                onClick={async () => {
                  await speichern(false);
                  const r = await seiteSichtbarAktion(seite.id, !sichtbar);
                  if (r.ok) setSichtbar(!sichtbar);
                  setMeldung(m(r.text) ?? r.text);
                }}
              >
                {sichtbar ? t.verstecken : t.veroeffentlichen}
              </button>
            </>
          )}
        </header>

        <aside className="bkx-palette" aria-label={t.bausteine}>
          {!einfach && (
          <>
          <label className="bkx-suche">
            <span className="sr-only">{t.bausteinSuchen}</span>
            <input type="search" placeholder={t.bausteinSuchen} value={suche} onChange={(e) => setSuche(e.target.value)} />
            <kbd title={t.menueTaste}>/</kbd>
          </label>
          <div className="bkx-reiter" role="tablist">
            {(
              [
                ["bloecke", t.bausteine],
                ["vorlagen", t.vorlagen],
                ["gliederung", t.aufbau],
              ] as const
            ).map(([id, name]) => (
              <button key={id} type="button" role="tab" aria-selected={links === id} onClick={() => setLinks(id)}>
                {name}
              </button>
            ))}
          </div>
          </>
          )}
          <div className="bkx-palette-inhalt">
            {einfach ? (
              <>
                <p className="leise klein">{t.einfachTipp}</p>
                <Puck.Components />
              </>
            ) : links === "bloecke" && (
              <>
                <p className="leise klein">{t.profiTipp}</p>
                <Puck.Components />
              </>
            )}
            {!einfach && links === "vorlagen" && (
              <ul className="bkx-vorlagen">
                {VORLAGEN.map((v) => (
                  <li key={v.id}>
                    <b>{t.vorlagenTexte[v.id]?.name ?? v.name}</b>
                    <span className="leise">{t.vorlagenTexte[v.id]?.hilfe ?? v.hilfe}</span>
                    <button type="button" className="knopf geist klein" onClick={() => einfuegen(zuPuck(v.bloecke()).content)}>
                      {t.einsetzen}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!einfach && links === "gliederung" && <Puck.Outline />}
          </div>
        </aside>

        <main className="bkx-leinwand" ref={leinwand}>
          <p className="bkx-leinwand-info leise">
            {t.geraete[breite.id]}
            {breite.breite ? ` · ${breite.breite} px` : ""} · {t.anzahl(anzahl)}
          </p>
          {modi && (einfach || kiOffen) && !startPanel && (
            <EinfachKi
              seiteId={seite.id}
              ki={ki}
              phase={modi.phase}
              zaehler={zaehler}
              setZaehler={setZaehler}
              leer={anzahl === 0}
              vorher={() => speichern(false)}
              einsetzen={(bloecke) => {
                const daten = structuredClone(getPuck().appState.data) as PuckDaten;
                daten.content = zuPuck(bloecke).content.map((e) => ({ ...e, props: { ...e.props, id: `${e.type}-${neueId()}` } }));
                dispatch({ type: "setData", data: daten, recordHistory: true });
              }}
              setMeldung={setMeldung}
            />
          )}
          <div className="bkx-blatt" style={!einfach && breite.breite ? { width: breite.breite } : undefined}>
            <div className="bkx-blatt-kopf">
              <span className="tag">
                {seite.fach} · {seite.thema}
              </span>
              <h1>{seite.titel}</h1>
            </div>
            {startPanel && <StartPanel ki={kiWeg} leer={() => setStartZu(true)} lehrkraft={!seite.schueler} />}
            {/* Puck braucht die Ablage auch, solange das Start-Panel davor steht – nur ausgeblendet */}
            <div className="bkx-start-huelle" hidden={startPanel}>
              <Puck.Preview />
              <button type="button" className="bkx-neu" data-ki={ki.aktiv && !einfach ? "ja" : "nein"} onClick={() => setMenue(true)}>
                {t.neuVor}<kbd>/</kbd>{t.neuNach}
                {ki.aktiv && !einfach ? t.neuKi : ""}.
              </button>
            </div>
          </div>
          {meldung && (
            <p className="bkx-meldung" role="status">
              {meldung}{" "}
              <button type="button" className="knopf geist klein" onClick={() => setMeldung("")} aria-label={t.meldungSchliessen}>
                ✕
              </button>
            </p>
          )}
        </main>

        <aside className="bkx-eigenschaften" aria-label={t.eigenschaften}>
          {selected ? (
            <>
              <header className="bkx-eig-kopf">
                <b>{String(config.components[selected.type]?.label ?? selected.type)}</b>
                <span className="leise">{hilfeVon(selected.type === "spalten2" || selected.type === "spalten3" ? selected.type : hilfeTyp, t) ?? ""}</span>
              </header>
              {einfach && (
                <UnklarBereich
                  einfachKi={
                    ki.aktiv
                      ? {
                          seiteId: seite.id,
                          setMeldung,
                          nachher: () => {
                            if (zaehler) void baukastenKiZaehlerAktion().then(setZaehler, () => {});
                          },
                        }
                      : undefined
                  }
                />
              )}
              <Puck.Fields />
              {!einfach && <KiBereich seite={seite} ki={ki} eigenesMaterial={eigenesMaterial} setMeldung={setMeldung} modi={modi} zaehler={zaehler} setZaehler={setZaehler} />}
            </>
          ) : (
            <div className="bkx-eig-leer">
              <b>{t.nichtsGewaehlt}</b>
              <p className="leise">{t.nichtsGewaehltText}</p>
              {!einfach && (
                <details className="bkx-kuerzel">
                  <summary>{t.kuerzel}</summary>
                  <p className="leise">{t.kuerzelText}</p>
                </details>
              )}
            </div>
          )}
        </aside>
        {menue && <BlockMenue schliessen={() => setMenue(false)} />}
      </div>
    </Kontext.Provider>
  );
}

function vorZeit(ms: number, t: (typeof TEXTE)["de"]) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 10) return t.vorZeit.geradeEben;
  if (s < 60) return t.vorZeit.s(s);
  const m = Math.round(s / 60);
  if (m < 60) return t.vorZeit.min(m);
  return t.vorZeit.h(Math.round(m / 60));
}

/* ------------------------------ Start-Panel ------------------------------ */

/** „Mit KI aus Material“: Link (Lehrkraft) oder Knopf (Schüler:in); null = gibt es nicht */
type StartKi = { href: string } | { onClick: () => void } | null;

/** Erstes Öffnen einer leeren Seite: „Womit willst du anfangen?“ – KI, leer, Vorlagen (nur Lehrkräfte) und drei Tipps */
function StartPanel({ ki, leer, lehrkraft }: { ki: StartKi; leer: () => void; lehrkraft: boolean }) {
  const { einfuegen } = useBk();
  const t = TEXTE[useSprache()];
  const kiInhalt = (
    <>
      <span className="ikon-kachel lime">
        <Ikon name="kamera" />
      </span>
      <span>
        <b>{t.kiAusMaterial}</b>
        <span className="leise">{t.kiAusMaterialText}</span>
      </span>
    </>
  );
  return (
    <section className="bkx-start" aria-labelledby="bkx-start-titel" data-start-panel>
      <h2 id="bkx-start-titel">{t.startTitel}</h2>
      <p className="leise">
        {lehrkraft ? t.startLehrkraft : t.startSchueler}
      </p>
      <div className="bkx-start-wege">
        {ki &&
          ("href" in ki ? (
            <Link href={ki.href} className="bkx-start-weg sticker gerade" data-weg="ki">
              {kiInhalt}
            </Link>
          ) : (
            <button type="button" className="bkx-start-weg sticker gerade" data-weg="ki" onClick={ki.onClick}>
              {kiInhalt}
            </button>
          ))}
        <button type="button" className="bkx-start-weg" data-weg="leer" onClick={leer}>
          <span className="ikon-kachel">
            <Ikon name="stift" />
          </span>
          <span>
            <b>{t.leerStarten}</b>
            <span className="leise">{t.leerStartenText}</span>
          </span>
        </button>
      </div>
      {lehrkraft && (
        <>
          <p className="bkx-start-trenner">{t.oderVorlage}</p>
          <ul className="bkx-start-vorlagen">
            {VORLAGEN.map((v) => (
              <li key={v.id}>
                <button type="button" data-vorlage={v.id} onClick={() => einfuegen(zuPuck(v.bloecke()).content)}>
                  <span className="bkx-skizze" aria-hidden>
                    {v.skizze.map((zeile, i) => (
                      <span key={i}>
                        {zeile.map((teil, j) => (
                          <i key={j} className={teil} />
                        ))}
                      </span>
                    ))}
                  </span>
                  <b>{t.vorlagenTexte[v.id]?.name ?? v.name}</b>
                  <span className="leise">{t.vorlagenTexte[v.id]?.kurz ?? v.kurz}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="bkx-start-tipps">
        <li>
          <kbd>/</kbd>{t.tippSlash}
        </li>
        <li>
          <Ikon name="stift" groesse={16} />{t.tippKlick}
        </li>
        {lehrkraft && (
          <li>
            <Ikon name="haken" groesse={16} />{t.tippVeroeffentlichen}
          </li>
        )}
      </ul>
    </section>
  );
}

/* ------------------------------ Palette ------------------------------ */

/** Ein Eintrag der Palette: ziehen (Puck) oder anklicken (einfügen); die Suche blendet aus */
function PalettenEintrag({ name }: { children: ReactNode; name: string }) {
  const { config, suche, einfuegen, einfach } = useBk();
  const t = TEXTE[useSprache()];
  const label = String(config.components[name]?.label ?? name);
  // Etappe 15: im Einfach-Modus nur die wenigen Bausteine (ausgeblendet wie bei der Suche)
  if (einfach && !EINFACH_TYPEN.includes(name)) return <div className="bkx-pal" hidden />;
  const s = suche.trim().toLowerCase();
  // ausgeblendet per CSS (.bkx-palette … :has([hidden])) – Puck braucht für jeden Eintrag ein Element
  if (s && !label.toLowerCase().includes(s) && !name.includes(s)) return <div className="bkx-pal" hidden />;
  return (
    <div
      className={`bkx-pal${istLayoutTyp(name) ? " layout" : ""}`}
      data-typ={name}
      role="button"
      tabIndex={0}
      title={hilfeVon(name, t) ?? ""}
      onClick={() => einfuegen([neuerEintrag(config, name)])}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          einfuegen([neuerEintrag(config, name)]);
        }
      }}
    >
      {label}
    </div>
  );
}

/* ------------------------------ „/“-Menü ------------------------------ */

function BlockMenue({ schliessen }: { schliessen: () => void }) {
  const { config, einfuegen, einfach } = useBk();
  const t = TEXTE[useSprache()];
  const [s, setS] = useState("");
  const [markiert, setMarkiert] = useState(0);
  const alle = useMemo(
    () =>
      Object.entries(config.categories ?? {}).flatMap(([, k]) =>
        k.visible === false ? [] :
        (k.components ?? []).map((typ) => ({ typ: String(typ), name: String(config.components[String(typ)]?.label ?? typ), gruppe: k.title ?? "" })),
      ),
    [config],
  );
  const treffer = alle.filter((x) => !einfach || EINFACH_TYPEN.includes(x.typ)).filter((x) => !s.trim() || x.name.toLowerCase().includes(s.trim().toLowerCase()) || x.typ.includes(s.trim().toLowerCase()));
  const nehmen = (typ: string) => {
    einfuegen([neuerEintrag(config, typ)]);
    schliessen();
  };
  return (
    <div className="bkx-menue-huelle" onMouseDown={(e) => e.target === e.currentTarget && schliessen()}>
      <div className="bkx-menue panel" role="dialog" aria-label={t.bausteinEinfuegen}>
        <input
          autoFocus
          type="search"
          placeholder={t.menuePlatzhalter}
          aria-label={t.bausteinSuchen}
          value={s}
          onChange={(e) => {
            setS(e.target.value);
            setMarkiert(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") schliessen();
            else if (e.key === "ArrowDown") {
              e.preventDefault();
              setMarkiert((m) => Math.min(m + 1, treffer.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setMarkiert((m) => Math.max(m - 1, 0));
            } else if (e.key === "Enter" && treffer[markiert]) {
              e.preventDefault();
              nehmen(treffer[markiert].typ);
            }
          }}
        />
        <ul role="listbox" aria-label={t.bausteine}>
          {treffer.map((x, i) => (
            <li key={x.typ} role="option" aria-selected={i === markiert}>
              <button type="button" data-typ={x.typ} onMouseEnter={() => setMarkiert(i)} onClick={() => nehmen(x.typ)}>
                <b>{x.name}</b>
                <span className="leise">{x.gruppe}</span>
              </button>
            </li>
          ))}
          {!treffer.length && <li className="leise">{t.keinBaustein}</li>}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------ KI ------------------------------ */

function KiBereich({
  seite,
  ki,
  eigenesMaterial,
  setMeldung,
  modi = null,
  zaehler = null,
  setZaehler,
}: {
  seite: Seite;
  ki: Props["ki"];
  eigenesMaterial: { id: number; titel: string }[];
  setMeldung: (t: string) => void;
  /** Etappe 15: Plus-Abzeichen und KI-Zähler */
  modi?: Modi | null;
  zaehler?: { uebrig: number; limit: number } | null;
  setZaehler?: (z: { uebrig: number; limit: number }) => void;
}) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const selected = usePuck((s) => s.selectedItem);
  const dispatch = usePuck((s) => s.dispatch);
  const getPuck = useGetPuck();
  const unklarStand = useUnklarZahlen();
  const [laeuft, setLaeuft] = useState<string | null>(null);
  const [material, setMaterial] = useState<number[]>([]);
  const [uploadOffen, setUploadOffen] = useState(false);
  // „Eigener Wunsch …“: freier Text, erst mit der KI klären (Chat) oder gleich ausführen
  const [wunschOffen, setWunschOffen] = useState(false);
  const [wunsch, setWunsch] = useState("");
  const [klaeren, setKlaeren] = useState<{ wunsch: string; block: SeitenBlock } | null>(null);
  const auswahlId = selected?.props.id as string | undefined;
  const [gewaehlt, setGewaehlt] = useState(auswahlId);
  if (auswahlId !== gewaehlt) {
    // anderer Block gewählt: das Gespräch gehört zum alten Block
    setGewaehlt(auswahlId);
    setKlaeren(null);
  }
  if (!selected) return null;
  let block: SeitenBlock | null = null;
  try {
    block = ausPuck({ root: { props: {} }, content: [selected] })[0];
  } catch {
    block = null;
  }
  const nurMedien = block ? bloeckeFlach([block]).every((b) => ["bild", "video", "video-stelle", "datei", "link"].includes(b.typ)) : true;
  const blockId = block && "id" in block && typeof block.id === "string" ? block.id : null;
  const layout = istLayoutTyp(selected.type);

  const los = async (aktion: "verbessern" | "einfacher" | "uebung" | "upload" | "wunsch", auftrag = "") => {
    if (!block) return;
    setLaeuft(aktion);
    setMeldung("");
    const r = await baukastenKiAktion(seite.id, aktion, block, aktion === "upload" ? material : [], aktion === "wunsch" ? auftrag : "").catch(() => ({ ok: false as const, text: t.keineVerbindung }));
    setLaeuft(null);
    // Etappe 15: KI-Zähler nachziehen (ein Fehlversuch zählt nicht)
    if (zaehler && setZaehler) void baukastenKiZaehlerAktion().then(setZaehler, () => {});
    if (!r.ok) return setMeldung(m(r.text) ?? r.text);
    const neu = zuPuck(r.ergebnis.bloecke).content.map((e) => ({ ...e, props: { ...e.props, id: `${e.type}-${neueId()}` } }));
    const daten = structuredClone(getPuck().appState.data) as PuckDaten;
    const f = finden(daten.content, selected.props.id);
    if (!f) return;
    if (r.ergebnis.ersetzen && !layout) f.liste.splice(f.index, 1, ...neu);
    else if (r.ergebnis.ersetzen && layout) {
      // Layout-Block: Inhalt des ersten Bereichs ersetzen, das Layout bleibt
      const slot = slotListen(f.liste[f.index])[0];
      if (slot) slot.splice(0, slot.length, ...neu);
    } else f.liste.splice(f.index + 1, 0, ...neu);
    dispatch({ type: "setData", data: daten, recordHistory: true });
    setMeldung(t.kiBausteinFertig(r.ergebnis.bloecke.length, r.ergebnis.ersetzen, r.ergebnis.hinweis));
    // Schalter unklar_markieren: der Baustein ist neu geschrieben – „3× unklar“ gilt für die alte Fassung
    if (r.ergebnis.ersetzen && !layout && blockId && unklarStand?.zahlen[blockId]) void unklarStand.erledigt(blockId);
  };

  const knopf = (aktion: "verbessern" | "einfacher" | "uebung", name: string, aus = false) => (
    <button type="button" className="knopf geist klein" disabled={!ki.aktiv || Boolean(laeuft) || nurMedien || aus} onClick={() => void los(aktion)}>
      {laeuft === aktion ? t.kiArbeitet : name}
    </button>
  );

  return (
    <section className="bkx-ki" aria-label={t.kiBaustein}>
      <span className="tag">{t.kiBaustein}</span>
      {modi && (
        <span className="bkx-ki-plus">
          <PlusMarke funktion="baukasten_ki" phase={modi.phase} />
          <KiZaehlerAnzeige zaehler={zaehler} />
        </span>
      )}
      {!ki.aktiv && (
        <p className="leise klein">
          {m(ki.grund)}
          <KiZustimmenLink text={ki.grund} />
        </p>
      )}
      {nurMedien && ki.aktiv && <p className="leise klein">{t.nurMedien}</p>}
      <UnklarBereich besser={ki.aktiv && !nurMedien && !layout ? { los: () => void los("einfacher"), laeuft: Boolean(laeuft) } : undefined} />
      {knopf("verbessern", t.verbessern)}
      {knopf("einfacher", t.einfacher)}
      {knopf("uebung", t.uebung)}
      <button type="button" className="knopf geist klein" aria-expanded={uploadOffen} disabled={!ki.aktiv || Boolean(laeuft)} onClick={() => setUploadOffen((o) => !o)}>
        {laeuft === "upload" ? t.kiArbeitet : t.ausUpload}
      </button>
      <button type="button" className="knopf geist klein" aria-expanded={wunschOffen} disabled={!ki.aktiv || Boolean(laeuft) || nurMedien} onClick={() => setWunschOffen((o) => !o)}>
        {laeuft === "wunsch" ? t.kiArbeitet : t.eigenerWunsch}
      </button>
      {wunschOffen && !nurMedien && (
        <div className="bkx-ki-wunsch">
          {klaeren ? (
            <KiKlaeren
              fragen={(verlauf) => baukastenKlaerenAktion(seite.id, klaeren.block, klaeren.wunsch, verlauf)}
              onBauen={(auftrag) => {
                setKlaeren(null);
                setWunsch("");
                void los("wunsch", auftrag);
              }}
              onAbbrechen={() => setKlaeren(null)}
            />
          ) : (
            <>
              <label htmlFor="bkx-wunsch" className="klein">
                {t.wunschFrage}
              </label>
              <textarea
                className="eingabe"
                id="bkx-wunsch"
                name="wunsch"
                rows={3}
                maxLength={2000}
                value={wunsch}
                onChange={(e) => setWunsch(e.target.value)}
                placeholder={t.wunschPlatzhalter}
              />
              <button type="button" className="knopf klein" disabled={wunsch.trim().length < 3 || Boolean(laeuft) || !block} onClick={() => block && setKlaeren({ wunsch: wunsch.trim(), block })}>
                {t.besprechen}
              </button>
              <button type="button" className="knopf geist klein" disabled={wunsch.trim().length < 3 || Boolean(laeuft)} onClick={() => void los("wunsch", wunsch.trim())}>
                {t.gleichBauen}
              </button>
            </>
          )}
        </div>
      )}
      {uploadOffen && (
        <div className="bkx-ki-upload">
          {eigenesMaterial.length === 0 ? (
            <p className="leise klein">
              {t.keinMaterial}{" "}
              {seite.gruppeId ? <Link href={`${seite.gruppenLink ?? "/gruppen"}/hochladen`}>{t.unterlagenHochladen}</Link> : seite.schueler ? <Link href="/hochladen">{t.unterlagenHochladen}</Link> : <Link href={`/unterricht/stoff/thema/${seite.themaId}`}>{t.materialHochladen}</Link>}
            </p>
          ) : (
            <>
              {eigenesMaterial.slice(0, 40).map((m) => (
                <label key={m.id} className="reihe klein">
                  <input type="checkbox" checked={material.includes(m.id)} onChange={(e) => setMaterial((x) => (e.target.checked ? [...x, m.id] : x.filter((y) => y !== m.id)))} />
                  {m.titel}
                </label>
              ))}
              <button type="button" className="knopf klein" disabled={!material.length || Boolean(laeuft)} onClick={() => void los("upload")}>
                {t.ergaenzen}
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/* ------------------------------ Unklar? ------------------------------ */

/**
 * Schalter unklar_markieren: Hat der gewählte Baustein Markierungen, steht hier „3 Personen fanden diese Stelle unklar“,
 * „Erledigt“ (Zählung zurücksetzen) und – mit KI, im Profi-Modus – „Besser erklären lassen“ (KI-Aktion „Einfacher erklären“).
 */
function UnklarBereich({
  besser: besserProfi,
  einfachKi,
}: {
  besser?: { los: () => void; laeuft: boolean };
  /** Einfach-Modus (ohne KI-Bereich): „Besser erklären lassen“ ruft die KI-Aktion „Einfacher erklären“ selbst auf */
  einfachKi?: { seiteId: number; setMeldung: (t: string) => void; nachher: () => void };
}) {
  const t = UNKLAR_BAUKASTEN_TEXTE[useSprache()];
  const tb = TEXTE[useSprache()];
  const m = useMeldung();
  const stand = useUnklarZahlen();
  const selected = usePuck((s) => s.selectedItem);
  const dispatch = usePuck((s) => s.dispatch);
  const getPuck = useGetPuck();
  const [laeuft, setLaeuft] = useState(false);
  const [kiLaeuft, setKiLaeuft] = useState(false);
  const einfachLos = async () => {
    if (!einfachKi || !selected || istLayoutTyp(selected.type)) return;
    let block: SeitenBlock;
    try {
      block = ausPuck({ root: { props: {} }, content: [selected] })[0];
    } catch {
      return;
    }
    const alteId = "id" in block && typeof block.id === "string" ? block.id : null;
    setKiLaeuft(true);
    einfachKi.setMeldung("");
    const r = await baukastenKiAktion(einfachKi.seiteId, "einfacher", block, [], "").catch(() => ({ ok: false as const, text: tb.keineVerbindung }));
    setKiLaeuft(false);
    einfachKi.nachher();
    if (!r.ok) return einfachKi.setMeldung(m(r.text) ?? r.text);
    const neu = zuPuck(r.ergebnis.bloecke).content.map((e) => ({ ...e, props: { ...e.props, id: `${e.type}-${neueId()}` } }));
    const daten = structuredClone(getPuck().appState.data) as PuckDaten;
    const f = finden(daten.content, selected.props.id);
    if (!f) return;
    if (r.ergebnis.ersetzen) f.liste.splice(f.index, 1, ...neu);
    else f.liste.splice(f.index + 1, 0, ...neu);
    dispatch({ type: "setData", data: daten, recordHistory: true });
    einfachKi.setMeldung(tb.kiBausteinFertig(r.ergebnis.bloecke.length, r.ergebnis.ersetzen, r.ergebnis.hinweis));
    if (r.ergebnis.ersetzen && alteId && stand) void stand.erledigt(alteId);
  };
  const besser = besserProfi ?? (einfachKi && selected && !istLayoutTyp(selected.type) ? { los: () => void einfachLos(), laeuft: kiLaeuft } : undefined);
  const [fehler, setFehler] = useState(false);
  const p = selected?.props as { id?: string; _blockId?: string | null } | undefined;
  const blockId = typeof p?._blockId === "string" && p._blockId ? p._blockId : p?.id;
  const n = blockId ? (stand?.zahlen[blockId] ?? 0) : 0;
  if (!stand || !blockId || !n) return null;
  return (
    <section className="bkx-unklar" aria-label={t.bereich}>
      <p>
        <span className="bkx-unklar-abzeichen">{t.abzeichen(n)}</span> <span className="leise klein">{t.text(n)}</span>
      </p>
      <div className="bkx-unklar-knoepfe">
        {besser && (
          <button type="button" className="knopf klein" disabled={besser.laeuft} onClick={besser.los}>
            <Ikon name="ki" groesse={15} /> {besser.laeuft ? tb.kiArbeitet : t.besser}
          </button>
        )}
        <button
          type="button"
          className="knopf geist klein"
          title={t.erledigtTitel}
          disabled={laeuft}
          onClick={async () => {
            setLaeuft(true);
            setFehler(false);
            const ok = await stand.erledigt(blockId);
            setLaeuft(false);
            if (!ok) setFehler(true);
          }}
        >
          <Ikon name="haken" groesse={15} /> {t.erledigt}
        </button>
      </div>
      {fehler && (
        <p className="klein" role="alert">
          {t.fehler}
        </p>
      )}
    </section>
  );
}
