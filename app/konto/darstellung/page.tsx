import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import BewegungWahl from "@/components/wow/BewegungWahl";
import { AppAbschnitt } from "@/components/AppHinweis";
import { schalterAn } from "@/lib/schalter";
import BereichKopf from "../BereichKopf";
import KontoSymbol from "../KontoSymbol";
import { kontoNutzer } from "../konto-daten";

export const metadata: Metadata = { title: "Darstellung und Hilfe – Mein Konto" };

export default async function DarstellungSeite() {
  const ich = await kontoNutzer();
  // Etappe 17 (Schalter „app_installieren“): Abschnitt „Prepped als App“
  const app = !ich.demo && !ich.ansichtVon && (await schalterAn("app_installieren", ich));
  return (
    <div className="konto-seite">
      <BereichKopf slug="darstellung" />
      <section className="konto-karte sprung-ziel" id="einstellungen">
        <div>
          <h2>Farbmodus</h2>
          <p className="leise klein">Automatisch richtet sich nach deinem Gerät (hell am Tag, dunkel wenn dein Handy auf dunkel steht).</p>
        </div>
        <FarbmodusWahl mitText />
      </section>
      <section className="konto-karte" id="bewegung">
        <div>
          <h2>Bewegung</h2>
          <p className="leise klein">Kleine Animationen, etwa beim Abhaken oder wenn der Tutor nachdenkt. „Ruhig“ schaltet sie ab, „Wie Gerät“ folgt der Einstellung „Bewegung reduzieren“ deines Geräts.</p>
        </div>
        <BewegungWahl />
      </section>
      {app && (
        <section className="konto-karte sprung-ziel" id="app">
          <div>
            <h2>Prepped als App</h2>
            <p className="leise klein">Leg Prepped auf den Startbildschirm deines Handys – dann startet es wie eine App, ohne Browser-Leiste.</p>
          </div>
          <AppAbschnitt />
        </section>
      )}
      <section className="konto-karte" id="hilfe">
        <h2>Hilfe</h2>
        <div className="konto-zeilen">
          <Link href="/?tour=1" className="konto-zeile konto-zeile-link">
            <span className="konto-sym-box">
              <KontoSymbol name="tour" />
            </span>
            <span className="konto-zeile-text">
              <b>Tour nochmal ansehen</b>
              <span>Die kurze Einführung vom ersten Mal</span>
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
              <b>Hilfe-Seiten</b>
              <span>Antworten auf häufige Fragen</span>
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
