import "../etappe14.css";
import "./fehler-training.css";
import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import Md from "@/components/bloecke/Md";
import { nutzerPflicht } from "@/lib/session";
import { fehlerheftLesen, typischeFehler } from "@/lib/uebungen";
import { FEHLERARTEN, istFehlerart } from "@/lib/fehlerarten";
import { fachNamen } from "@/lib/inhalte";
import { FehlerLoeschen, FehlerSetKnopf, FehlerUeben } from "./FehlerTeile";
import WarumFalsch from "@/components/mitdenken/WarumFalsch";
import { PlusHinweis } from "@/components/PlusSperre";
import PlusSperre from "@/components/PlusSperre";
import { plusAnzeige } from "@/lib/plaene";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumKurzIn, datumMitZeitIn, fehlerart, TEXTE } from "../texte";
import { schalterAn } from "@/lib/schalter";
import { jetztMs } from "@/lib/start";
import { MAX_STUFE, trainingStand } from "@/lib/fehler-training";
import SchalterBeta from "@/components/SchalterBeta";
import SchrittLoesenKnopf from "@/components/schritt-loesen/SchrittLoesenKnopf";
import { AehnlicheKnopf, StufenPunkte } from "./training/TrainingTeile";
import { TEXTE as TRAINING_TEXTE } from "./training/texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].fehlerheft.titel };
}

type Props = { searchParams: Promise<{ fach?: string }> };

