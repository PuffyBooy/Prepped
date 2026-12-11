"use client";
/**
 * „Erste Schritte“ oben auf Heute (Schüler:innen): vier Schritte mit Häkchen und Fortschrittsbalken. Der nächste offene
 * Schritt hat einen Rahmen und den lime Knopf. Verschwindet, wenn alles erledigt ist; „Ausblenden“ merkt sich das Konto
 * (user.hinweise_gesehen „erste-schritte“). Der Stand kommt aus lib/erste-schritte.ts.
 *
 * Idee 2 „Abhak-Moment“: Die Schritte werden woanders erledigt (Klasse beitreten, Foto hochladen …). Darum merkt sich
 * dieses Gerät den zuletzt gesehenen Stand (localStorage, pro Konto). Ist seitdem ein Schritt dazugekommen, bekommt er
 * beim nächsten Besuch auf Heute den kleinen Moment; ist damit alles erledigt, steht die Karte EINMAL als „Alles
 * erledigt“ da, mit Feier. Ohne gemerkten Stand (erster Besuch, anderes Gerät) und mit Schalter aus: wie vorher.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { hinweisGesehen } from "@/app/tour/aktionen";
import { wowAn } from "@/components/wow/bewegung";
import { abhakMoment, feiern } from "@/components/wow/feier";
import { HakenZeichen } from "@/components/wow/Haken";
import { useSprache } from "@/components/SprachKontext";
import { HINWEIS_TEXTE } from "@/components/hinweise-texte";

export type SchrittName = "klasse" | "foto" | "uebung" | "pruefung";

export const SCHRITTE: { k: SchrittName; titel: string; text: string; knopf: string; href: string }[] = [
  { k: "klasse", titel: "Klasse beitreten", text: "Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.", knopf: "Code eingeben", href: "/gruppen/beitreten" },
  { k: "foto", titel: "Mitschrift hochladen", text: "Foto vom Heft oder ein PDF – daraus übst du später.", knopf: "Hochladen", href: "/mitschriften" },
  { k: "uebung", titel: "Erste Übung machen", text: "Die KI baut dir ein paar Fragen zu einem Thema.", knopf: "Übung starten", href: "/uebungen/neu" },
  { k: "pruefung", titel: "Prüfung eintragen", text: "Dann zählt Heute runter und der Tutor weiß, was drankommt.", knopf: "Eintragen", href: "/pruefungen/eintragen" },
];

const standSchluessel = (nutzer: string) => `prepped:erste-schritte:${nutzer}`;
/** Konten, bei denen „alles erledigt“ in diesem Seitenleben schon gezeigt wurde (siehe useEffect) */
const FERTIG_GEZEIGT = new Set<string>();

export default function ErsteSchritte({ erledigt, nutzer }: { erledigt: Record<SchrittName, boolean>; nutzer: string }) {
  const router = useRouter();
  const t = HINWEIS_TEXTE[useSprache()].ersteSchritte;
  const feier = t.feier;
  const [weg, setWeg] = useState(false);
  // gerade eben alles erledigt (seit dem letzten Besuch): Karte einmal zeigen, mit Feier
  const [geradeFertig, setGeradeFertig] = useState(false);
  const [, starten] = useTransition();
  const karte = useRef<HTMLElement>(null);
  const fertig = SCHRITTE.filter((s) => erledigt[s.k]).length;
  const stand = SCHRITTE.filter((s) => erledigt[s.k])
    .map((s) => s.k)
    .join(",");

  useEffect(() => {
    // Wird die Karte kurz nach dem „alles erledigt“ neu eingehängt (z. B. weil React die Seite aktualisiert), soll sie
    // stehen bleiben statt zu verschwinden – ohne zweite Feier. Merker nur im Speicher: nach dem Neuladen ist sie weg.
    if (stand.split(",").length === SCHRITTE.length && FERTIG_GEZEIGT.has(nutzer) && wowAn()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGeradeFertig(true);
      return;
    }
    let vorher: string[] | null = null;
    try {
      const roh = localStorage.getItem(standSchluessel(nutzer));
      vorher = roh === null ? null : roh.split(",").filter(Boolean);
      localStorage.setItem(standSchluessel(nutzer), stand);
    } catch {
      /* privater Modus: kein Vergleich möglich, dann eben ohne Moment */
    }
    if (!vorher || !wowAn()) return;
    const neu = stand.split(",").filter((k) => k && !vorher.includes(k));
    if (neu.length === 0) return;
    const alles = stand.split(",").length === SCHRITTE.length;
    // Karte erst nach dem Laden zeigen (der Server kennt den gemerkten Stand nicht)
    if (alles) {
      setGeradeFertig(true);
      FERTIG_GEZEIGT.add(nutzer);
    }
    const uhr = setTimeout(() => {
      for (const k of neu) abhakMoment(karte.current?.querySelector(`[data-test="es-${k}"]`) ?? null);
      if (alles) feiern(karte.current?.querySelector(".es-kopf") ?? null, feier);
    }, 400);
    return () => clearTimeout(uhr);
  }, [nutzer, stand, feier]);

  if (weg || (fertig === SCHRITTE.length && !geradeFertig)) return null;
  const jetzt = SCHRITTE.find((s) => !erledigt[s.k]);
  return (
    <section ref={karte} className={`heute-karte es-karte${geradeFertig ? " es-fertig" : ""}`} aria-label={t.titel} data-test="erste-schritte">
      <div className="es-kopf">
        <h2>{geradeFertig ? t.allesErledigt : t.titel}</h2>
        <span className="es-stand" data-test="es-stand">
          {t.stand(fertig, SCHRITTE.length)}
        </span>
      </div>
      <div className="es-fort" role="progressbar" aria-label={t.fortschritt} aria-valuemin={0} aria-valuemax={SCHRITTE.length} aria-valuenow={fertig}>
        <i style={{ width: `${Math.max((fertig / SCHRITTE.length) * 100, 3)}%` }} />
      </div>
      <ol className="es-liste">
        {SCHRITTE.map((s) => {
          const f = erledigt[s.k];
          const j = s === jetzt;
          const st = t.schritte[s.k];
          return (
            <li key={s.k} className={`es-schritt${f ? " fertig" : ""}${j ? " jetzt" : ""}`} data-test={`es-${s.k}`} data-erledigt={f ? "ja" : "nein"}>
              <span className="es-titel">
                <span className={f ? "haken-box wow-haken-kasten" : "haken-box wow-haken-kasten leer"} aria-hidden>
                  <HakenZeichen />
                </span>
                <span>
                  {st.titel}
                  {f && <span className="sr-only">{t.erledigt}</span>}
                </span>
              </span>
              {!f && <p>{st.text}</p>}
              {!f && (
                <Link href={s.href} className={`knopf ${j ? "lime" : "geist"} klein`}>
                  {st.knopf}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      <div className="es-fuss">
        <button
          type="button"
          data-test="es-ausblenden"
          onClick={() => {
            setWeg(true);
            if (geradeFertig) return; // fertig: nur schließen, sie kommt ohnehin nicht wieder
            starten(async () => {
              await hinweisGesehen("erste-schritte").catch(() => {});
              router.refresh();
            });
          }}
        >
          {geradeFertig ? t.schliessen : t.ausblenden}
        </button>
      </div>
    </section>
  );
}
