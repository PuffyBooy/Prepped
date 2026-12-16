"use client";
/**
 * Fehler-Training (Schalter „fehler_training“): die heute fälligen Fehler nacheinander als Bausteine, mit Fortschritt
 * „3 von 8“ und Zusammenfassung am Ende; dazu der KI-Knopf „Ähnliche Aufgaben“. Logik: lib/fehler-training.ts.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import { UebungsKontext, type UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import type { Block } from "@/lib/bloecke";
import { aehnlicheAufgabenAktion, trainingAntwortAktion } from "./aktionen";
import { TEXTE } from "./texte";
import { NaechsterSchritt } from "@/components/ueben/NaechsterSchritt";
import { TEXTE as UEBEN_TEXTE } from "@/components/ueben/texte";
import { vorschlagWaehlen } from "@/lib/naechster-schritt";
import type { NaechsterSchrittDaten } from "@/lib/naechster-schritt-server";
import { KiZustimmenLink } from "@/components/KiZustimmen";

export type TrainingKarte = { id: number; block: Block; titel: string; stufe: number };
type Ausgang = "gelernt" | "weiter" | "morgen" | "uebersprungen";
type Rueckmeldung = { ausgang: Ausgang; tage: number | null; stufe: number };

/** Typen, die sich nicht selbst auswerten (KI-Bewertung) – dort schätzt man sich selbst ein */
const SELBST = ["erklaeren"];

export function TrainingAblauf({
  karten: start,
  seed,
  maxStufe,
  fach,
  schritt = null,
}: {
  karten: TrainingKarte[];
  seed: string;
  maxStufe: number;
  fach: string | null;
  /** Schalter naechster_schritt: ein Vorschlag am Ende; null = aus */
  schritt?: NaechsterSchrittDaten | null;
}) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  // die Liste vom Anfang bleibt fest – auch wenn der Server die Seite neu liefert (dann wären Geübte schon weg)
  const [karten] = useState(start);
  const [i, setI] = useState(0);
  const [rueck, setRueck] = useState<Rueckmeldung | null>(null);
  const [ergebnisse, setErgebnisse] = useState<Ausgang[]>([]);
  const puffer = useRef<UebungsErgebnis[]>([]);
  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fertigGemeldet = useRef<number | null>(null);
  const karte = karten[i] ?? null;

  const auswerten = useCallback(
    async (k: TrainingKarte, richtig: boolean, falsch: UebungsErgebnis | null) => {
      if (fertigGemeldet.current === k.id) return;
      fertigGemeldet.current = k.id;
      const r = await trainingAntwortAktion(k.id, richtig, falsch ? { frage: falsch.frage, deine: falsch.deine, loesung: falsch.loesung } : null).catch(() => null);
      const ausgang: Ausgang = !richtig ? "morgen" : r?.gelernt ? "gelernt" : "weiter";
      setRueck({ ausgang, tage: r?.tage ?? (richtig ? null : 1), stufe: r?.stufe ?? k.stufe });
      setErgebnisse((x) => [...x, ausgang]);
    },
    [],
  );

  const melden = useCallback(
    (e: UebungsErgebnis) => {
      if (!karte || !e.blockId.startsWith(`ft-${karte.id}-`) || fertigGemeldet.current === karte.id) return;
      puffer.current.push(e);
      if (zeit.current) clearTimeout(zeit.current);
      zeit.current = setTimeout(() => {
        const liste = puffer.current;
        puffer.current = [];
        void auswerten(karte, liste.every((x) => x.richtig), liste.find((x) => !x.richtig) ?? null);
      }, 400);
    },
    [karte, auswerten],
  );
  const kontext = useMemo(() => ({ melden }), [melden]);
  const bloecke = useMemo(() => (karte ? [{ ...karte.block, id: `ft-${karte.id}-${seed}` } as Block] : []), [karte, seed]);

  const weiter = (ausgang?: Ausgang) => {
    if (ausgang) setErgebnisse((x) => [...x, ausgang]);
    if (zeit.current) clearTimeout(zeit.current);
    puffer.current = [];
    setRueck(null);
    setI((x) => x + 1);
  };

  if (!karte) {
    const zahl = (a: Ausgang) => ergebnisse.filter((x) => x === a).length;
    const zeilen: [Ausgang, string][] = [
      ["gelernt", t.sumGelernt],
      ["weiter", t.sumWeiter],
      ["morgen", t.sumMorgen],
      ["uebersprungen", t.sumUebersprungen],
    ];
    return (
      <section className="panel stapel ft-fertig" data-test="ft-fertig" aria-live="polite">
        <h2 style={{ fontSize: 24 }}>{t.fertigTitel}</h2>
        <p style={{ margin: 0 }}>{t.fertigText(ergebnisse.filter((x) => x !== "uebersprungen").length)}</p>
        <ul className="ft-summe">
          {zeilen
            .filter(([a]) => a !== "uebersprungen" || zahl(a) > 0)
            .map(([a, text]) => (
              <li key={a} data-ausgang={a}>
                <b>{zahl(a)}</b>
                <span>{text}</span>
              </li>
            ))}
        </ul>
        <div className="reihe" style={{ gap: 8 }}>
          <Link href={fach ? `/uebungen/fehlerheft?fach=${encodeURIComponent(fach)}` : "/uebungen/fehlerheft"} className="knopf">
            {t.zurueck}
          </Link>
        </div>
        {schritt && (
          // Fehler kommen morgen wieder → heute im Fehlerheft in Ruhe anschauen; alles richtig → ein neues Übungsset
          <NaechsterSchritt
            vorschlag={vorschlagWaehlen({
              richtig: zahl("gelernt") + zahl("weiter"),
              gesamt: ergebnisse.filter((x) => x !== "uebersprungen").length,
              ziel: { titel: UEBEN_TEXTE[sprache].schritt.neuesSet, href: fach ? `/uebungen/neu?fach=${encodeURIComponent(fach)}` : "/uebungen/neu", art: "set" },
              fehlerHref: fach ? `/uebungen/fehlerheft?fach=${encodeURIComponent(fach)}` : "/uebungen/fehlerheft",
              training: false,
            })}
          />
        )}
      </section>
    );
  }

  const prozent = Math.round((i / karten.length) * 100);
  return (
    <section className="stapel ft-ablauf">
      <div className="panel ft-leiste">
        <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
          <b data-test="ft-fortschritt">{t.fortschritt(i + 1, karten.length)}</b>
          <span className="ft-stufe" title={t.stufeTitel}>
            <StufenPunkte stufe={karte.stufe} max={maxStufe} />
            {t.stufe(karte.stufe, maxStufe)}
          </span>
        </div>
        <div className="ft-balken" role="progressbar" aria-valuemin={0} aria-valuemax={karten.length} aria-valuenow={i} aria-label={t.fortschritt(i, karten.length)}>
          <span style={{ width: `${prozent}%` }} />
        </div>
        {karte.titel && <span className="leise klein">{karte.titel}</span>}
      </div>
      <div key={karte.id} className="ft-aufgabe">
        <UebungsKontext.Provider value={kontext}>
          <BloeckeAnzeige bloecke={bloecke} materialien={{}} />
        </UebungsKontext.Provider>
      </div>
      {rueck ? (
        <div className={`panel ft-rueck ${rueck.ausgang}`} role="status" aria-live="polite" data-test="ft-rueck">
          <div className="stapel" style={{ gap: 2 }}>
            <b>{rueck.ausgang === "gelernt" ? t.gelerntJetzt : rueck.ausgang === "morgen" ? t.nochNicht : t.richtig}</b>
            <span className="klein">{rueck.ausgang === "morgen" ? t.morgenWieder : rueck.ausgang === "weiter" && rueck.tage ? `${t.stufe(rueck.stufe, maxStufe)} · ${t.wiederIn(rueck.tage)}` : ""}</span>
          </div>
          <button type="button" className="knopf" onClick={() => weiter()} autoFocus>
            {i + 1 < karten.length ? t.weiter : t.ergebnis}
          </button>
        </div>
      ) : (
        <div className="reihe ft-unten" style={{ gap: 8, justifyContent: "space-between" }}>
          {SELBST.includes(karte.block.typ) ? (
            <span className="reihe" style={{ gap: 8 }}>
              <span className="leise klein">{t.selbst}</span>
              <button type="button" className="knopf geist klein" onClick={() => void auswerten(karte, true, null)}>
                {t.konnteIch}
              </button>
              <button type="button" className="knopf geist klein" onClick={() => void auswerten(karte, false, null)}>
                {t.nochNichtKnopf}
              </button>
            </span>
          ) : (
            <span className="leise klein">{karte.block.typ === "rechnen" ? t.neueZahlen : ""}</span>
          )}
          <button type="button" className="knopf geist klein" onClick={() => weiter("uebersprungen")}>
            {t.ueberspringen}
          </button>
        </div>
      )}
    </section>
  );
}

