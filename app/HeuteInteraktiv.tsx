"use client";
/**
 * „Heute“ – Ausbau interaktives Lernen (Browser-Teile):
 *   RevancheKarte – Schalter „fehler_revanche“: ein fälliger Fehler zum direkt Lösen; richtig = eine Stufe weiter (wie im
 *     Fehler-Training), gelernt = Abhak-Moment (components/wow/feier.ts). „Später“ blendet sie für heute aus (Cookie).
 *   PlanHinweis – Schalter „plan_anpassen“: „Kein Stress, ich hab's auf Mi und Do verteilt“ mit Rückgängig (auch auf
 *     /uebungen/dranbleiben). Die kurze Animation steht in app/heute-interaktiv.css (nur mit Bewegung).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import { UebungsKontext, type UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { useSprache } from "@/components/SprachKontext";
import { abhakMoment, feiern } from "@/components/wow/feier";
import type { Block } from "@/lib/bloecke";
import { StufenPunkte } from "./uebungen/fehlerheft/training/TrainingTeile";
import { planPasstAktion, planZurueckAktion, revancheAntwortAktion } from "./heute-aktionen";
import { HEUTE_INTERAKTIV, REVANCHE_WEG_COOKIE } from "./heute-interaktiv-texte";

type Rueck = { art: "richtig" | "gelernt" | "falsch"; stufe: number; tage: number | null };

export function RevancheKarte({
  eintrag,
  seed,
  maxStufe,
  heute,
  mehr,
  beta,
}: {
  eintrag: { id: number; block: Block; titel: string; stufe: number };
  seed: string;
  maxStufe: number;
  heute: string;
  mehr: { href: string; text: string };
  beta: boolean;
}) {
  const t = HEUTE_INTERAKTIV[useSprache()].revanche;
  const [weg, setWeg] = useState(false);
  const [rueck, setRueck] = useState<Rueck | null>(null);
  const puffer = useRef<UebungsErgebnis[]>([]);
  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gemeldet = useRef(false);
  const karte = useRef<HTMLElement | null>(null);

  const auswerten = useCallback(
    async (richtig: boolean, falsch: UebungsErgebnis | null) => {
      if (gemeldet.current) return;
      gemeldet.current = true;
      const r = await revancheAntwortAktion(eintrag.id, richtig, falsch ? { frage: falsch.frage, deine: falsch.deine, loesung: falsch.loesung } : null).catch(() => null);
      const art: Rueck["art"] = !richtig ? "falsch" : r?.gelernt ? "gelernt" : "richtig";
      setRueck({ art, stufe: r?.stufe ?? eintrag.stufe, tage: r?.tage ?? null });
      if (art !== "falsch") {
        // Abhak-Moment bei jeder geglückten Revanche, die Feier, wenn der Fehler damit gelernt ist (nur mit Bewegung)
        abhakMoment(karte.current);
        if (art === "gelernt") feiern(karte.current);
      }
    },
    [eintrag.id, eintrag.stufe],
  );
  const melden = useCallback(
    (e: UebungsErgebnis) => {
      if (!e.blockId.startsWith(`rv-${eintrag.id}-`) || gemeldet.current) return;
      puffer.current.push(e);
      if (zeit.current) clearTimeout(zeit.current);
      zeit.current = setTimeout(() => {
        const liste = puffer.current;
        puffer.current = [];
        void auswerten(
          liste.every((x) => x.richtig),
          liste.find((x) => !x.richtig) ?? null,
        );
      }, 400);
    },
    [eintrag.id, auswerten],
  );
  const kontext = useMemo(() => ({ melden }), [melden]);
  const bloecke = useMemo(() => [{ ...eintrag.block, id: `rv-${eintrag.id}-${seed}` } as Block], [eintrag, seed]);

  if (weg) return null;
  return (
    <section ref={karte} id="heute-revanche" className="heute-karte rv-karte" aria-label={t.titel} data-test="heute-revanche" data-stufe={rueck?.stufe ?? eintrag.stufe}>
      <div className="heute-karte-kopf">
        <h2>
          {t.titel} {beta && <BetaAbzeichen />}
        </h2>
        <span className="ft-stufe klein" title={t.stufe(eintrag.stufe, maxStufe)}>
          <StufenPunkte stufe={rueck && rueck.art !== "falsch" ? rueck.stufe : eintrag.stufe} max={maxStufe} />
          <span className="sr-only">{t.stufe(eintrag.stufe, maxStufe)}</span>
        </span>
      </div>
      <p className="leise klein rv-unter">
        {t.unter}
        {eintrag.titel ? ` · ${eintrag.titel}` : ""}
        {eintrag.block.typ === "rechnen" ? ` ${t.neueZahlen}` : ""}
      </p>
      <div className="rv-aufgabe">
        <UebungsKontext.Provider value={kontext}>
          <BloeckeAnzeige bloecke={bloecke} materialien={{}} />
        </UebungsKontext.Provider>
      </div>
      {rueck ? (
        <div className={`rv-rueck ${rueck.art}`} role="status" aria-live="polite" data-test="heute-revanche-rueck" data-art={rueck.art}>
          <b>{rueck.art === "gelernt" ? t.gelernt : rueck.art === "falsch" ? t.falsch : t.richtig}</b>
          {rueck.art === "richtig" && <span className="klein">{t.weiter(rueck.stufe, maxStufe, rueck.tage)}</span>}
          <Link href={mehr.href} className="knopf geist klein">
            {mehr.text}
          </Link>
        </div>
      ) : (
        <div className="reihe rv-unten">
          <Link href={mehr.href} className="klein">
            {mehr.text} →
          </Link>
          <button
            type="button"
            className="knopf geist klein"
            aria-label={t.wegLabel}
            data-test="heute-revanche-weg"
            onClick={() => {
              document.cookie = `${REVANCHE_WEG_COOKIE}=${heute}; path=/; max-age=172800; samesite=lax`;
              setWeg(true);
            }}
          >
            {t.spaeter}
          </button>
        </div>
      )}
    </section>
  );
}

export function PlanHinweis({ pruefungRef, text, unter, aufHeute, beta }: { pruefungRef: string; text: string; unter: string; aufHeute: boolean; beta: boolean }) {
  const t = HEUTE_INTERAKTIV[useSprache()].plan;
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [stand, setStand] = useState<"offen" | "zurueck" | "weg">("offen");
  const [fehler, setFehler] = useState<string | null>(null);
  if (stand === "weg") return null;
  if (stand === "zurueck")
    return (
      <p className="meldung ok klein pa-zurueck" role="status" data-test="plan-hinweis-zurueck">
        {t.zurueckOk}
      </p>
    );
  return (
    <section className="pa-hinweis" aria-label={t.titel} role="status" data-test="plan-hinweis" data-pruefung={pruefungRef}>
      <span className="pa-pfeile" aria-hidden>
        <i />
        <i />
        <i />
      </span>
      <div className="pa-text">
        <b>
          {text} {beta && <BetaAbzeichen />}
        </b>
        <span className="leise klein">{unter}</span>
        {fehler && <span className="meldung fehler klein">{fehler}</span>}
      </div>
      <div className="reihe pa-knoepfe">
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft}
          data-test="plan-rueckgaengig"
          onClick={() =>
            starten(async () => {
              const r = await planZurueckAktion(pruefungRef);
              if (!r.ok) return setFehler(r.text || null);
              setStand("zurueck");
              router.refresh();
            })
          }
        >
          {t.rueckgaengig}
        </button>
        {aufHeute && (
          <Link href="/uebungen/dranbleiben" className="knopf geist klein">
            {t.zumPlan}
          </Link>
        )}
        <button
          type="button"
          className="knopf klein"
          disabled={laeuft}
          data-test="plan-passt"
          onClick={() =>
            starten(async () => {
              await planPasstAktion(pruefungRef);
              setStand("weg");
            })
          }
        >
          {t.passt}
        </button>
      </div>
    </section>
  );
}
