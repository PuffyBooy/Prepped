import type { Metadata } from "next";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import Link from "next/link";
import RechtsRahmen, { inhaltAus } from "@/components/oeffentlich/RechtsRahmen";
import { betreiberArt, betreiberLesen, PLATZHALTER, STANDARD_BLATTLINIE } from "@/lib/rechtliches";
import { BEV_LIZENZ_URL, BEV_QUELLE_URL, bevNamensnennung } from "@/lib/bev-adressen";
import { adressenStichtag } from "@/lib/schulen";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE, type AbschnittId } from "./texte";
import Englisch from "./englisch";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/impressum", sprache });
}

function Zeile({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </>
  );
}

/**
 * Impressum: Informationspflichten nach § 5 E-Commerce-Gesetz (ECG), Offenlegung nach § 25 Mediengesetz (MedienG),
 * bei Unternehmen auch § 14 UGB. Welche Angaben nötig sind, hängt davon ab, wer Prepped betreibt (Admin → Impressum).
 * Englisch (/en/imprint): Übersetzung in englisch.tsx, nur zur Information – bei Änderungen dort mitziehen.
 */
export default async function ImpressumSeite() {
  const [b, adressStand, sprache] = await Promise.all([betreiberLesen(), adressenStichtag(), spracheAktuell()]);
  const t = TEXTE[sprache];
  const art = betreiberArt(b);
  const fehlt = (w: string | null) => w ?? <span className="leise">{PLATZHALTER}</span>;
  const ids: AbschnittId[] = ["betreiber", "offenlegung", "haftung", "links", "urheberrecht", "dsa", "quellen", ...(b.hosting ? ["hosting" as const] : [])];
  const inhalt = inhaltAus(ids, t.inhalt);
  const rolle = art === "schule" ? "Schule" : art === "verein" ? "Verein" : art === "unternehmen" ? "Unternehmen" : "Betreiber";

  return (
    <RechtsRahmen sprache={sprache} aktiv="impressum" titel={t.titel} lead={t.lead} inhalt={inhalt}>
      {sprache === "en" ? (
        <Englisch b={b} art={art} adressStand={adressStand} />
      ) : (
        <>
          <section className="stapel" id="betreiber">
            <h2>Medieninhaber und Betreiber</h2>
            <dl className="rechts-liste">
              <Zeile name={rolle}>
                <b>{fehlt(b.name)}</b>
                {b.beschreibung && (
                  <>
                    <br />
                    {b.beschreibung}
                  </>
                )}
              </Zeile>
              <Zeile name={art === "privat" ? "Anschrift" : "Sitz"}>{fehlt(b.adresse)}</Zeile>
              <Zeile name="E-Mail">
                {b.email ? (
                  <a href={`mailto:${b.email}`} className="mono">
                    {b.email}
                  </a>
                ) : (
                  fehlt(null)
                )}
              </Zeile>
              {b.telefon && <Zeile name="Telefon">{b.telefon}</Zeile>}
              {art === "verein" && (
                <>
                  <Zeile name="ZVR-Zahl">{fehlt(b.zvr)}</Zeile>
                  <Zeile name="Vertretungsbefugt">{fehlt(b.vertretung)}</Zeile>
                </>
              )}
              {art === "unternehmen" && (
                <>
                  {b.vertretung && <Zeile name="Geschäftsführung">{b.vertretung}</Zeile>}
                  {b.firmenbuch && (
                    <Zeile name="Firmenbuch">
                      {b.firmenbuch}
                      {b.firmenbuchgericht ? `, ${b.firmenbuchgericht}` : ""}
                    </Zeile>
                  )}
                  {b.uid && <Zeile name="UID-Nummer">{b.uid}</Zeile>}
                  {b.aufsicht && <Zeile name="Aufsichtsbehörde">{b.aufsicht}</Zeile>}
                  {b.kammer && <Zeile name="Kammer">{b.kammer}</Zeile>}
                </>
              )}
              {art === "schule" && (
                <>
                  <Zeile name="Schulleitung">{fehlt(b.vertretung)}</Zeile>
                  {b.schulkennzahl && <Zeile name="Schulkennzahl">{b.schulkennzahl}</Zeile>}
                  <Zeile name="Schulerhalter">{fehlt(b.schulerhalter)}</Zeile>
                </>
              )}
            </dl>
            <p className="leise klein" style={{ margin: 0 }}>
              Schnell erreichbar per E-Mail{b.telefon ? " oder Telefon" : ""}. Schulen können uns auch über das <Link href="/fuer-schulen#anfrage">Anfrageformular</Link>{" "}
              schreiben.
            </p>
          </section>

          <section className="stapel" id="offenlegung">
            <h2>Offenlegung nach § 25 Mediengesetz</h2>
            <dl className="rechts-liste">
              <Zeile name="Medieninhaber">
                {fehlt(b.name)}, {fehlt(b.adresse)}
              </Zeile>
              <Zeile name={art === "unternehmen" ? "Unternehmensgegenstand" : "Zweck"}>
                {art === "unternehmen" ? fehlt(b.gegenstand) : (b.gegenstand ?? "Betrieb einer Lernplattform für den Unterricht")}
              </Zeile>
              <Zeile name="Grundlegende Richtung">{b.blattlinie ?? STANDARD_BLATTLINIE}</Zeile>
            </dl>
          </section>

          <section className="stapel" id="haftung">
            <h2>Haftung für Inhalte</h2>
            <p>
              Die Lernmaterialien werden sorgfältig erstellt – von Lehrkräften und zum Teil mit Hilfe von KI. Trotzdem können sie Fehler enthalten und
              ersetzen nicht den Unterricht: Maßgeblich ist, was im Unterricht und in den Unterlagen der Lehrkraft steht.
            </p>
            <p>
              Antworten des KI-Tutors, KI-gebaute Übungen und Podcasts werden automatisch erzeugt und können falsch sein. Sie sind eine Lernhilfe und
              keine Bewertung – Noten vergeben nur Lehrkräfte.
            </p>
          </section>

          <section className="stapel" id="links">
            <h2>Links zu anderen Seiten</h2>
            <p>
              Lernseiten können Links zu anderen Websites enthalten (z. B. GeoGebra, Wikipedia, Videos). Für deren Inhalte sind die jeweiligen Anbieter
              verantwortlich. Bei Hinweisen auf rechtswidrige Inhalte entfernen wir den Link sofort – bitte schreib uns.
            </p>
          </section>

          <section className="stapel" id="urheberrecht">
            <h2>Urheberrecht</h2>
            <p>
              Lernseiten, Übungen und Materialien sind urheberrechtlich geschützt und zum Lernen in Prepped gedacht. Weitergeben, veröffentlichen
              oder verkaufen ist nur mit Zustimmung der Lehrkraft, der Person, die sie erstellt hat, bzw. des Medieninhabers erlaubt (Details in den{" "}
              <Link href="/nutzungsbedingungen#inhalte">Nutzungsbedingungen</Link>). Wer meint, dass hier Material ohne Erlaubnis verwendet wird,
              schreibt uns bitte – wir prüfen das umgehend.
            </p>
          </section>

          <section className="stapel" id="dsa">
            <h2>Kontaktstelle und Meldungen</h2>
            <p>
              Zentrale Kontaktstelle nach Art. 11 und 12 der Verordnung über digitale Dienste (Digital Services Act) für Behörden und für Nutzer:innen:{" "}
              {b.email ? (
                <a href={`mailto:${b.email}`} className="mono">
                  {b.email}
                </a>
              ) : (
                fehlt(null)
              )}{" "}
              (auf Deutsch oder Englisch). Rechtswidrige Inhalte kannst du dort oder auf Lernseiten über „Fehler melden“ melden – wie wir
              damit umgehen, steht in den <Link href="/nutzungsbedingungen#melden">Nutzungsbedingungen</Link>.
            </p>
          </section>

          <section className="stapel" id="quellen">
            <h2>Quellen und Lizenzen</h2>
            <ul>
              <li>
                <b>Schulverzeichnis:</b> Namen und Orte der Schulen stammen aus „Schulen in Österreich“. Datenquelle: Statistik Austria –{" "}
                <a href="https://data.statistik.gv.at" target="_blank" rel="noopener noreferrer">
                  data.statistik.gv.at
                </a>
                , Lizenz{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">
                  CC BY 4.0
                </a>
                . Für die Suche aufbereitet.
              </li>
              <li>
                <b>Schuladressen:</b>{" "}
                <a href={BEV_QUELLE_URL} target="_blank" rel="noopener noreferrer">
                  {adressStand ? bevNamensnennung(adressStand) : "© Österreichisches Adressregister (BEV)"}
                </a>
                , Lizenz{" "}
                <a href={BEV_LIZENZ_URL} target="_blank" rel="noopener noreferrer">
                  CC BY 4.0
                </a>
                . Den Schulen zugeordnet und für die Suche aufbereitet.
              </li>
              <li>
                <b>Formelsammlung:</b> Formelsammlung Mathematik (SRDP). Quelle: Bundesministerium für Bildung,{" "}
                <a href="https://www.matura.gv.at/" target="_blank" rel="noopener noreferrer">
                  matura.gv.at
                </a>
                , Lizenz{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">
                  CC BY 4.0
                </a>
                ; Darstellung angepasst (Kapitel-Sprünge). Keine offizielle Fassung.
              </li>
              <li>
                <b>Bilder aus freien Quellen:</b> Manche Lernseiten zeigen gemeinfreie oder frei lizenzierte Bilder (CC0, CC BY, CC BY-SA) aus{" "}
                <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener noreferrer nofollow">
                  Wikimedia Commons
                </a>
                , der{" "}
                <a href="https://images.nasa.gov/" target="_blank" rel="noopener noreferrer nofollow">
                  NASA Image and Video Library
                </a>{" "}
                und weiteren Sammlungen. Titel, Urheber, Quelle und Lizenz stehen jeweils direkt unter dem Bild; die Bilder liegen auf unserem
                Server und werden nur verkleinert, nicht verändert. Suche mit{" "}
                <a href="https://openverse.org/" target="_blank" rel="noopener noreferrer nofollow">
                  Openverse
                </a>
                , nicht von Openverse empfohlen. Ein Bild verletzt Rechte? „Bild melden“ unter dem Bild.
              </li>
              <li>
                <b>Schriften:</b> Inter, Inter Tight, JetBrains Mono und Literata unter der SIL Open Font License 1.1 (Lizenztexte unter{" "}
                <span className="mono">/fonts/</span>).
              </li>
              <li>
                <b>Formeln:</b> KaTeX, MIT-Lizenz. <b>Suche nach Bedeutung:</b> Modell „multilingual-e5-small“ (intfloat), MIT-Lizenz – läuft auf
                unserem eigenen Server.
              </li>
            </ul>
          </section>

          {b.hosting && (
            <section className="stapel" id="hosting">
              <h2>Hosting</h2>
              <p>{b.hosting}</p>
            </section>
          )}

          <p className="leise klein">
            Siehe auch: <Link href="/datenschutz">Datenschutzerklärung</Link> · <Link href="/nutzungsbedingungen">Nutzungsbedingungen</Link>
          </p>
        </>
      )}
    </RechtsRahmen>
  );
}
