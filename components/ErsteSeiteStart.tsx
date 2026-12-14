"use client";
/**
 * Mitmach-Tutorial „Deine erste Seite“ (lib/erste-seite.ts) auf Heute:
 *   - ErsteSeiteStart: das Fenster beim ersten Login statt der Tour – „Ja, erste Seite bauen“ (→ /erste-seite), „Nur kurz
 *     umschauen“ (die bisherige Tour, components/Tour.tsx) oder „Später“ (Karte „Weitermachen“).
 *   - ErsteSeiteKarte: die Karte „Weitermachen“ oben auf Heute, bis die Seite fertig ist oder man sie ausblendet.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ersteSeiteFertig, ersteSeiteSpaeter } from "@/app/erste-seite/aktionen";
import { TEXTE } from "@/app/erste-seite/texte";
import Ikon from "@/components/Ikon";
import { useSprache } from "@/components/SprachKontext";
import Tour, { type TourWissen } from "@/components/Tour";
import "@/components/erste-seite.css";

export function ErsteSeiteStart({ rolle, vorname, wissen }: { rolle: "mitglied" | "lehrkraft"; vorname: string; wissen: TourWissen }) {
  const router = useRouter();
  const t = TEXTE[useSprache()].start;
  const [was, setWas] = useState<"frage" | "tour" | "weg">("frage");
  const [, starten] = useTransition();
  const erster = useRef<HTMLButtonElement>(null);
  const sie = rolle === "lehrkraft";

  useEffect(() => {
    if (was === "frage") erster.current?.focus();
  }, [was]);

  if (was === "tour") return <Tour rolle={rolle} vorname={vorname} erzwungen={false} wissen={wissen} />;
  if (was === "weg") return null;
  const spaeter = () =>
    starten(async () => {
      setWas("weg");
      await ersteSeiteSpaeter();
      router.refresh();
    });
  return (
    <div className="ers-dimm" role="dialog" aria-modal="true" aria-labelledby="es-start-titel" data-test="es-start" onKeyDown={(e) => e.key === "Escape" && spaeter()}>
      <div className="sticker lime gerade ers-start">
        <span className="ers-zaehler">{t.zaehler}</span>
        <h2 id="es-start-titel">{sie ? t.titelLehrkraft(vorname) : t.titelSchueler(vorname)}</h2>
        <p>{sie ? t.textLehrkraft : t.textSchueler}</p>
        <div className="ers-wahl">
          <button ref={erster} type="button" className="haupt" data-test="es-start-bauen" onClick={() => router.push("/erste-seite")}>
            <span className="ers-sym">
              <Ikon name="plus" />
            </span>
            <b>{t.bauen}</b>
            <small>{sie ? t.bauenKleinSie : t.bauenKlein}</small>
          </button>
          <button type="button" data-test="es-start-tour" onClick={() => setWas("tour")}>
            <span className="ers-sym">
              <Ikon name="pfeil" />
            </span>
            <b>{t.umschauen}</b>
            <small>{t.umschauenKlein}</small>
          </button>
        </div>
        <div className="reihe" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="ers-spaeter" data-test="es-start-spaeter" onClick={spaeter}>
            {t.spaeter}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ErsteSeiteKarte({ lehrkraft, laeuft }: { lehrkraft: boolean; laeuft: boolean }) {
  const router = useRouter();
  const t = TEXTE[useSprache()].karte;
  const [weg, setWeg] = useState(false);
  const [, starten] = useTransition();
  if (weg) return null;
  return (
    <section className="ers-weiter-karte" data-test="es-karte" aria-label={lehrkraft ? t.titelSie : t.titel}>
      <span className="ers-sym">
        <Ikon name={laeuft ? "sanduhr" : "funken"} />
      </span>
      <div className="stapel" style={{ gap: 2 }}>
        <b>{lehrkraft ? t.titelSie : t.titel}</b>
        <span className="leise klein">{laeuft ? (lehrkraft ? t.laeuftSie : t.laeuft) : lehrkraft ? t.textSie : t.text}</span>
      </div>
      <div className="reihe">
        <Link href="/erste-seite" className="knopf lime klein" data-test="es-karte-weiter">
          {t.weiter}
        </Link>
        <button
          type="button"
          className="knopf geist klein"
          onClick={() =>
            starten(async () => {
              setWeg(true);
              await ersteSeiteFertig();
              router.refresh();
            })
          }
        >
          {t.weg}
        </button>
      </div>
    </section>
  );
}
