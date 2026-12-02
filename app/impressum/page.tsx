import type { Metadata } from "next";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import Link from "next/link";
import RechtsRahmen from "@/components/oeffentlich/RechtsRahmen";
import { betreiberArt, betreiberLesen, PLATZHALTER, STANDARD_BLATTLINIE } from "@/lib/rechtliches";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Impressum · Prepped",
  beschreibung: "Impressum und Offenlegung von Prepped: wer die Lernplattform betreibt und wie man den Betreiber erreicht.",
  pfad: "/impressum",
});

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
 */
export default async function ImpressumSeite() {
  const b = await betreiberLesen();
  const art = betreiberArt(b);
  const fehlt = (w: string | null) => w ?? <span className="leise">{PLATZHALTER}</span>;
  const inhalt = [
    ["betreiber", "Medieninhaber und Betreiber"],
    ["offenlegung", "Offenlegung nach § 25 Mediengesetz"],
    ["haftung", "Haftung für Inhalte"],
    ["links", "Links zu anderen Seiten"],
    ["urheberrecht", "Urheberrecht"],
    ...(b.hosting ? [["hosting", "Hosting"] as const] : []),
  ] as const;
  const rolle = art === "schule" ? "Schule" : art === "verein" ? "Verein" : art === "unternehmen" ? "Unternehmen" : "Betreiber";

  return (
    <RechtsRahmen aktiv="impressum" titel="Impressum" lead="Angaben nach § 5 E-Commerce-Gesetz und Offenlegung nach § 25 Mediengesetz." inhalt={inhalt}>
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
          Lernseiten, Übungen und Materialien sind urheberrechtlich geschützt und für den Unterricht an der jeweiligen Schule gedacht. Weitergeben,
          veröffentlichen oder verkaufen ist nur mit Zustimmung der Lehrkraft bzw. des Medieninhabers erlaubt. Wer meint, dass hier Material ohne
          Erlaubnis verwendet wird, schreibt uns bitte – wir prüfen das umgehend.
        </p>
      </section>

      {b.hosting && (
        <section className="stapel" id="hosting">
          <h2>Hosting</h2>
          <p>{b.hosting}</p>
        </section>
      )}

      <p className="leise klein">
        Siehe auch: <Link href="/datenschutz">Datenschutzerklärung</Link>
      </p>
    </RechtsRahmen>
  );
}
