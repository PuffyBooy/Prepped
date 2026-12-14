import "../etappe14.css";
import type { Metadata } from "next";
import Link from "next/link";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import LeerZustand from "@/components/LeerZustand";
import TageszielRing from "@/components/TageszielRing";
import "../../heute-interaktiv.css";
import { dranbleibenStand, lernplaeneLesen, planAnpassen } from "@/lib/dranbleiben";
import { istBeta, schalterAn } from "@/lib/schalter";
import { PlanHinweis } from "../../HeuteInteraktiv";
import { planHinweisText } from "../../heute-interaktiv-laden";
import { ZIEL_ARTEN } from "@/lib/dranbleiben-rechnen";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import { LernplanAnlegen, LernplanAnsicht, ZielWahl } from "./DranbleibenTeile";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumZahlen } from "../texte";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Etappe 14: Tagesziel mit Ring, Serie mit Joker-Tag, Lernplan rückwärts ab einer Prüfung. */
export default async function DranbleibenSeite() {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const WOCHENTAG = t.wochentag;
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text={t.privat} />
      </main>
    );
  }
  // Schalter „plan_anpassen“ (nur Schüler:innen, nicht in der Demo): ausgelassene Tage erst verteilen, dann anzeigen
  const anpassen = ich.rolle === "mitglied" && !ich.demo && (await schalterAn("plan_anpassen", ich));
  const [stand, plaene, pruefungen] = await Promise.all([dranbleibenStand(ich.id), anpassen ? planAnpassen(ich.id) : lernplaeneLesen(ich.id), pruefungenLesen(await inhaltOptionen(ich))]);
  const heute = heuteInWien();
  // höchstens ein Hinweis auf der Seite: der erste Plan mit neuer, noch nicht gesehener Verteilung
  const angepasst = anpassen ? plaene.find((p) => p.anpassung && !p.anpassung.gesehen) : undefined;
  const hinweis = angepasst ? planHinweisText(angepasst, heute, sprache) : null;
  const kommend = aufteilen(pruefungen).kommend.filter((p) => p.datum > heute && p.themen.length > 0);
  const ist = stand.ziel.art === "minuten" ? stand.heute.minuten : stand.heute.aufgaben;
  const einheit = t.einheit ? t.einheit[stand.ziel.art] : ZIEL_ARTEN[stand.ziel.art].name;

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> {t.titel}
        </p>
        <h1>
          <span className="mark">{t.titel}</span> <BetaAbzeichen />
        </h1>
        <p className="lead">{t.lead}</p>
      </header>

      <section className="sticker gerade tz-karte" data-test="tagesziel" aria-label={t.tagesziel}>
        <TageszielRing prozent={stand.prozent} ist={ist} ziel={stand.ziel.menge} art={stand.ziel.art} />
        <div className="tz-text">
          <span className="kicker">{t.heute}</span>
          <b data-test="tagesziel-text">
            {stand.heute.erreicht
              ? t.geschafft(ist, einheit)
              : t.stand(ist, stand.ziel.menge, einheit, Math.max(0, stand.ziel.menge - ist))}
          </b>
          <span className="leise klein">
            {stand.ziel.art === "minuten"
              ? t.zaehltMinuten
              : t.zaehltAufgaben}
          </span>
          <ZielWahl art={stand.ziel.art} menge={stand.ziel.menge} />
        </div>
      </section>

      <section className="app-kachel" aria-label={t.serie} data-test="serie">
        <div className="app-kachel-kopf">
          <h2>{t.serie}</h2>
          <span className="leise klein">{stand.jokerFrei ? t.jokerFrei : t.jokerWeg}</span>
        </div>
        <div className="reihe" style={{ gap: 18 }}>
          <span className="tz-zahl" data-test="serie-tage">
            {stand.serie}
          </span>
          <span>
            {t.tageInFolge(stand.serie)}
            <br />
            <span className="leise klein">{t.jokerText}</span>
          </span>
        </div>
        <div className="tz-serie" aria-label={t.letzte7}>
          {stand.woche.map((tag) => (
            <i
              key={tag.datum}
              className={`${tag.an ? "an" : tag.joker ? "joker" : ""}${tag.heute ? " heute" : ""}`}
              title={`${tag.datum}: ${tag.an ? t.tagStand.an : tag.joker ? t.tagStand.joker : tag.heute ? t.tagStand.laeuft : t.tagStand.aus}`}
              data-tag={tag.datum}
              data-stand={tag.an ? "an" : tag.joker ? "joker" : "aus"}
            >
              {tag.joker && !tag.an ? "❄" : WOCHENTAG[new Date(`${tag.datum}T00:00:00Z`).getUTCDay()]}
            </i>
          ))}
        </div>
      </section>

      <section className="stapel" aria-label={t.lernplanLabel}>
        <h2>{t.lernplanTitel}</h2>
        <p className="leise" style={{ margin: 0 }}>
          {t.lernplanText}
        </p>
        {kommend.length > 0 ? (
          <LernplanAnlegen pruefungen={kommend.map((p) => ({ id: p.id, text: `${p.fachName}: ${p.titel} (${datumZahlen(p.datum, sprache)})`, hatPlan: plaene.some((x) => x.pruefungRef === p.id) }))} />
        ) : (
          <LeerZustand
            ikon="pruefungen"
            titel={t.keinePruefung}
            text={t.keinePruefungText}
            knopf={{ href: "/pruefungen/eintragen", text: t.eintragen, ikon: "plus" }}
            neben={{ href: "/pruefungen", text: t.allePruefungen }}
          />
        )}
        {angepasst && hinweis && <PlanHinweis pruefungRef={angepasst.pruefungRef} text={hinweis.text} unter={hinweis.unter} aufHeute={false} beta={await istBeta("plan_anpassen")} />}
        {plaene.map((plan) => (
          <LernplanAnsicht key={plan.pruefungRef} plan={plan} heute={heute} anpassen={anpassen} />
        ))}
      </section>
    </main>
  );
}
