"use client";
/**
 * Schalter „zeit_plan“ (Regeln lib/zeit-plan.ts, Daten lib/dranbleiben-heute.ts): „Wie viel Zeit hast du heute?“ mit
 * 10 / 25 / 60 Min und darunter der fertige Plan. Alle drei Pläne kommen vom Server – die Wahl wechselt ohne Neuladen und
 * bleibt im Cookie (ZEIT_COOKIE) für das nächste Mal. Abgehakt wird nur im Browser (localStorage, je Tag).
 * `rechts`: die Karten „Bereit für die Tests“ und „Wochenziel“ (Server), rechts neben dem Plan bzw. darunter am Handy.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { useSprache } from "@/components/SprachKontext";
import { planSchluessel, ZEIT_COOKIE, ZEIT_STUFEN, type PlanSchritt, type ZeitStufe } from "@/lib/zeit-plan";
import { HEUTE_DRAN } from "./heute-dran-texte";

function abgehaktLesen(tag: string): Set<string> {
  try {
    const roh = JSON.parse(localStorage.getItem(planSchluessel(tag)) ?? "[]");
    return new Set(Array.isArray(roh) ? roh.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

/** Die Wahl fürs nächste Mal (der Server liest das Cookie beim ersten Anzeigen) */
function zeitMerken(z: ZeitStufe) {
  document.cookie = `${ZEIT_COOKIE}=${z}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

export default function ZeitPlan({ plaene, start, heute, beta, frage, rechts }: { plaene: Record<ZeitStufe, PlanSchritt[]>; start: ZeitStufe; heute: string; beta: boolean; frage?: string; rechts?: React.ReactNode }) {
  const t = HEUTE_DRAN[useSprache()].zeit;
  const [zeit, setZeit] = useState<ZeitStufe>(start);
  const [erledigt, setErledigt] = useState<Set<string>>(new Set());
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- erst im Browser bekannt (localStorage)
    setErledigt(abgehaktLesen(heute));
  }, [heute]);

  const plan = plaene[zeit];
  const fertig = plan.filter((s) => erledigt.has(s.id)).length;
  const erster = plan.find((s) => !erledigt.has(s.id));

  const waehlen = (z: ZeitStufe) => {
    setZeit(z);
    zeitMerken(z);
  };
  const haken = (id: string, an: boolean) => {
    const neu = new Set(erledigt);
    if (an) neu.add(id);
    else neu.delete(id);
    setErledigt(neu);
    try {
      localStorage.setItem(planSchluessel(heute), JSON.stringify([...neu]));
      // ältere Tage aufräumen
      for (const k of Object.keys(localStorage)) if (k.startsWith("prepped-zeitplan-") && k !== planSchluessel(heute)) localStorage.removeItem(k);
    } catch {
      /* privates Fenster – dann nur bis zum Neuladen */
    }
  };

  return (
    <section className="dran-band" aria-label={t.titel(zeit)} data-test="zeit-plan" data-zeit={zeit}>
      <div className="dran-frage">
        <p className="lead">{frage ? `${frage} ${t.frage}` : t.frage}</p>
        <div className="dran-zeiten" role="group" aria-label={t.wahlLabel}>
          {ZEIT_STUFEN.map((z) => (
            <button key={z} type="button" className={`dran-zeit${z === zeit ? " an" : ""}`} aria-pressed={z === zeit} onClick={() => waehlen(z)} data-test={`zeit-${z}`}>
              {t.min(z)}
            </button>
          ))}
        </div>
      </div>
      <div className="dran-raster">
        <div className="heute-karte zp-karte">
          <div className="zp-kopf">
            <h2>
              {t.titel(zeit)} {beta && <BetaAbzeichen />}
            </h2>
            <span className="leise" data-test="zeit-plan-stand" aria-live="polite">
              {t.erledigt(fertig, plan.length)}
            </span>
          </div>
          <div className="dran-balken" aria-hidden>
            <i style={{ width: `${plan.length ? Math.round((fertig / plan.length) * 100) : 0}%` }} />
          </div>
          <ol className="zp-schritte">
            {plan.map((s) => {
              const ab = erledigt.has(s.id);
              const kopf = `${s.fach || t.gemischt} · ${s.art === "fehler" ? t.kopf.fehler(Math.min(s.anzahl ?? 1, Math.max(1, Math.round(s.minuten / 2)))) : t.kopf[s.art]}`;
              const unter =
                s.art === "fehler"
                  ? t.unter.fehler(s.titel)
                  : s.art === "vokabeln"
                    ? t.unter.vokabeln(s.anzahl ?? 0)
                    : s.art === "wiederholen"
                      ? t.unter.wiederholen(s.titel, Boolean(s.neu))
                      : s.art === "lesen"
                        ? t.unter.lesen(s.titel, Boolean(s.neu))
                        : t.unter.quiz(s.titel);
              return (
                <li key={s.id} className={`zp-schritt${ab ? " ab" : ""}${s === erster ? " jetzt" : ""}`} data-test="zeit-schritt" data-art={s.art} data-tun={s.tun} data-erledigt={ab ? "" : undefined}>
                  <label className="zp-haken">
                    <input type="checkbox" checked={ab} onChange={(e) => haken(s.id, e.target.checked)} aria-label={t.abhaken(kopf)} />
                    <Link href={s.href} className="zp-titel">
                      {kopf}
                    </Link>
                  </label>
                  <span className="zp-unter">
                    <span data-test="zeit-minuten">{t.min(s.minuten)}</span> · {unter}
                  </span>
                  {s === erster && (
                    <Link href={s.href} className="knopf lime klein zp-los" data-test="zeit-los">
                      {t.los}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="leise klein zp-fuss">{erster ? t.fuss : t.fertig}</p>
        </div>
        {rechts && <div className="dran-rechts">{rechts}</div>}
      </div>
    </section>
  );
}
