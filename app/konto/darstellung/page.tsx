import type { Metadata } from "next";
import Link from "next/link";
import AppSprachWahl from "@/components/AppSprachWahl";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import BewegungWahl from "@/components/wow/BewegungWahl";
import { AppAbschnitt } from "@/components/AppHinweis";
import { schalterAn } from "@/lib/schalter";
import { spracheAktuell } from "@/lib/sprache-server";
import BereichKopf from "../BereichKopf";
import KontoSymbol from "../KontoSymbol";
import { kontoNutzer } from "../konto-daten";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta.darstellung };
}

export default async function DarstellungSeite() {
  const ich = await kontoNutzer();
  const t = TEXTE[await spracheAktuell()].darstellung;
  // Etappe 17 (Schalter „app_installieren“): Abschnitt „Prepped als App“
  const app = !ich.demo && !ich.ansichtVon && (await schalterAn("app_installieren", ich));
  return (
    <div className="konto-seite">
      <BereichKopf slug="darstellung" />
      <section className="konto-karte sprung-ziel" id="einstellungen">
        <div>
          <h2>{t.farbmodus}</h2>
          <p className="leise klein">{t.farbmodusText}</p>
        </div>
        <FarbmodusWahl mitText />
      </section>
      <section className="konto-karte" id="sprache">
        <div>
          <h2>{t.sprache}</h2>
          <p className="leise klein">{t.spracheText}</p>
        </div>
        <AppSprachWahl className="konto-sprach-wahl" />
      </section>
      <section className="konto-karte" id="bewegung">
        <div>
          <h2>{t.bewegung}</h2>
          <p className="leise klein">{t.bewegungText}</p>
        </div>
        <BewegungWahl />
      </section>
      {app && (
        <section className="konto-karte sprung-ziel" id="app">
          <div>
            <h2>{t.app}</h2>
            <p className="leise klein">{t.appText}</p>
          </div>
          <AppAbschnitt />
        </section>
      )}
      <section className="konto-karte" id="hilfe">
        <h2>{t.hilfe}</h2>
        <div className="konto-zeilen">
          <Link href="/?tour=1" className="konto-zeile konto-zeile-link">
            <span className="konto-sym-box">
              <KontoSymbol name="tour" />
            </span>
            <span className="konto-zeile-text">
              <b>{t.tour}</b>
              <span>{t.tourText}</span>
            </span>
            <span className="konto-pfeil" aria-hidden>
              ›
            </span>
          </Link>
          <Link href="/hilfe" className="konto-zeile konto-zeile-link">
            <span className="konto-sym-box">
              <KontoSymbol name="hilfe" />
            </span>
            <span className="konto-zeile-text">
              <b>{t.hilfeSeiten}</b>
              <span>{t.hilfeText}</span>
            </span>
            <span className="konto-pfeil" aria-hidden>
              ›
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
