import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { KEIN_ABO, oeffentlicheLage, startphaseOeffentlich, UNTER14_TEXT } from "@/lib/oeffentlich";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";

export async function generateMetadata(): Promise<Metadata> {
  const sp = await startphaseOeffentlich();
  return oeffentlicheSeite({
    titel: "Preise: Gratis, Plus und Schul-Plan · Prepped",
    beschreibung: sp
      ? `Prepped ist in der Startphase bis ${sp.bis} komplett gratis, auch Plus. Danach bleibt der Gratis-Plan. Dazu Gruppen-Pass, Gründer-Vorteil, Schul-Plan und Angebote für Schulträger.`
      : "Prepped: Gratis-Plan, Plus, Gruppen-Pass, Schul-Plan und Angebote für Schulträger.",
    pfad: "/preise",
  });
}

/**
 * Preise (Etappe 6). Plan-Karten so gebaut, dass später echte Preise (monatlich/jährlich) eingesetzt werden können;
 * bis dahin „Preis folgt“. Alles zur Startphase nur, solange sie läuft (Datum aus dem Admin).
 */
export default async function PreiseSeite() {
  const { sp, demo, unter14 } = await oeffentlicheLage();
  return (
    <OeffentlicherRahmen seite="preise" familie="f1" aktiv="preise">
    <section className="o-held-seite" aria-labelledby="titel">
      <div className="o-innen">
        <div>
          {sp && (
            <a className="o-etikett" href="#gruender" data-startphase="">
              <span className="o-punkt" />
              <span>Startphase läuft bis {sp.bis}</span>
            </a>
          )}
          {sp ? (
            <h1 id="titel">
              <span className="o-zeile">Alles gratis.</span>
              <span className="o-zeile">
                <span className="o-mark">
                  Auch Plus.
                  <MarkHaken />
                </span>
              </span>
            </h1>
          ) : (
            <h1 id="titel">
              <span className="o-zeile">Gratis lernen.</span>
              <span className="o-zeile">
                <span className="o-mark">
                  Plus für mehr.
                  <MarkHaken />
                </span>
              </span>
            </h1>
          )}
          {sp ? (
            <p className="o-unter" data-startphase="">
              Bis <b>{sp.bis}</b> ist alles gratis.
              {sp.gruenderMonate > 0 && (
                <>
                  {" "}
                  Wer sich bis dahin registriert, bekommt danach <b>{sp.gruenderMonate} Monate Plus</b>.
                </>
              )}{" "}
              {KEIN_ABO}
            </p>
          ) : (
            <p className="o-unter">Der Gratis-Plan reicht für den Alltag. Plus ist für die heiße Phase vor Schularbeit und Matura.</p>
          )}
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {"Kostenlos starten "}
              <Pfeil />
            </Link>
            <a className="o-knopf o-hell" href="#vergleich">
              Pläne vergleichen
            </a>
          </div>
          {sp && unter14 && <small className="o-u14">{UNTER14_TEXT}</small>}
        </div>
        {sp && (
        <div className="o-ticket-buehne" aria-hidden="true">
          <div className="o-ticket">
            <div className="o-ticket-l">
              <span className="o-klabel">Startphase-Ticket</span>
              <b>
                Alles drin.
                <br />
                0 €.
              </b>
              <ul>
                <li>
                  <Ok />
                  KI-Tutor, 50 Fragen am Tag
                </li>
                <li>
                  <Ok />
                  Probetest, Matura, Podcast
                </li>
                <li>
                  <Ok />
                  Foto prüfen, mündlich üben
                </li>
              </ul>
            </div>
            <div className="o-ticket-r" data-startphase="">
              <small>gültig bis</small>
              <strong>{sp.tagMonat}</strong>
              <em>{sp.jahr}</em>
            </div>
          </div>
          {sp.gruenderMonate > 0 && (
          <div className="o-gruender-sticker">
            <span className="o-klabel">
              <span className="o-box" style={{ fontSize: "15px", borderWidth: "1.5px" }}>
                <svg viewBox="0 0 24 24">
                  <use href="#h" />
                </svg>
              </span>
              Gründer-Vorteil
            </span>
            <b>+{sp.gruenderMonate} Monate Plus geschenkt</b>
            <p>Für alle, die sich bis {sp.kurz} registrieren.</p>
          </div>
          )}
        </div>
        )}
      </div>
    </section>
    <section className="o-abschnitt" id="plaene" aria-labelledby="t-plaene">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              Pläne
            </span>
            <h2 id="t-plaene">
              {"Für dich. Für deine "}
              <span className="o-hl">Schule.</span>
            </h2>
          </div>
          <p className="o-lead">
            Gratis reicht für den Alltag. Plus ist für die heiße Phase vor Schularbeit und Matura. Schulen bekommen Plus für alle.
          </p>
        </div>
        <div className="o-umschalt-zeile">
          <div className="o-umschalter" role="group" aria-label="Abrechnung (Preise folgen)">
            <span className="o-an">Monatlich</span>
            <span>Jährlich</span>
          </div>
          <span className="o-chip-o">{sp ? "Preise für Plus folgen vor Ende der Startphase" : "Preise für Plus folgen"}</span>
        </div>
        <div className="o-plaene4">
          <article className="o-plan">
            <div>
              <span className="o-fuer">Für alle</span>
              <h3>Gratis</h3>
            </div>
            <div>
              <div className="o-preis-gross">0 €</div>
              <p className="o-preis-unter">Grundfunktionen</p>
            </div>
            <div className="o-trenner" />
            <ul>
              <li>
                <Ok />
                KI-Tutor: 10 Fragen pro Tag
              </li>
              <li>
                <Ok />
                3 Lernstapel pro Monat
              </li>
              <li>
                <Ok />
                Lernseiten und Lernkarten aus deinem Stoff
              </li>
              <li>
                <Ok />
                Checkliste vor jeder Schularbeit
              </li>
              <li>
                <Ok />
                Gruppen, Challenges, Kalender
              </li>
            </ul>
            <Link className="o-knopf o-hell" href="/registrieren">
              Kostenlos starten
            </Link>
          </article>
          <article className="o-plan o-plus o-nacht">
            {sp && <span className="o-plan-stempel">JETZT GRATIS</span>}
            <div>
              <span className="o-fuer">Für die heiße Phase</span>
              <h3>Plus</h3>
            </div>
            <div>
              <div className="o-preis-gross o-text">Preis folgt</div>
              {sp && (
                <p className="o-preis-unter" data-startphase="">
                  bis {sp.kurz} gratis für alle
                </p>
              )}
            </div>
            <div className="o-trenner" />
            <ul>
              <li>
                <Ok />
                KI-Tutor: 50 Fragen pro Tag
              </li>
              <li>
                <Ok />
                Foto deiner Rechnung prüfen
              </li>
              <li>
                <Ok />
                Mündlich abfragen lassen
              </li>
              <li>
                <Ok />
                Eigene Übungen mit KI
              </li>
              <li>
                <Ok />
                Probetest mit Note, Matura-Training
              </li>
              <li>
                <Ok />
                Podcast und mehr Lernstapel
              </li>
            </ul>
            <Link className="o-knopf" href="/registrieren">
              {sp ? "Plus gratis nutzen" : "Kostenlos starten"}
            </Link>
          </article>
          <article className="o-plan o-schule o-farbig">
            <div>
              <span className="o-fuer">Für eine Schule</span>
              <h3>Schul-Plan</h3>
            </div>
            <div>
              <div className="o-preis-gross o-text">Auf Anfrage</div>
              <p className="o-preis-unter">pro Schule, nicht pro Kind</p>
            </div>
            <div className="o-trenner" />
            <ul>
              <li>
                <Ok />
                Plus für alle bestätigten Schulmitglieder
              </li>
              <li>
                <Ok />
                Eigenes KI-Budget der Schule
              </li>
              <li>
                <Ok />
                Lehrkräfte geben Stoff frei
              </li>
              <li>
                <Ok />
                Eigene Schulseite auf Prepped
              </li>
            </ul>
            <Link className="o-knopf o-tinte" href="/fuer-schulen#anfrage">
              Schule anfragen
            </Link>
          </article>
          <article className="o-plan o-traeger o-farbig">
            <div>
              <span className="o-fuer">Für Schulen & Träger</span>
              <h3>Mehrere Schulen</h3>
            </div>
            <div>
              <div className="o-preis-gross o-text">Auf Anfrage</div>
              <p className="o-preis-unter">Schulverbund, Bildungsdirektion, Träger</p>
            </div>
            <div className="o-trenner" />
            <ul>
              <li>
                <Ok />
                Schul-Plan für alle eure Schulen
              </li>
              <li>
                <Ok />
                Vertrag zur Auftragsverarbeitung (AVV)
              </li>
              <li>
                <Ok />
                Eigene Ansprechperson
              </li>
            </ul>
            <Link className="o-knopf o-hell" href="/fuer-schulen#anfrage">
              Gespräch vereinbaren
            </Link>
          </article>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="gruppen-pass" aria-labelledby="t-gp" style={{ marginTop: "120px" }}>
      <div className="o-innen o-gp-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            Gruppen-Pass
          </span>
          <h2 id="t-gp">
            {"Zehn Leute. "}
            <span className="o-hl">Plus für alle.</span>
          </h2>
          <p className="o-lead">
            Hat eure Lerngruppe 10 Mitglieder mit bestätigter E-Mail, bekommen alle in der Gruppe Plus.
          </p>
          <ol className="o-gp-schritte">
            <li>
              <div>
                <b>Gruppe anlegen</b>
                <span>Für deine Klasse, deinen Kurs oder deine Lernrunde.</span>
              </div>
            </li>
            <li>
              <div>
                <b>Einladungslink teilen</b>
                <span>Per WhatsApp, Mail oder im Klassenchat.</span>
              </div>
            </li>
            <li>
              <div>
                <b>10 bestätigte Mitglieder</b>
                <span>Jede:r bestätigt die eigene E-Mail. Dann ist Plus für alle frei.</span>
              </div>
            </li>
          </ol>
        </div>
        <div className="o-gruppe" role="img" aria-label="Beispiel: Lerngruppe mit 8 von 10 bestätigten Mitgliedern, noch 2 bis zum Gruppen-Pass.">
          <span className="o-gp-sticker" aria-hidden="true">Noch 2, dann Plus!</span>
          <div className="o-gruppe-kopf">
            <span className="o-ava" style={{ background: "var(--lime)" }}>6B</span>
            <div>
              <b>6B · Mathe-Crew</b>
              <small>Lerngruppe · 8 Mitglieder</small>
            </div>
            <span className="o-chip-l">Gruppen-Pass</span>
          </div>
          <div className="o-mitglieder">
            <div className="o-mitglied">
              <i style={{ background: "#c6f432" }}>LM</i>
              Lena
            </div>
            <div className="o-mitglied">
              <i style={{ background: "#cfe6ff" }}>JK</i>
              Jonas
            </div>
            <div className="o-mitglied">
              <i style={{ background: "#ffd9bf" }}>AS</i>
              Aylin
            </div>
            <div className="o-mitglied">
              <i style={{ background: "#e3dcff" }}>MB</i>
              Max
            </div>
            <div className="o-mitglied">
              <i style={{ background: "#fff2a8" }}>SR</i>
              Sara
            </div>
            <div className="o-mitglied">
              <i style={{ background: "#cfe6ff" }}>TP</i>
              Tim
            </div>
            <div className="o-mitglied">
              <i style={{ background: "#ffd9bf" }}>NH</i>
              Nora
            </div>
            <div className="o-mitglied">
              <i style={{ background: "#c6f432" }}>EK</i>
              Emil
            </div>
            <div className="o-mitglied o-offen">
              <i>+</i>
              frei
            </div>
            <div className="o-mitglied o-offen">
              <i>+</i>
              frei
            </div>
          </div>
          <div className="o-gp-balken">
            <div>
              <span>Bestätigte Mitglieder</span>
              <b>8 / 10</b>
            </div>
            <div className="o-spur">
              <i />
            </div>
          </div>
          <div className="o-einladung">
            <span>prepped.at/g/mathe-crew-6b</span>
            <b>Link kopieren</b>
          </div>
        </div>
      </div>
    </section>
    {sp && sp.gruenderMonate > 0 && (
    <section className="o-abschnitt" id="gruender" aria-labelledby="t-gruender">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              Gründer-Vorteil
            </span>
            <h2 id="t-gruender">
              {"Früh dabei? "}
              <span className="o-hl">Lohnt sich.</span>
            </h2>
          </div>
          <p className="o-lead">
            Wer sich bis {sp.bis} registriert, bekommt nach der Startphase noch {sp.gruenderMonate} Monate Plus geschenkt. Automatisch, ohne Zahlungsdaten. Die {sp.gruenderMonate} Monate enden von selbst, es startet kein Abo.
          </p>
        </div>
        <div className="o-zeitleiste">
          <div className="o-zl-spur" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="o-zl-text">
            <div>
              <small>Heute</small>
              <b>Registrieren</b>
              <span>Mit E-Mail, in einer Minute.</span>
            </div>
            <div>
              <small>Bis {sp.kurz}</small>
              <b>
                <span className="o-hl-b">Startphase: alles gratis</span>
              </b>
              <span>Gratis und Plus für alle. Probier alles aus, so viel du willst.</span>
            </div>
            <div>
              <small>Danach</small>
              <b>{sp.gruenderMonate} Monate Plus</b>
              <span>Dein Gründer-Vorteil.</span>
            </div>
            <div>
              <small>Dann</small>
              <b>Du entscheidest</b>
              <span>Gratis-Plan bleibt, Plus nur, wenn du (bzw. deine Eltern) es aktiv buchst.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
    )}
    <section className="o-abschnitt" id="vergleich" aria-labelledby="t-vergleich">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              Vergleich
            </span>
            <h2 id="t-vergleich" className="o-h2-breit">
              {"Alles im "}
              <span className="o-hl">Vergleich.</span>
            </h2>
          </div>
          <p className="o-lead">Ehrlich und vollständig.{sp && " In der Startphase ist alles aus der Plus-Spalte für alle frei."}</p>
        </div>
        <p className="o-wisch-hinweis">Seitlich wischen für alle Pläne →</p>
        <div className="o-vg-huelle">
          <div className="o-vg-scroll">
            <table className="o-vg">
              <thead>
                <tr>
                  <th scope="col">Funktion</th>
                  <th scope="col">
                    <b>Gratis</b>
                    <small>0 €</small>
                  </th>
                  <th scope="col" className="o-sp-plus">
                    <b>Plus</b>
                    <small>Preis folgt</small>
                  </th>
                  <th scope="col">
                    <b>Schul-Plan</b>
                    <small>auf Anfrage</small>
                  </th>
                  <th scope="col">
                    <b>Schulen & Träger</b>
                    <small>auf Anfrage</small>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="o-gruppe-z">
                  <td colSpan={1}>Lernen</td>
                  <td />
                  <td className="o-sp-plus" />
                  <td />
                  <td />
                </tr>
                <tr>
                  <td>
                    Stoff hochladen
                    <small>Foto, PDF, Word, GoodNotes</small>
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Lernstapel pro Monat</td>
                  <td>
                    <span className="o-wert">3</span>
                  </td>
                  <td className="o-sp-plus">
                    <span className="o-wert">mehr</span>
                  </td>
                  <td>
                    <span className="o-wert">mehr</span>
                  </td>
                  <td>
                    <span className="o-wert">mehr</span>
                  </td>
                </tr>
                <tr>
                  <td>Lernseiten und Lernkarten aus deinem Stoff</td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Beim Hochladen auch Übungen und Probetests bauen</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Thema mit eigenem Hinweis neu bauen</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Podcast und Hörfassung</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr className="o-gruppe-z">
                  <td>KI-Tutor</td>
                  <td />
                  <td className="o-sp-plus" />
                  <td />
                  <td />
                </tr>
                <tr>
                  <td>Fragen pro Tag</td>
                  <td>
                    <span className="o-wert">10</span>
                  </td>
                  <td className="o-sp-plus">
                    <span className="o-wert">50</span>
                  </td>
                  <td>
                    <span className="o-wert">50</span>
                  </td>
                  <td>
                    <span className="o-wert">50</span>
                  </td>
                </tr>
                <tr>
                  <td>Kennt deinen Stoff, gibt Tipps statt Lösungen</td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>
                    Foto deiner Rechnung prüfen
                    <small>Heft, Arbeitsblatt oder Tafel</small>
                  </td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Mündlich abfragen</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr className="o-gruppe-z">
                  <td>Üben und Prüfen</td>
                  <td />
                  <td className="o-sp-plus" />
                  <td />
                  <td />
                </tr>
                <tr>
                  <td>Checkliste vor jeder Schularbeit</td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Eigene Übungen mit KI</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Probetest mit Note 1 bis 5</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Matura-Training</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr className="o-gruppe-z">
                  <td>Gemeinsam</td>
                  <td />
                  <td className="o-sp-plus" />
                  <td />
                  <td />
                </tr>
                <tr>
                  <td>Gruppen, Challenges, Prüfungskalender</td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>
                    Gruppen-Pass
                    <small>Plus für alle ab 10 bestätigten Mitgliedern</small>
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td className="o-sp-plus">
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr className="o-gruppe-z">
                  <td>Für Schulen</td>
                  <td />
                  <td className="o-sp-plus" />
                  <td />
                  <td />
                </tr>
                <tr>
                  <td>Plus für alle bestätigten Schulmitglieder</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Eigenes KI-Budget der Schule</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Mehrere Schulen gemeinsam</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Vertrag zur Auftragsverarbeitung (AVV)</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td>
                    <span className="o-wert" style={{ fontSize: "14px" }}>auf Anfrage</span>
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
                <tr>
                  <td>Eigene Ansprechperson</td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td className="o-sp-plus">
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td>
                    <span className="o-nein" aria-label="nicht enthalten">–</span>
                  </td>
                  <td>
                    <Ok label="enthalten" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {sp && (
          <div className="o-vg-fuss">
            <span>
              <Ok />
              <span style={{ display: "block" }}>
                Startphase: bis {sp.kurz} ist alles aus Plus gratis.
              </span>
            </span>
          </div>
          )}
        </div>
      </div>
    </section>
    <section className="o-abschnitt o-faq" id="faq" aria-labelledby="t-faq">
      <div className="o-innen o-faq-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            Fragen zu Preisen
          </span>
          <h2 id="t-faq">
            {"Kurz und "}
            <span className="o-hl">ehrlich.</span>
          </h2>
          <p className="o-lead">Auch für deine Eltern. Noch was offen? Schreib uns über Kontakt.</p>
        </div>
        <div>
          {sp ? (
            <>
              <details open>
                <summary>Was kostet Prepped jetzt?</summary>
                <p>
                  Nichts. In der Startphase bis {sp.bis} ist alles gratis, auch alle Plus-Funktionen. {KEIN_ABO}
                  {unter14 && ` ${UNTER14_TEXT}`}
                </p>
              </details>
              <details>
                <summary>Was passiert nach dem {sp.bis}?</summary>
                <p>
                  Den Gratis-Plan gibt es weiter. Für Plus gibt es dann einen Preis, den wir vorher hier bekannt geben.
                  {sp.gruenderMonate > 0 && ` Wenn du dich bis ${sp.bis} registriert hast, bekommst du zuerst noch ${sp.gruenderMonate} Monate Plus geschenkt. Ohne Zahlungsdaten, es startet kein Abo.`}
                </p>
              </details>
            </>
          ) : (
            <details open>
              <summary>Was kostet Prepped?</summary>
              <p>Der Gratis-Plan kostet nichts. Den Preis für Plus geben wir hier bekannt.</p>
            </details>
          )}
          <details>
            <summary>Wie funktioniert der Gruppen-Pass?</summary>
            <p>
              Sobald eine Lerngruppe 10 Mitglieder mit bestätigter E-Mail hat, bekommen alle in der Gruppe Plus.
            </p>
          </details>
          <details>
            <summary>Unsere Schule will Prepped. Wie geht das?</summary>
            <p>
              Mit dem Schul-Plan. Alle bestätigten Schulmitglieder bekommen Plus, und die Schule hat ein eigenes KI-Budget. Für mehrere Schulen oder eine Bildungsdirektion gibt es „Für Schulen & Träger“ mit AVV und eigener Ansprechperson.
            </p>
          </details>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band o-schluss" aria-labelledby="t-schluss">
      <div className="o-innen">
        <h2 id="t-schluss">
          <span className="o-nur-sr">Be prepped.</span>
          <span className="o-be" aria-hidden="true">
            Be
            <Logo hoehe={120} schlicht />
          </span>
        </h2>
        <div className="o-aktionen">
          <Link className="o-knopf" href="/registrieren">
            {"Kostenlos starten "}
            <Pfeil />
          </Link>
          {demo && (
            <Link className="o-knopf o-geist" href="/demo">
              Demo ohne Anmeldung
            </Link>
          )}
        </div>
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
