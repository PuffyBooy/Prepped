import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import ErklaerKnopf from "@/components/ErklaerKnopf";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import { faecherLesen } from "@/lib/inhalte";
import { zuletztGelernt } from "@/lib/start";
import { inhaltOptionen } from "@/lib/zugang";
import { mitMatura, vorneZuerst } from "@/lib/schulform";
import { schulformFuer } from "@/lib/schulform-server";
import { nutzerPflicht } from "@/lib/session";
import { fehlerheftLesen, setsLesen } from "@/lib/uebungen";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { plusAnzeige } from "@/lib/plaene";
import { funktionAn } from "@/lib/funktion-pflicht";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import SeitenHinweis from "@/components/SeitenHinweis";
import FunktionsTipp from "@/components/FunktionsTipp";
import TutorSeitenchat, { seitenchatKontext } from "@/components/TutorSeitenchat";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumMitZeitIn, TEXTE } from "./texte";
import { TEXTE as SCHRITTE_TEXTE } from "./schritte/texte";
import { TEXTE as ERKLAER_TEXTE } from "./erklaeren/texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].uebersicht.titel };
}

/** Eigene Übungssets und das Fehlerheft. Nur die Person selbst sieht sie. */
export default async function UebungenSeite() {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].uebersicht;
  const STATUS = t.status;
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text={t.privat} />
      </main>
    );
  }
  const [sets, offen, faecher, plus] = await Promise.all([setsLesen(ich.id), fehlerheftLesen(ich.id), faecherLesen({ auchUnsichtbare: true }), plusAnzeige(ich)]);
  const fachName = (slug: string) => faecher.find((f) => f.slug === slug)?.name ?? slug;
  const zuletzt = await zuletztGelernt(ich.id, await faecherLesen(await inhaltOptionen(ich)), 6);
  // Probeschularbeit – nur mit Schalter. Welle 1 (20.12.): Notenrechner, Dranbleiben, Probe-Matura und Wissenslandkarte haben keine Kachel mehr (Menü Lernen, Heute, Matura-Seite, Fachseite) (lib/schalter.ts)
  const probeAn = await funktionAn("probeschularbeit");
  // Schalter simulationen: Galerie „Simulationen zum Ausprobieren“
  const simAn = await funktionAn("simulationen");
  const genetikAn = await funktionAn("genetik");
  const erklaerAn = await funktionAn("erklaer_zurueck");
  // „Schritt für Schritt lösen“ (Schalter schritt_loesen)
  const schrittAn = await funktionAn("schritt_loesen");
  const ts = SCHRITTE_TEXTE[sprache];
  const schulform = await schulformFuer(ich);

  // Kacheln: Schulform (lib/schulform.ts) sortiert nur vor – Mittelschule: Matura nach hinten, Schulen mit Matura: gleich nach „Neu“
  const kachelListe: { id: string; kachel: ReactNode }[] = [
    { id: "neu", kachel: (
      <Link href="/uebungen/neu" className="uebung-kachel haupt">
        <span className="uebung-kachel-symbol" aria-hidden>
          <Ikon name="funken" />
        </span>
        <b>{t.neuTitel} {plus.plus.ki_uebungen && <PlusAbzeichen titel={plus.titel} />}</b>
        <span>{t.neuText}</span>
      </Link>
    ) },
    { id: "matura", kachel: (
      <Link href="/uebungen/matura" className="uebung-kachel">
        <span className="uebung-kachel-symbol" aria-hidden>
          <Ikon name="matura" />
        </span>
        <b>{t.maturaTitel} {plus.plus.matura && <PlusAbzeichen titel={plus.titel} />}</b>
        <span>{t.maturaText}</span>
      </Link>
    ) },
    { id: "fehlerheft", kachel: (
      <Link href="/uebungen/fehlerheft" className="uebung-kachel">
        <span className="uebung-kachel-symbol" aria-hidden>
          <Ikon name="stift" />
        </span>
        <b>{t.fehlerheftTitel}</b>
        <span>{t.fehlerheftText(offen.length)}</span>
      </Link>
    ) },
    { id: "probeschularbeit", kachel: probeAn && (
        <Link href="/uebungen/probeschularbeit" className="uebung-kachel" data-test="einstieg-probeschularbeit">
          <span className="uebung-kachel-symbol" aria-hidden>
            <Ikon name="uhr" />
          </span>
          <b>
            {t.probeTitel} {plus.plus.probetest && <PlusAbzeichen titel={plus.titel} />} <BetaAbzeichen />
          </b>
          <span>{t.probeText}</span>
        </Link>
    ) },
    { id: "erklaeren", kachel: erklaerAn && (
        <Link href="/uebungen/erklaeren" className="uebung-kachel" data-test="einstieg-erklaer-zurueck">
          <span className="uebung-kachel-symbol" aria-hidden>
            <Ikon name="mikrofon" />
          </span>
          <b>
            {ERKLAER_TEXTE[sprache].titel} <BetaAbzeichen />
          </b>
          <span>{ERKLAER_TEXTE[sprache].kachelText}</span>
        </Link>
    ) },
    { id: "simulationen", kachel: simAn && (
        <Link href="/uebungen/simulationen" className="uebung-kachel" data-test="einstieg-simulationen">
          <span className="uebung-kachel-symbol" aria-hidden>
            <Ikon name="play" />
          </span>
          <b>
            {t.simTitel} <BetaAbzeichen />
          </b>
          <span>{t.simText}</span>
        </Link>
    ) },
    { id: "genetik", kachel: genetikAn && (
        <Link href="/uebungen/genetik" className="uebung-kachel" data-test="einstieg-genetik">
          <span className="uebung-kachel-symbol" aria-hidden>
            <Ikon name="stoff" />
          </span>
          <b>
            {t.genetikTitel} <BetaAbzeichen />
          </b>
          <span>{t.genetikText}</span>
        </Link>
    ) },
    { id: "schritte", kachel: schrittAn && (
        <Link href="/uebungen/schritte" className="uebung-kachel" data-test="einstieg-schritte">
          <span className="uebung-kachel-symbol" aria-hidden>
            <Ikon name="formel" />
          </span>
          <b>
            {ts.titel} <BetaAbzeichen />
          </b>
          <span>{ts.kachelText}</span>
        </Link>
    ) },
  ];
  const istMatura = (id: string) => id === "matura" || id === "probe-matura";
  const kacheln =
    schulform === "ms"
      ? vorneZuerst(kachelListe, (k) => !istMatura(k.id))
      : mitMatura(schulform)
        ? vorneZuerst(kachelListe, (k) => k.id === "neu" || istMatura(k.id))
        : kachelListe;

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker">{t.kicker}</p>
        <h1>
          <span className="mark">{t.titel}</span>
        </h1>
      </header>

      <SeitenHinweis id="uebungen">{t.hinweis}</SeitenHinweis>
      <FunktionsTipp ort="uebungen" ich={ich} />

      <div className="uebung-kacheln">
        {kacheln
          .filter((k) => k.kachel)
          .map((k) => (
            <Fragment key={k.id}>{k.kachel}</Fragment>
          ))}
      </div>

      <section className="panel stapel erklaer-kasten" aria-label={t.erklaerLabel}>
        <div className="stapel" style={{ gap: 4 }}>
          <h2 className="reihe" style={{ margin: 0, gap: 10 }}>
            <span className="ikon-kachel" aria-hidden>
              <Ikon name="mikrofon" />
            </span>
            {t.erklaerTitel}
          </h2>
          <p className="leise" style={{ margin: 0 }}>
            {t.erklaerText}
          </p>
        </div>
        {zuletzt.length === 0 ? (
          <p className="leise klein" style={{ margin: 0 }}>
            {t.erklaerLeer(<Link href="/faecher">{t.faecher}</Link>)}
          </p>
        ) : (
          <div className="reihe" style={{ gap: 8 }}>
            {zuletzt.map(({ thema, fach }) => (
              <ErklaerKnopf key={thema.id} fach={fach.slug} thema={thema.titel} className="start-chip erklaer-chip">
                {thema.titel}
              </ErklaerKnopf>
            ))}
          </div>
        )}
      </section>

      <section className="stapel" style={{ gap: 10 }}>
        <h2>{t.meineSets}</h2>
        {sets.length === 0 ? (
          <LeerZustand ikon="ziel" text={t.keineSets} knopf={{ href: "/uebungen/neu", text: t.setBauen }} />
        ) : (
          <ul className="wunsch-liste">
            {sets.map((s) => (
              <li key={s.id} className="wunsch">
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{fachName(s.fach)}</span>
                  <span className="leise klein mono">{datumMitZeitIn(s.aktualisiertAm, sprache)}</span>
                  {STATUS[s.status] && <span className={`abzeichen${s.status === "fehler" ? " warn" : ""}`}>{STATUS[s.status]}</span>}
                </div>
                <Link href={`/uebungen/${s.id}`} className="wunsch-text" style={{ fontWeight: 700 }}>
                  {s.titel}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {/* Seitenchat zum ganzen Stoff – „Erklär's mir“ oben startet dann hier statt auf /tutor */}
      <TutorSeitenchat nutzer={ich} plus={plus} {...seitenchatKontext(null)} />
    </main>
  );
}
