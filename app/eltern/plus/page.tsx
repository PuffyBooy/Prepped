import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Ikon from "@/components/Ikon";
import { planNach } from "@/lib/plaene";
import { FUNKTIONS_LISTE } from "@/lib/plaene-katalog";
import { link, type Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { elternAnfrageLesen } from "@/lib/zahlung-dienst";
import type { ElternAnfrageAnzeige } from "@/lib/zahlung-vertrag";
import { TEXTE as PLAN_TEXTE } from "@/app/konto/plan/texte";
import { elternKasseStarten } from "./aktionen";
import { TEXTE } from "./texte";
import "./eltern-plus.css";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: false } };
}

type Props = { searchParams: Promise<{ t?: string; fehler?: string }> };

/** Anfrage lesen – ein Fehler (oder Schalter aus) zählt wie ein ungültiger Link */
async function anfrageSicher(token: string): Promise<ElternAnfrageAnzeige | null> {
  if (!token || token.length > 200) return null;
  try {
    return await elternAnfrageLesen(token);
  } catch {
    return null;
  }
}

/** Was Plus mehr kann als Gratis (aus den Plänen in der Datenbank), mit Namen in der Sprache der Seite */
async function plusPunkte(sprache: Sprache): Promise<string[]> {
  const t = TEXTE[sprache];
  const namen = PLAN_TEXTE[sprache].funktionen;
  try {
    const [plus, gratis] = await Promise.all([planNach("plus"), planNach("gratis")]);
    const pf = (plus?.flags ?? {}) as Record<string, boolean>;
    const gf = (gratis?.flags ?? {}) as Record<string, boolean>;
    const pl = (plus?.limits ?? {}) as Record<string, number>;
    const gl = (gratis?.limits ?? {}) as Record<string, number>;
    const punkte = (pl.tutor_fragen_tag ?? 0) > (gl.tutor_fragen_tag ?? 0) ? [t.tutorMehr] : [];
    for (const f of FUNKTIONS_LISTE) if (pf[f] && !gf[f]) punkte.push(namen[f]);
    return punkte;
  } catch {
    return FUNKTIONS_LISTE.map((f) => namen[f]);
  }
}

/**
 * Bezahlen für Plus (Schalter „bezahlen“): Ziel des Links aus der Mail an die Eltern (/eltern/plus?t=…), ohne Login
 * (proxy.ts: öffentlich). Zeigt Vorname des Kindes, was Plus kann, Preis und die zwei Häkchen (FAGG § 18). Die Kasse
 * öffnet erst der Knopf (POST) – nicht schon das Öffnen des Links (Mail-Scanner).
 */
export default async function ElternPlusSeite({ searchParams }: Props) {
  const { t: token = "", fehler } = await searchParams;
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const anfrage = await anfrageSicher(token);
  const zustand = !anfrage ? "ungueltig" : anfrage.stand;
  const punkte = anfrage?.stand === "offen" ? await plusPunkte(sprache) : [];
  const fehlerText = fehler ? t.fehler[fehler] : null;

  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel ep-karte" data-eltern-plus={zustand}>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="tag">{t.tag}</span>
          {anfrage?.testmodus && (
            <span className="abzeichen warn" title={t.testHinweis} data-testmodus="">
              {t.testmodus}
            </span>
          )}
        </div>
        {!anfrage || anfrage.stand !== "offen" ? (
          <>
            <h1>{t.stand[zustand].titel}</h1>
            <p className="leise">{t.stand[zustand].text}</p>
          </>
        ) : (
          <>
            <h1>{t.frage(anfrage.kindVorname)}</h1>
            <p>{t.einleitung(anfrage.kindVorname)}</p>
            <section className="panel ep-plus" aria-labelledby="ep-was">
              <h2 id="ep-was">{t.wasPlus}</h2>
              <ul className="ep-liste">
                {punkte.map((p) => (
                  <li key={p}>
                    <Ikon name="haken" groesse={16} strich={3} />
                    {p}
                  </li>
                ))}
              </ul>
              <div className="ep-preis" data-plus-preis="">
                {t.preis(anfrage.preis.betrag, PLAN_TEXTE[sprache].bezahlen.intervall(anfrage.preis.intervall))}
              </div>
              <p className="leise klein">{t.bedingungen}</p>
            </section>
            <form action={elternKasseStarten} className="stapel" style={{ gap: 10 }}>
              <input type="hidden" name="token" value={token} />
              <label className="haken ep-haken">
                <input type="checkbox" name="sofortBeginnen" value="ja" required />
                <span>{t.sofort}</span>
              </label>
              <label className="haken ep-haken">
                <input type="checkbox" name="widerrufVerzicht" value="ja" required />
                <span>{t.widerruf}</span>
              </label>
              <p className="leise klein">
                {t.mehrIn}{" "}
                <a href={link(sprache, "/nutzungsbedingungen")} target="_blank" rel="noopener">
                  {t.nutzungsbedingungen}
                </a>{" "}
                {t.und}{" "}
                <a href={link(sprache, "/datenschutz")} target="_blank" rel="noopener">
                  {t.datenschutz}
                </a>
                .
              </p>
              {anfrage.testmodus && <p className="klein leise">{t.testHinweis}</p>}
              {fehlerText && (
                <p className="meldung fehler klein" role="alert">
                  {fehlerText}
                </p>
              )}
              <button type="submit" className="knopf" id="eltern-plus-kasse" style={{ justifySelf: "start" }}>
                {t.zurKasse} <Ikon name="pfeil" groesse={16} />
              </button>
            </form>
          </>
        )}
        <Link href="/" className="leise klein" style={{ justifySelf: "start" }}>
          {t.wasIst}
        </Link>
      </div>
    </main>
  );
}
