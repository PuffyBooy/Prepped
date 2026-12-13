import Link from "next/link";
import type { Betreiber, BetreiberArt } from "@/lib/rechtliches";
import { BEV_QUELLE_URL, bevNamensnennung } from "@/lib/bev-adressen";
import { link } from "@/lib/sprache";
import { TEXTE } from "./texte";

const t = TEXTE.en.inhalt;
const l = (pfad: string) => link("en", pfad);
const PLATZHALTER_EN = "[missing: please add in the admin area]";
/** Übersetzung von STANDARD_BLATTLINIE (lib/rechtliches.ts) – nur, wenn der Admin keine eigene eingetragen hat */
const STANDARD_BLATTLINIE_EN =
  "Learning platform for students and teachers: learning material, exercises and organisation around lessons. No advertising, no selling of data.";
const CC_BY_EN = "https://creativecommons.org/licenses/by/4.0/deed.en";

function Zeile({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </>
  );
}

/**
 * Englische Übersetzung des Impressums (page.tsx). Nur zur Information – verbindlich ist die deutsche Fassung.
 * Angaben, die der Admin einträgt (Name, Zweck, Blattlinie …), erscheinen so, wie sie eingetragen sind.
 */
export default function Englisch({ b, art, adressStand }: { b: Betreiber; art: BetreiberArt; adressStand: string | null }) {
  const fehlt = (w: string | null) => w ?? <span className="leise">{PLATZHALTER_EN}</span>;
  const rolle = art === "schule" ? "School" : art === "verein" ? "Association (Verein)" : art === "unternehmen" ? "Company" : "Operator";

  return (
    <>
      <section className="stapel" id="betreiber">
        <h2>{t.betreiber}</h2>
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
          <Zeile name={art === "privat" ? "Address" : "Registered office"}>{fehlt(b.adresse)}</Zeile>
          <Zeile name="Email">
            {b.email ? (
              <a href={`mailto:${b.email}`} className="mono">
                {b.email}
              </a>
            ) : (
              fehlt(null)
            )}
          </Zeile>
          {b.telefon && <Zeile name="Phone">{b.telefon}</Zeile>}
          {art === "verein" && (
            <>
              <Zeile name="ZVR number (Austrian register of associations)">{fehlt(b.zvr)}</Zeile>
              <Zeile name="Authorised to represent">{fehlt(b.vertretung)}</Zeile>
            </>
          )}
          {art === "unternehmen" && (
            <>
              {b.vertretung && <Zeile name="Management">{b.vertretung}</Zeile>}
              {b.firmenbuch && (
                <Zeile name="Commercial register (Firmenbuch)">
                  {b.firmenbuch}
                  {b.firmenbuchgericht ? `, ${b.firmenbuchgericht}` : ""}
                </Zeile>
              )}
              {b.uid && <Zeile name="VAT number (UID)">{b.uid}</Zeile>}
              {b.aufsicht && <Zeile name="Supervisory authority">{b.aufsicht}</Zeile>}
              {b.kammer && <Zeile name="Chamber">{b.kammer}</Zeile>}
            </>
          )}
          {art === "schule" && (
            <>
              <Zeile name="Head of school">{fehlt(b.vertretung)}</Zeile>
              {b.schulkennzahl && <Zeile name="School code (Schulkennzahl)">{b.schulkennzahl}</Zeile>}
              <Zeile name="School authority (Schulerhalter)">{fehlt(b.schulerhalter)}</Zeile>
            </>
          )}
        </dl>
        <p className="leise klein" style={{ margin: 0 }}>
          Quick to reach by email{b.telefon ? " or phone" : ""}. Schools can also write to us using the{" "}
          <Link href={l("/fuer-schulen#anfrage")}>enquiry form</Link>.
        </p>
      </section>

      <section className="stapel" id="offenlegung">
        <h2>{t.offenlegung}</h2>
        <dl className="rechts-liste">
          <Zeile name="Media owner (Medieninhaber)">
            {fehlt(b.name)}, {fehlt(b.adresse)}
          </Zeile>
          <Zeile name={art === "unternehmen" ? "Object of the company" : "Purpose"}>
            {art === "unternehmen" ? fehlt(b.gegenstand) : (b.gegenstand ?? "Operation of a learning platform for teaching")}
          </Zeile>
          <Zeile name="Basic editorial line">{b.blattlinie ?? STANDARD_BLATTLINIE_EN}</Zeile>
        </dl>
      </section>

      <section className="stapel" id="haftung">
        <h2>{t.haftung}</h2>
        <p>
          The learning materials are created carefully, by teachers and partly with the help of AI. They can still contain mistakes and do not
          replace lessons: what counts is what is taught in class and what is in the teacher’s materials.
        </p>
        <p>
          Answers from the AI tutor, AI-built exercises and podcasts are generated automatically and can be wrong. They are a learning aid and not
          an assessment. Only teachers give grades.
        </p>
      </section>

      <section className="stapel" id="links">
        <h2>{t.links}</h2>
        <p>
          Learning pages can contain links to other websites (for example GeoGebra, Wikipedia, videos). The respective providers are responsible
          for their content. If we are told about illegal content, we remove the link immediately. Please write to us.
        </p>
      </section>

      <section className="stapel" id="urheberrecht">
        <h2>{t.urheberrecht}</h2>
        <p>
          Learning pages, exercises and materials are protected by copyright and are meant for learning in Prepped. Passing them on, publishing
          or selling them is only allowed with the consent of the teacher, of the person who created them or of the media owner (details in the{" "}
          <Link href={l("/nutzungsbedingungen#inhalte")}>terms of use</Link>). If you think material is being used here without permission,
          please write to us. We will look into it straight away.
        </p>
      </section>

      <section className="stapel" id="dsa">
        <h2>{t.dsa}</h2>
        <p>
          Single point of contact under Art. 11 and 12 of the Digital Services Act (EU regulation on digital services) for authorities and for users:{" "}
          {b.email ? (
            <a href={`mailto:${b.email}`} className="mono">
              {b.email}
            </a>
          ) : (
            fehlt(null)
          )}{" "}
          (in German or English). You can report illegal content there or on learning pages using “Report an error” (“Fehler melden”). How we
          deal with reports is explained in the <Link href={l("/nutzungsbedingungen#melden")}>terms of use</Link>.
        </p>
      </section>

      <section className="stapel" id="quellen">
        <h2>{t.quellen}</h2>
        <ul>
          <li>
            <b>School directory:</b> The names and locations of schools come from “Schulen in Österreich” (Schools in Austria). Data source:
            Statistik Austria,{" "}
            <a href="https://data.statistik.gv.at" target="_blank" rel="noopener noreferrer">
              data.statistik.gv.at
            </a>
            , licence{" "}
            <a href={CC_BY_EN} target="_blank" rel="noopener noreferrer">
              CC BY 4.0
            </a>
            . Prepared for search.
          </li>
          <li>
            <b>School addresses:</b>{" "}
            <a href={BEV_QUELLE_URL} target="_blank" rel="noopener noreferrer">
              {adressStand ? bevNamensnennung(adressStand) : "© Österreichisches Adressregister (BEV)"}
            </a>{" "}
            (Austrian Address Register), licence{" "}
            <a href={CC_BY_EN} target="_blank" rel="noopener noreferrer">
              CC BY 4.0
            </a>
            . Matched to the schools and prepared for search.
          </li>
          <li>
            <b>Formula collection:</b> Formelsammlung Mathematik (SRDP, the standardised school-leaving exam). Source: Austrian Federal Ministry
            of Education (Bundesministerium für Bildung),{" "}
            <a href="https://www.matura.gv.at/" target="_blank" rel="noopener noreferrer">
              matura.gv.at
            </a>
            , licence{" "}
            <a href={CC_BY_EN} target="_blank" rel="noopener noreferrer">
              CC BY 4.0
            </a>
            ; presentation adapted (chapter links). Not an official version.
          </li>
          <li>
            <b>Images from free sources:</b> Some study pages show public-domain or freely licensed images (CC0, CC BY, CC BY-SA) from{" "}
            <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener noreferrer nofollow">
              Wikimedia Commons
            </a>
            , the{" "}
            <a href="https://images.nasa.gov/" target="_blank" rel="noopener noreferrer nofollow">
              NASA Image and Video Library
            </a>{" "}
            and other collections. Title, author, source and licence are shown directly below each image; the images are stored on our own
            server and are only resized, never altered. Search by{" "}
            <a href="https://openverse.org/" target="_blank" rel="noopener noreferrer nofollow">
              Openverse
            </a>
            , not endorsed by Openverse. An image infringes rights? Use “Report image” below it.
          </li>
          <li>
            <b>Fonts:</b> Inter, Inter Tight, JetBrains Mono and Literata under the SIL Open Font License 1.1 (licence texts under{" "}
            <span className="mono">/fonts/</span>).
          </li>
          <li>
            <b>Formulas:</b> KaTeX, MIT licence. <b>Search by meaning:</b> model “multilingual-e5-small” (intfloat), MIT licence, running on our
            own server.
          </li>
        </ul>
      </section>

      {b.hosting && (
        <section className="stapel" id="hosting">
          <h2>{t.hosting}</h2>
          <p>{b.hosting}</p>
        </section>
      )}

      <p className="leise klein">
        See also: <Link href={l("/datenschutz")}>Privacy policy</Link> · <Link href={l("/nutzungsbedingungen")}>Terms of use</Link>
      </p>
    </>
  );
}
