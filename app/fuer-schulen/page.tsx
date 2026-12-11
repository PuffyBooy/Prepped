import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { oeffentlicheLage } from "@/lib/oeffentlich";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import AnfrageFormular from "./AnfrageFormular";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/fuer-schulen", sprache });
}

/** Avatar-Farben der Beispielzeilen in der Abgaben-Tabelle */
const ZEILEN = [
  { kuerzel: "AM", name: "Anna M.", farbe: "var(--sky)", erledigt: 7, ja: true },
  { kuerzel: "JK", name: "Jonas K.", farbe: "var(--peach)", erledigt: 6, ja: true },
  { kuerzel: "LS", name: "Lea S.", farbe: "var(--lila)", erledigt: 4, ja: false },
];

/**
 * Für Schulen (Etappe 6): Schul-Plan, Werkzeuge für Lehrkräfte und das Anfrage-Formular (früher auf der Startseite).
 * Zweisprachig (lib/sprache.ts): Texte aus ./texte.ts, Englisch unter /en/for-schools.
 */
export default async function FuerSchulenSeite() {
  const [{ sp, demo, kiUsa }, sprache] = await Promise.all([oeffentlicheLage(), spracheAktuell()]);
  const t = TEXTE[sprache];
  const b = t.buehne;
  const w = t.werkzeuge;
  const p = t.plaene;
  const f = t.fragen;
  return (
    <OeffentlicherRahmen seite="fuer-schulen" familie="f2" aktiv="fuer-schulen">
    <section className="o-seitenheld" aria-labelledby="titel">
      <div className="o-innen">
        <div>
          <nav className="o-pfad" aria-label={t.pfad.label}>
            <Link href={link(sprache, "/")}>prepped</Link>
            <span>/</span>
            <span>{t.pfad.seite}</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            {t.held.etikett}
          </span>
          <h1 id="titel">
            <span className="o-zeile">{t.held.zeile1}</span>
            <span className="o-zeile">{t.held.zeile2}</span>
            <span className="o-zeile">
              <span className="o-mark">
                {t.held.zeile3}
                <MarkHaken />
              </span>
            </span>
          </h1>
          <p className="o-unter">
            {t.held.unterVor}
            <b>{t.held.unterFett}</b>
            {t.held.unterNach}
          </p>
          <div className="o-aktionen">
            <a className="o-knopf" href="#anfrage">
              {t.held.anfrage}
              <Pfeil />
            </a>
            {demo && (
              <Link className="o-knopf o-hell" href="/demo">
                {t.held.demo}
              </Link>
            )}
          </div>
        </div>
        <div className="o-sb-buehne" aria-hidden="true">
          <div className="o-sb-tafel">
            <span className="o-kamera-tag">{b.datei}</span>
            <div className="o-sb-kreide">
              {b.kreideTitel}
              <br />
              <span>f(x) = k·x + d</span>
              <br />
              <small>
                {b.steigung}
                <br />
                {b.abschnitt}
              </small>
            </div>
          </div>
          <div className="o-sticker o-sb-pruef">
            <div className="o-ls-kopf">
              {b.baukasten}
              <span className="o-chip">{b.entwurf}</span>
            </div>
            <h3>{b.thema}</h3>
            <ul className="o-sb-teile">
              <li>
                <Ok />
                {b.lernseite}
                <em>{b.abschnitte}</em>
              </li>
              <li>
                <Ok />
                {b.lernkarten}
                <em>{b.karten}</em>
              </li>
              <li>
                <span className="o-box o-leer">
                  <svg viewBox="0 0 24 24">
                    <use href="#h" />
                  </svg>
                </span>
                {b.quiz}
                <em>{b.pruefen}</em>
              </li>
            </ul>
            <div className="o-sb-frei">
              <span>{b.freigebenFuer}</span>
              <b className="o-an">7b</b>
              <b className="o-an">7c</b>
              <b>7a</b>
              <span className="o-knopf o-klein o-sb-frei-knopf">{b.freigeben}</span>
            </div>
          </div>
          <div className="o-sticker o-sb-abgabe">
            <div className="o-vorn">{b.abgabe}</div>
            <b>{b.noetig}</b>
            <div className="o-sb-klasse">
              <i style={{ width: "79%" }} />
            </div>
            <small>{b.geschafft}</small>
          </div>
          <div className="o-sticker o-note o-sb-80">
            <div>
              <small>{b.regel}</small>
              <b>80%</b>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="o-abschnitt o-eng" id="fuer-wen" aria-labelledby="t-wen">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.fuerWen.kicker}
            </span>
            <h2 id="t-wen">
              {t.fuerWen.titel}
              <span className="o-hl">{t.fuerWen.titelHl}</span>
            </h2>
          </div>
          <p className="o-lead">{t.fuerWen.lead}</p>
        </div>
        <ul className="o-rollen">
          {t.fuerWen.rollen.map((r, i) => (
            <li key={i} className={i === 1 ? "o-rolle-k o-farbig" : "o-rolle-k"}>
              <span className="o-r-nr">{`0${i + 1}`}</span>
              {" "}
              <h3>{r.titel}</h3>
              {" "}
              <p>{r.text}</p>
              {" "}
              <ul className="o-r-punkte">
                {r.punkte.map((punkt) => (
                  <li key={punkt}>{punkt}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
    <section className="o-nacht o-nacht-band o-eng o-sb-ablauf" id="ablauf" aria-labelledby="t-ablauf">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.ablauf.kicker}
            </span>
            <h2 id="t-ablauf">
              {t.ablauf.titel}
              <span className="o-hl">{t.ablauf.titelHl}</span>
            </h2>
          </div>
          <p className="o-lead">{t.ablauf.lead}</p>
        </div>
        <ol className="o-ab-schritte">
          <li className="o-kachel">
            <span className="o-ab-nr">1</span>
            {" "}
            <h3>{t.ablauf.hochladen}</h3>
            {" "}
            <p>{t.ablauf.hochladenText}</p>
            {" "}
            <div className="o-formate">
              {t.ablauf.formate.map((format) => (
                <span key={format}>{format}</span>
              ))}
            </div>
          </li>
          <li className="o-kachel">
            <span className="o-ab-nr">2</span>
            {" "}
            <h3>{t.ablauf.bauen}</h3>
            {" "}
            <p>{t.ablauf.bauenText}</p>
            {" "}
            <div className="o-ab-mini">
              <div>
                <b>{t.ablauf.lernseite}</b>
                <span className="o-ok">{t.ablauf.fertig}</span>
              </div>
              <div>
                <b>{t.ablauf.lernkarten}</b>
                <span className="o-ok">{t.ablauf.fertig}</span>
              </div>
              <div>
                <b>{t.ablauf.quiz}</b>
                <span>{t.ablauf.wirdGebaut}</span>
              </div>
            </div>
          </li>
          <li className="o-kachel o-ab-lime">
            <span className="o-ab-nr">3</span>
            {" "}
            <h3>{t.ablauf.freigeben}</h3>
            {" "}
            <p>{t.ablauf.freigebenText}</p>
            {" "}
            <div className="o-ab-frei">
              <Ok />
              <b>{t.ablauf.freigegeben}</b>
            </div>
          </li>
        </ol>
      </div>
    </section>
    <section className="o-abschnitt" id="werkzeuge" aria-labelledby="t-werkzeuge">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {w.kicker}
            </span>
            <h2 id="t-werkzeuge">
              {w.titel}
              <span className="o-hl">{w.titelHl}</span>
            </h2>
          </div>
        </div>
        <div className="o-wz-raster">
          <article className="o-fk o-wz-abgabe">
            <span className="o-klabel">{w.abgabenLabel}</span>
            <h3>{w.abgabenTitel}</h3>
            <p>{w.abgabenText}</p>
            <div className="o-wz-stat">
              <div className="o-an">
                <b>19</b>
                <span>{w.stat80}</span>
              </div>
              <div>
                <b>3</b>
                <span>{w.statKnapp}</span>
              </div>
              <div>
                <b>2</b>
                <span>{w.statOffen}</span>
              </div>
              <div>
                <b>11</b>
                <span>{w.statFotos}</span>
              </div>
            </div>
            <div className="o-mock o-wz-tabelle">
              <div className="o-wz-kopf">
                <b>{w.tabelleTitel}</b>
                <span>{w.tabelleNoetig}</span>
              </div>
              {ZEILEN.map((z) => (
                <div key={z.kuerzel} className="o-wz-zeile">
                  <i className="o-av" style={{ background: z.farbe }}>{z.kuerzel}</i>
                  <span>{z.name}</span>
                  <div className="o-wz-punkte">
                    {Array.from({ length: 7 }, (_, i) => (i < z.erledigt ? <i key={i} className="o-v" /> : <i key={i} />))}
                  </div>
                  <em className={z.ja ? "o-ja" : undefined}>{`${z.erledigt}/7`}</em>
                </div>
              ))}
            </div>
          </article>
          <article className="o-fk o-wz-plan">
            <span className="o-klabel">{w.planLabel}</span>
            <h3>{w.planTitel}</h3>
            <p>{w.planText}</p>
            <div className="o-mock o-kal-hell">
              {w.termine.map((termin) => (
                <div key={termin.was}>
                  <span className="o-dat">
                    {termin.tag}
                    <br />
                    {termin.monat}
                  </span>
                  <b>{termin.was}</b>
                  <em>{termin.klasse}</em>
                </div>
              ))}
            </div>
          </article>
          <article className="o-fk o-wz-erinner">
            <span className="o-klabel">{w.erinnerLabel}</span>
            <h3>{w.erinnerTitel}</h3>
            <p>{w.erinnerText}</p>
            <div className="o-mock o-wz-mails">
              <div>
                <b>{w.mail1}</b>
                <span>{w.mail1Stand}</span>
              </div>
              <div>
                <b>{w.mail2}</b>
                <span>{w.mail2Stand}</span>
              </div>
            </div>
          </article>
        </div>
        <ul className="o-wz-auch">
          {w.auch.map((punkt) => (
            <li key={punkt}>
              <Ok />
              {punkt}
            </li>
          ))}
        </ul>
      </div>
    </section>
    <section className="o-abschnitt" id="schulseite" aria-labelledby="t-schulseite">
      <div className="o-innen o-ss-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            {t.schulseite.kicker}
          </span>
          <h2 id="t-schulseite">
            {t.schulseite.titel}
            <span className="o-hl">{t.schulseite.titelHl}</span>
          </h2>
          <p className="o-lead">{t.schulseite.lead}</p>
          <div className="o-ss-farben" aria-hidden="true">
            <i style={{ background: "#1d4ed8" }} className="o-an" />
            <i style={{ background: "#b91c1c" }} />
            <i style={{ background: "#047857" }} />
            <i style={{ background: "#7c3aed" }} />
            <i style={{ background: "#c2410c" }} />
            <span>{t.schulseite.akzentfarbe}</span>
          </div>
        </div>
        <div className="o-ss-browser" aria-hidden="true">
          <div className="o-ss-leiste">
            <i />
            <i />
            <i />
            <span>prepped.at/schule/bg-musterstadt</span>
          </div>
          <div className="o-ss-inhalt">
            <div className="o-ss-kopf">
              <span className="o-ss-logo">BG</span>
              <div>
                <b>BG/BRG Musterstadt</b>
                <small>{t.schulseite.schulart}</small>
              </div>
              <span className="o-ss-knopf">{t.schulseite.beitreten}</span>
            </div>
            <div className="o-ss-band" />
            <div className="o-ss-zeilen">
              {t.schulseite.zeilen.map((z) => (
                <div key={z.tag}>
                  <span className="o-ss-tag">{z.tag}</span>
                  <b>{z.titel}</b>
                  {z.neu ? <em>{t.schulseite.neu}</em> : <em />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="plaene" aria-labelledby="t-plaene">
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {p.kicker}
            </span>
            <h2 id="t-plaene">
              {p.titel}
              <span className="o-hl">{p.titelHl}</span>
            </h2>
          </div>
          <p className="o-lead">{p.lead}</p>
        </div>
        {sp && (
          <div className="o-startphase o-farbig" data-startphase="">
            <span className="o-gross">{p.startphase}</span>
            <p>{p.startphaseText(sp.bis)}</p>
            <span className="o-stempel">
              {p.giltBis}
              <br />
              {sp.kurz}
            </span>
          </div>
        )}
        <div className="o-plaene">
          <article className="o-plan">
            <div className="o-plan-kopf">
              <h3>{p.schulPlan}</h3>
              <div className="o-preis">
                {p.aufAnfrage}
                <small>{p.proSchule}</small>
              </div>
            </div>
            <p className="o-plan-fuer">{p.schulPlanFuer}</p>
            <ul>
              {p.schulPlanPunkte.map((punkt) => (
                <li key={punkt}>
                  <Ok />
                  {punkt}
                </li>
              ))}
            </ul>
            <a className="o-knopf o-hell" href="#anfrage">{p.schulPlanKnopf}</a>
          </article>
          <article className="o-plan o-plus o-nacht">
            <div className="o-plan-kopf">
              <h3>{p.traeger}</h3>
              <div className="o-preis">
                {p.aufAnfrage}
                <small>{p.mehrereSchulen}</small>
              </div>
            </div>
            <p className="o-plan-fuer">{p.traegerFuer}</p>
            <ul>
              {p.traegerPunkte.map((punkt) => (
                <li key={punkt}>
                  <Ok />
                  {punkt}
                </li>
              ))}
            </ul>
            <a className="o-knopf" href="#anfrage">{p.traegerKnopf}</a>
          </article>
        </div>
      </div>
    </section>
    <section className="o-abschnitt o-faq" id="fragen" aria-labelledby="t-fragen">
      <div className="o-innen o-faq-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            {f.kicker}
          </span>
          <h2 id="t-fragen">
            {f.titel}
            <span className="o-hl">{f.titelHl}</span>
          </h2>
          <p className="o-lead">
            {f.mehrVor}
            <Link href={link(sprache, "/faq#schulen")}>{f.mehrLink}</Link>
            .
          </p>
        </div>
        <div>
          <details open>
            <summary>{f.kostenFrage}</summary>
            <p>
              {f.kosten1}
              {sp && f.kostenStartphase(sp.bis)}
              {f.kosten2}
            </p>
          </details>
          <details>
            <summary>{f.installFrage}</summary>
            <p>{f.installAntwort}</p>
          </details>
          <details>
            <summary>{f.datenFrage}</summary>
            <p>
              {kiUsa ? f.datenUsa : f.datenEu}
              {f.datenRest}{" "}
              <Link href={link(sprache, "/datenschutz")}>{f.datenLink}</Link>.
            </p>
          </details>
          <details>
            <summary>{f.ersetztFrage}</summary>
            <p>{f.ersetztAntwort}</p>
          </details>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="anfrage" aria-labelledby="t-anfrage">
      <div className="o-innen o-an-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            {t.anfrage.kicker}
          </span>
          <h2 id="t-anfrage">
            {t.anfrage.titel}
            <span className="o-hl">{t.anfrage.titelHl}</span>
          </h2>
          <p className="o-lead">{t.anfrage.lead}</p>
          <ul className="o-an-liste">
            {t.anfrage.liste.map((punkt) => (
              <li key={punkt}>
                <Ok />
                {punkt}
              </li>
            ))}
          </ul>
          <p className="o-an-login">
            {t.anfrage.zugang}
            <Link href="/login">{t.anfrage.anmelden}</Link>
          </p>
        </div>
        <AnfrageFormular t={t.formular} sprache={sprache} />
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
