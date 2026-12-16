import "./schritte.css";
import type { Metadata } from "next";
import Link from "next/link";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import LeerZustand from "@/components/LeerZustand";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { MAX_AUFGABE, referenzLesen, schrittePfad } from "@/lib/schritt-loesen";
import { aufgabeLaden, kiSperre } from "@/lib/schritt-loesen-server";
import Loesen from "./Loesen";
import { TEXTE } from "./texte";
import { KiJetztZustimmen } from "@/components/KiZustimmen";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { searchParams: Promise<{ aufgabe?: string; quelle?: string; block?: string; nr?: string; werte?: string }> };

/**
 * „Schritt für Schritt selbst lösen“ (Schalter „schritt_loesen“): Aufgabe eintippen oder über eine Referenz mitbringen
 * (lib/schritt-loesen.ts), dann Zeile für Zeile rechnen. Die Musterlösung bleibt am Server; der Rechenweg nur im Browser.
 */
export default async function SchritteSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text={t.privat} />
      </main>
    );
  }
  const q = await searchParams;
  const referenz = referenzLesen(q);
  const geladen = referenz ? await aufgabeLaden(ich, referenz) : null;
  const text = typeof q.aufgabe === "string" ? q.aufgabe.trim().slice(0, MAX_AUFGABE) : "";
  const sperre = await kiSperre(ich);
  // bei jeder neuen Adresse frisch anfangen
  const schluessel = JSON.stringify([q.aufgabe, q.quelle, q.block, q.nr, q.werte]);

  return (
    <main className="seite schritte-seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> {t.titel}
        </p>
        <h1>
          {t.h1}
          <span className="mark">{t.h1Mark}</span> <BetaAbzeichen />
        </h1>
        <p className="lead">{t.lead}</p>
      </header>

      {referenz && !geladen && (
        <p className="meldung fehler" role="status">
          {t.nichtGefunden}
        </p>
      )}

      {sperre ? (
        <section className="panel stapel schritte-sperre" data-schritte-sperre={sperre.art}>
          {(geladen || text) && (
            <div className="stapel" style={{ gap: 4 }}>
              <span className="leise klein">{t.aufgabe}</span>
              <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{geladen?.angabe ?? text}</p>
            </div>
          )}
          <p style={{ margin: 0 }}>{sperre.text}</p>
          {sperre.art === "einwilligung" && (
            <div className="reihe">
              <KiJetztZustimmen className="knopf" />
            </div>
          )}
          {sperre.art === "eltern" && (
            <div className="reihe">
              <Link className="knopf geist" href="/konto">
                {t.zumKonto}
              </Link>
            </div>
          )}
        </section>
      ) : (
        <Loesen
          key={schluessel}
          start={geladen ? geladen.angabe : text}
          referenz={geladen ? referenz : null}
          quelleTitel={geladen?.titel ?? null}
          zurueck={geladen?.zurueck ?? null}
          naechste={geladen?.naechste ? schrittePfad({ referenz: geladen.naechste }) : null}
        />
      )}
    </main>
  );
}