/** Kleine Punkte für die Leitner-Stufe (●●○○) */
export function StufenPunkte({ stufe, max }: { stufe: number; max: number }) {
  return (
    <span className="ft-punkte" aria-hidden>
      {Array.from({ length: max }, (_, k) => (
        <i key={k} className={k < stufe ? "an" : ""} />
      ))}
    </span>
  );
}

/** KI-Knopf „Ähnliche Aufgaben üben“ (id = ein Eintrag, sonst die fälligen/offenen Fehler des Fachs) */
export function AehnlicheKnopf({ id = null, fach = null, text, plus = null, klein = true, geist = true }: { id?: number | null; fach?: string | null; text: string; plus?: string | null; klein?: boolean; geist?: boolean }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  return (
    <div className="reihe ft-ki" style={{ gap: 8 }}>
      <button
        type="button"
        className={`knopf${klein ? " klein" : ""}${geist ? " geist" : ""}`}
        disabled={laeuft}
        data-test={id === null ? "ft-aehnlich" : "ft-aehnlich-eintrag"}
        onClick={() =>
          starten(async () => {
            setMeldung(null);
            const r = await aehnlicheAufgabenAktion(id, fach);
            if (r.ok && r.id) router.push(`/uebungen/${r.id}`);
            else setMeldung(r.text);
          })
        }
      >
        {laeuft ? t.wirdGebaut : text}
        {plus && !laeuft && <PlusAbzeichen titel={plus} />}
      </button>
      {meldung && (
        <span className="meldung fehler klein" role="status" data-test="ft-ki-hinweis">
          {m(meldung)}
          <KiZustimmenLink text={meldung} />
        </span>
      )}
    </div>
  );
}