/** Alles, was man bei Übungen falsch hatte – zum gezielten Wiederholen. Etappe 14: für alle Fächer, mit Fach-Filter. */
export default async function FehlerheftSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].fehlerheft;
  const fa = (art: keyof typeof FEHLERARTEN) => fehlerart(art, FEHLERARTEN[art], sprache);
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text={t.privat} />
      </main>
    );
  }
  const [alleOffen, erledigt, typisch, namen, plus, training] = await Promise.all([fehlerheftLesen(ich.id), fehlerheftLesen(ich.id, true), typischeFehler(ich.id), fachNamen(), plusAnzeige(ich), schalterAn("fehler_training", ich)]);
  // Fehler-Training (Schalter „fehler_training“, lib/fehler-training.ts): Karte „Heute dran“ statt „Alle üben“, Stufe je Eintrag
  const tt = TRAINING_TEXTE[sprache];
  const stand = training ? await trainingStand(ich.id) : null;
  const jetzt = jetztMs();
  const istDran = (f: { faelligAm: Date | null }) => !f.faelligAm || f.faelligAm.getTime() <= jetzt;
  // Etappe 14: Fach je Eintrag (eigene Spalte, sonst aus dem Thema) – auch Matura und Probeschularbeit haben eins
  const fachVon = (f: { fach: string | null; themaId: string | null }) => f.fach || (f.themaId ?? "").split("/")[0] || "";
  const zaehler = new Map<string, number>();
  for (const f of alleOffen) zaehler.set(fachVon(f), (zaehler.get(fachVon(f)) ?? 0) + 1);
  const gewaehlt = (await searchParams).fach ?? "";
  const filter = zaehler.has(gewaehlt) ? gewaehlt : "";
  const offen = filter ? alleOffen.filter((f) => fachVon(f) === filter) : alleOffen;
  const fachName = (slug: string) => (slug ? (namen.get(slug) ?? slug) : t.ohneFach);
  // Etappe 3: gezielt üben (eigene Übungen mit KI) und Probe-Schularbeit (Probetest) sind Plus
  const abzeichen = (f: "ki_uebungen" | "probetest") => (plus.plus[f] ? plus.titel : null);
  // Fächer mit offenen Fehlern (für die Probe-Schularbeit)
  const faecher = [...new Set(offen.map(fachVon).filter(Boolean))].map((slug) => ({ slug, name: fachName(slug) }));
  const gruppen = new Map<string, typeof offen>();
  for (const f of offen) gruppen.set(f.titel || t.sonstiges, [...(gruppen.get(f.titel || t.sonstiges) ?? []), f]);
  const ueben = offen.filter((f) => f.block).slice(0, 40);
  const dran = training ? offen.filter((f) => f.block && istDran(f)).length : 0;

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> {t.titel}
        </p>
        <h1>
          <span className="mark">{t.titel}</span>
        </h1>
        <p className="lead">{training ? tt.lead : t.lead}</p>
      </header>

      {offen.length === 0 ? (
        <LeerZustand ikon="haken" text={t.leer} knopf={{ href: "/uebungen/neu", text: t.setBauen }} />
      ) : (
        <>
          {zaehler.size > 1 && (
            <nav className="reihe fehler-faecher" aria-label={t.filterLabel} style={{ gap: 8 }}>
              <Link href="/uebungen/fehlerheft" className={`chip-link${filter ? "" : " an"}`} aria-current={filter ? undefined : "page"}>
                {t.alleFaecher(alleOffen.length)}
              </Link>
              {[...zaehler.entries()]
                .sort((a, b) => fachName(a[0]).localeCompare(fachName(b[0]), "de"))
                .map(([slug, n]) => (
                  <Link key={slug || "ohne"} href={`/uebungen/fehlerheft?fach=${encodeURIComponent(slug)}`} className={`chip-link${filter === slug ? " an" : ""}`} aria-current={filter === slug ? "page" : undefined} data-fach={slug}>
                    {fachName(slug)} · {n}
                  </Link>
                ))}
            </nav>
          )}
          {training && stand ? (
            <section className="panel ft-karte" id="training" data-test="ft-karte">
              <div className="ft-karte-kopf">
                <h2>
                  {dran ? tt.heuteDran(dran) : tt.nichtsDran} <SchalterBeta schalter="fehler_training" />
                </h2>
                {dran > 0 && (
                  <Link href={filter ? `/uebungen/fehlerheft/training?fach=${encodeURIComponent(filter)}` : "/uebungen/fehlerheft/training"} className="knopf" data-test="ft-starten">
                    {tt.starten}
                  </Link>
                )}
              </div>
              <div className="ft-zahlen">
                <span className={`ft-zahl${dran > 0 ? " dran" : ""}`}>
                  <b data-test="ft-dran">{dran}</b>
                  <small>{tt.startKarteTitel}</small>
                </span>
                <span className="ft-zahl">
                  <b data-test="ft-woche">{stand.gelerntWoche}</b>
                  <small>{tt.gelerntWoche}</small>
                </span>
              </div>
              {dran === 0 && <p className="leise klein" style={{ margin: 0 }}>{stand.naechste ? tt.naechsterAm(datumKurzIn(stand.naechste, sprache)) : tt.allesGelernt}</p>}
              <div className="ft-ki-box">
                <span className="leise klein">{tt.aehnlichText}</span>
                {plus.frei.ki_uebungen ? (
                  <AehnlicheKnopf fach={filter || null} text={tt.aehnlich} plus={abzeichen("ki_uebungen")} geist={false} />
                ) : (
                  <PlusHinweis funktion="ki_uebungen" titel={plus.titel} text={tt.aehnlich} />
                )}
              </div>
            </section>
          ) : (
            <FehlerUeben eintraege={ueben.map((f) => ({ id: f.id, block: f.block!, titel: f.titel }))} fach={filter ? fachName(filter) : null} />
          )}
          {typisch.length > 0 && (
            <section className="panel fehler-typisch" id="typisch">
              <h2 style={{ fontSize: 20 }}>{t.typisch}</h2>
              <p className="leise klein" style={{ margin: 0 }}>
                {t.typischText}
              </p>
              <ul className="fehler-typisch-liste">
                {typisch.slice(0, 3).map((ty) => (
                  <li key={ty.art}>
                    <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
                      <b>{fa(ty.art).name}</b>
                      <span className="abzeichen warn">
                        {ty.gesamt}×{ty.offen ? t.offen(ty.offen) : ""}
                      </span>
                    </div>
                    <span className="klein">💡 {fa(ty.art).tipp}</span>
                    {ty.offen > 0 &&
                      (plus.frei.ki_uebungen ? (
                        <FehlerSetKnopf art={ty.art} text={t.gezielt(fa(ty.art).name)} plus={abzeichen("ki_uebungen")} />
                      ) : (
                        <PlusHinweis funktion="ki_uebungen" titel={plus.titel} text={t.gezielt(fa(ty.art).name)} />
                      ))}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {faecher.length > 0 && (
            <PlusSperre funktion="probetest" erlaubt={plus.frei.probetest} titel={plus.titel}>
              <section className="panel stapel" id="probe">
                <h2 style={{ fontSize: 20 }}>{t.probeTitel}</h2>
                <p className="leise klein" style={{ margin: 0 }}>
                  {t.probeText}
                </p>
                <FehlerSetKnopf art={null} faecher={faecher} text={t.probeBauen} plus={abzeichen("probetest")} />
              </section>
            </PlusSperre>
          )}
          {[...gruppen.entries()].map(([titel, liste]) => (
            <section key={titel} className="stapel" style={{ gap: 10 }}>
              <h2 style={{ fontSize: 20 }}>{titel}</h2>
              <ul className="wunsch-liste">
                {liste.map((f) => (
                  <li key={f.id} className="wunsch fehler-eintrag">
                    <div className="wunsch-kopf">
                      <span className="leise klein mono">{datumMitZeitIn(f.aktualisiertAm, sprache)}</span>
                      {f.wieOft > 1 && <span className="abzeichen warn">{t.malFalsch(f.wieOft)}</span>}
                      {f.fehlerart && istFehlerart(f.fehlerart) && <span className="abzeichen grau">{fa(f.fehlerart).name}</span>}
                      {f.tipps > 0 && <span className="abzeichen gold">{t.tipps(f.tipps)}</span>}
                      {training && (
                        <span className="abzeichen grau ft-stufe-abz" title={tt.stufeTitel} data-test="ft-stufe">
                          <StufenPunkte stufe={f.stufe} max={MAX_STUFE} />
                          {tt.stufe(f.stufe, MAX_STUFE)} · {istDran(f) ? tt.faelligHeute : tt.wiederAm(datumKurzIn(f.faelligAm, sprache))}
                        </span>
                      )}
                    </div>
                    <Md text={f.frage} />
                    <div className="fehler-vergleich klein">
                      <span>
                        {t.deineAntwort}<b className="fehler-falsch">{f.deine || "–"}</b>
                      </span>
                      <span>
                        {t.richtig}<b className="fehler-richtig">{f.loesung || "–"}</b>
                      </span>
                    </div>
                    {f.deine && f.loesung && !["aufgaben", "erklaeren"].includes(f.block?.typ ?? "") && <WarumFalsch frage={f.frage} deine={f.deine} richtig={f.loesung} />}
                    {/* „Schritt für Schritt lösen“ (Schalter schritt_loesen): Rechenaufgaben noch einmal selbst lösen, mit Tipps */}
                    {["rechnen", "aufgaben", "variante", "fehlersuche"].includes(f.block?.typ ?? "") && <SchrittLoesenKnopf aufgabe={f.frage} />}
                    {training && plus.frei.ki_uebungen && f.block ? (
                      <div className="reihe" style={{ gap: 8 }}>
                        <AehnlicheKnopf id={f.id} text={tt.dreiAehnliche} plus={abzeichen("ki_uebungen")} />
                        <FehlerLoeschen id={f.id} />
                      </div>
                    ) : (
                      <FehlerLoeschen id={f.id} />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {erledigt.length > 0 && (
        <details className="panel">
          <summary>{t.erledigt(erledigt.length)}</summary>
          <ul className="klein" style={{ paddingLeft: 18 }}>
            {erledigt.map((f) => (
              <li key={f.id}>
                {f.titel ? `${f.titel}: ` : ""}
                {f.frage.slice(0, 140)}
              </li>
            ))}
          </ul>
        </details>
      )}
      {(await hinweisOffen(ich, "fehlerheft")) && <SeitenTour id="fehlerheft" />}
    </main>
  );
}
