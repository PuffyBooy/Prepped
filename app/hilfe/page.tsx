import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { HILFE, HILFE_GRUPPEN, hilfeGruppenFuer, type HilfeGruppe } from "@/lib/hilfe";
import { hilfeThemen } from "@/lib/hilfe-themen";
import { demoAn } from "@/lib/oeffentlich";
import { nutzerLesen } from "@/lib/session";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import HilfeListe, { AnleitungKarte } from "./HilfeListe";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Hilfe · Prepped",
  beschreibung: "Kurze Anleitungen zu Prepped: Lernseiten, Lernkarten, Übungen, Probetests, KI-Tutor und – für Lehrkräfte – Material hochladen und freigeben.",
  pfad: "/hilfe",
});

/** „Oft gesucht“ und „Am häufigsten gelesen“ (Vorlage) – Verweise auf Anleitungen in lib/hilfe.ts */
const OFT = [
  { text: "Passwort vergessen", id: "anmelden" },
  { text: "App installieren", id: "app" },
  { text: "Einladungslink", id: "einladen" },
  { text: "Abgabe abhaken", id: "abgaben" },
];
const BELIEBT = ["anmelden", "tutor", "app", "pruefungen", "einladen", "code-per-mail"];

/** Hilfe (Etappe 6, Vorlage hilfe): Anleitungen aus lib/hilfe.ts mit Suche und Themen. Auch ohne Login lesbar. */
export default async function HilfeSeite() {
  const [ich, demo] = await Promise.all([nutzerLesen(), demoAn()]);
  const gruppen: HilfeGruppe[] = ich ? hilfeGruppenFuer(ich.rolle) : ["schueler", "lehrkraft"];
  const themen = hilfeThemen(gruppen);
  const vorhanden = new Set(themen.flatMap((t) => t.liste.map((a) => a.id)));
  const beliebt = BELIEBT.map((id) => HILFE.find((a) => a.id === id)).filter((a) => a && vorhanden.has(a.id)) as typeof HILFE;
  const beispiel = beliebt[0];
  const beispielThema = themen.find((t) => t.liste.some((a) => a.id === beispiel?.id));

  return (
    <OeffentlicherRahmen seite="hilfe" familie="f2">
      <HilfeListe themen={themen} gruppen={gruppen.map((g) => ({ id: g, name: HILFE_GRUPPEN[g] }))} demo={demo} oft={OFT.filter((o) => vorhanden.has(o.id))} />

      {beliebt.length > 0 && (
        <section className="o-abschnitt" id="beliebt" aria-labelledby="t-beliebt">
          <div className="o-innen o-bl-raster">
            <div>
              <span className="o-kicker">
                <Ok />
                Beliebt
              </span>
              <h2 id="t-beliebt">
                {"Am häufigsten "}
                <span className="o-hl">gelesen.</span>
              </h2>
              <ol className="o-bl-liste">
                {beliebt.map((a, i) => (
                  <li key={a.id}>
                    <a href={`#${a.id}`}>
                      <span className="o-bl-nr">{String(i + 1).padStart(2, "0")}</span>
                      <span>
                        <b>{a.titel}</b>
                        <small>{a.kurz}</small>
                      </span>
                      <Pfeil />
                    </a>
                  </li>
                ))}
              </ol>
            </div>
            {beispiel && beispielThema && (
              <AnleitungKarte a={beispiel} thema={beispielThema.titel.split(" & ")[0]} gruppeName={HILFE_GRUPPEN[beispiel.gruppe]} mitId={false} />
            )}
          </div>
        </section>
      )}

      <section className="o-nacht o-nacht-band" id="kontakt" aria-labelledby="t-kontakt">
        <div className="o-innen">
          <div className="o-kopfzeile">
            <div>
              <span className="o-kicker">
                <Ok />
                Kontakt
              </span>
              <h2 id="t-kontakt">
                {"Nichts "}
                <span className="o-hl">gefunden?</span>
              </h2>
            </div>
            <p className="o-lead">Drei Wege zu einer Antwort. Der schnellste ist meistens der Tutor.</p>
          </div>
          <div className="o-kw-raster">
            <Link className="o-kw o-kw-lime" href="/tutor">
              <span className="o-kw-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
                  <path d="M9 11h.01M12 11h.01M15 11h.01" />
                </svg>
              </span>{" "}
              <h3>Frag den Tutor</h3> <p>Öffnet den Tutor. Er kennt Prepped und zeigt dir die passende Anleitung.</p>{" "}
              <span className="o-kw-los">
                {"Tutor öffnen "}
                <Pfeil />
              </span>
            </Link>
            <Link className="o-kw" href="/kontakt">
              <span className="o-kw-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="3" />
                  <path d="M4 7l8 6 8-6" />
                </svg>
              </span>{" "}
              <h3>Schreib uns</h3> <p>Für alles, was der Tutor nicht weiß. Ein Mensch antwortet.</p>{" "}
              <span className="o-kw-los">
                {"Zum Kontakt "}
                <Pfeil />
              </span>
            </Link>
            <div className="o-kw o-kw-still">
              <span className="o-kw-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                </svg>
              </span>{" "}
              <h3>Fehler melden</h3> <p>Etwas stimmt auf einer Lernseite nicht? Über „Fehler melden“ direkt dort, mit Bild.</p>
            </div>
          </div>
          <p className="o-kw-faq">
            {"Allgemeine Fragen zu Preisen und Datenschutz stehen im "}
            <Link href="/faq">FAQ</Link>.
          </p>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
