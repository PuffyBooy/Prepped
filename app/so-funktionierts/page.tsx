import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil, PlusAbz } from "@/components/oeffentlich/Symbole";
import { oeffentlicheLage } from "@/lib/oeffentlich";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/so-funktionierts", sprache });
}

/** So funktioniert's (Etappe 6): fünf Schritte vom Heftfoto zur Schularbeit. Demo-Links nur, wenn die Demo an ist. */
export default async function SoFunktioniertsSeite() {
  const { sp, demo } = await oeffentlicheLage();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const { held, wege, faq, schluss } = t;
  const { s1, s2, s3, s4, s5 } = t.schritte;
  return (
    <OeffentlicherRahmen seite="so-funktionierts" familie="f1" aktiv="so-funktionierts">
    <section className="o-held-seite" aria-labelledby="titel">
      <div className="o-innen">
        <div>
          <a className="o-etikett" href="#schritte">
            <span className="o-punkt" />
            {held.etikett}
          </a>
          <h1 id="titel">
            <span className="o-zeile">{held.zeile1}</span>
            <span className="o-zeile">
              {held.zeile2}
              <span className="o-mark">
                {held.mark}
                <MarkHaken />
              </span>
            </span>
          </h1>
          <p className="o-unter">
            {held.unter.vor}
            <b>{held.unter.b}</b>
            {held.unter.nach}
          </p>
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {held.starten}
              <Pfeil />
            </Link>
            {demo && (
              <Link className="o-knopf o-hell" href="/demo">
                {held.demo}
              </Link>
            )}
          </div>
        </div>
        <div className="o-video">
          <div className="o-video-rahmen" role="img" aria-label={held.video.label}>
            <div className="o-video-leiste">
              <i />
              <i />
              <i />
              <span>{held.video.datei}</span>
            </div>
            <div className="o-video-szene" aria-hidden="true">
              <div className="o-v-foto">
                <u>{held.video.foto[0]}</u>
                <br />
                {held.video.foto[1]}
                <br />
                {held.video.foto[2]}
                <br />
                {held.video.foto[3]}
              </div>
              <svg className="o-v-pfeil" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
              <div className="o-v-seite">
                <b>{held.video.seite}</b>
                <i />
                <i className="o-l" />
                <i />
                <i style={{ width: "80%" }} />
              </div>
            </div>
            <span className="o-play" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M7 4.5v15l12.5-7.5z" fill="#111" />
              </svg>
            </span>
            <div className="o-video-fuss" aria-hidden="true">
              <span>0:00</span>
              <span className="o-spur">
                <i />
              </span>
              <span>1:30</span>
            </div>
          </div>
          <span className="o-video-chip" aria-hidden="true">{held.video.chip}</span>
          {demo && (
          <p className="o-video-unter">
            {held.video.unter.vor}
            <Link href="/demo/rundgang">{held.video.unter.link}</Link>
            {held.video.unter.nach}
          </p>
          )}
        </div>
      </div>
      <div className="o-innen" style={{ display: "block" }}>
        <ol className="o-fahrplan" aria-label={held.fahrplan.label}>
          <li>
            <a href="#s1">
              <span className="o-kreis">1</span>
              <b>{held.fahrplan.schritte[0].titel}</b>
              <small>{held.fahrplan.schritte[0].text}</small>
            </a>
          </li>
          <li>
            <a href="#s2">
              <span className="o-kreis">2</span>
              <b>{held.fahrplan.schritte[1].titel}</b>
              <small>{held.fahrplan.schritte[1].text}</small>
            </a>
          </li>
          <li>
            <a href="#s3">
              <span className="o-kreis">3</span>
              <b>{held.fahrplan.schritte[2].titel}</b>
              <small>{held.fahrplan.schritte[2].text}</small>
            </a>
          </li>
          <li>
            <a href="#s4">
              <span className="o-kreis">4</span>
              <b>{held.fahrplan.schritte[3].titel}</b>
              <small>{held.fahrplan.schritte[3].text}</small>
            </a>
          </li>
          <li>
            <a href="#s5">
              <span className="o-kreis">
                <svg viewBox="0 0 24 24">
                  <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
                </svg>
              </span>
              <b>{held.fahrplan.schritte[4].titel}</b>
              <small>{held.fahrplan.schritte[4].text}</small>
            </a>
          </li>
        </ol>
      </div>
    </section>
    <section className="o-abschnitt" id="schritte" aria-label={t.schritte.label}>
      <div className="o-innen o-stufen">
        <article className="o-stufe" id="s1">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">01</span>
            <span className="o-kicker">
              <Ok />
              {s1.kicker}
            </span>
            <h2>
              {s1.titel.vor}
              <span className="o-hl">{s1.titel.hl}</span>
            </h2>
            <p className="o-lead">{s1.lead}</p>
            <ul className="o-punkte">
              {s1.punkte.map((p) => (
                <li key={p}>
                  <Ok />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="o-rahmen o-m-hoch" role="img" aria-label={s1.mock.label}>
            <div className="o-rahmen-kopf">
              {s1.mock.kopf}
              <span className="o-rechts o-chip-o">6B</span>
            </div>
            <div className="o-drop">
              <span className="o-kam">
                <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
              </span>
              <div>
                <b>{s1.mock.drop}</b>
                <small>{s1.mock.formate}</small>
              </div>
            </div>
            <ul className="o-dateien">
              <li>
                <span className="o-typ" style={{ background: "var(--lime)" }}>JPG</span>
                <div>
                  <b>IMG_2041.jpg</b>
                  <small>{s1.mock.heft}</small>
                </div>
                <Ok />
              </li>
              <li>
                <span className="o-typ" style={{ background: "var(--sky)" }}>PDF</span>
                <div>
                  <b>{s1.mock.dateien[0]}</b>
                  <small>{s1.mock.blatt}</small>
                </div>
                <Ok />
              </li>
              <li>
                <span className="o-typ" style={{ background: "var(--lila)" }}>GN</span>
                <div>
                  <b>{s1.mock.dateien[1]}</b>
                  <div className="o-lade">
                    <i />
                  </div>
                </div>
                <small>64 %</small>
              </li>
              <li>
                <span className="o-typ" style={{ background: "var(--peach)" }}>DOC</span>
                <div>
                  <b>{s1.mock.dateien[2]}</b>
                  <small>{s1.mock.wartet}</small>
                </div>
                <Ok leer />
              </li>
            </ul>
            <div className="o-hoch-fuss">
              <span>{s1.mock.stapel}</span>
              <span className="o-chip-l">{s1.mock.gratis}</span>
            </div>
          </div>
        </article>
        <article className="o-stufe" id="s2">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">02</span>
            <span className="o-kicker">
              <Ok />
              {s2.kicker}
            </span>
            <h2>
              {s2.titel.vor}
              <span className="o-hl">{s2.titel.hl}</span>
            </h2>
            <p className="o-lead">{s2.lead}</p>
            <ul className="o-punkte">
              {s2.punkte.map((p) => (
                <li key={p}>
                  <Ok />
                  {p}
                </li>
              ))}
            </ul>
            <div className="o-zettel">
              <b>{s2.tipp}</b>
              <span>{s2.tippText}</span>
            </div>
          </div>
          <div className="o-m-baut" role="img" aria-label={s2.mock.label}>
            <div className="o-sticker o-bau-seite">
              <div className="o-ls-kopf">
                {s2.mock.kopf}
                <span className="o-chip">{s2.mock.chip}</span>
              </div>
              <h3>{s2.mock.titel}</h3>
              <p>{s2.mock.text}</p>
              <div className="o-formel">
                <span>x =</span>
                <span className="o-bruch">
                  <span>
                    −b ± √
                    <span className="o-wurzel">b² − 4ac</span>
                  </span>
                  <span>2a</span>
                </span>
              </div>
            </div>
            <div className="o-sticker o-bau-karten">
              <span className="o-klabel">{s2.mock.karten}</span>
              <b>18</b>
              <span>{s2.mock.kartenText}</span>
            </div>
            <div className="o-sticker o-bau-ueb">
              <div className="o-rk">
                <span className="o-klabel">{s2.mock.uebung}</span>
                <PlusAbz />
              </div>
              <div className="o-ueb">
                <div className="o-frage">{s2.mock.frage}</div>
                <div className="o-zahlen">
                  <span>a = 1</span>
                  <span>b = 6</span>
                  <span>c = 9</span>
                  <span className="o-neu">{s2.mock.neu}</span>
                </div>
                <div className="o-weg">{s2.mock.weg}</div>
              </div>
            </div>
            <div className="o-bau-status">
              <Ok />
              {s2.mock.status}
            </div>
          </div>
        </article>
        <article className="o-stufe" id="s3">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">03</span>
            <span className="o-kicker">
              <Ok />
              {s3.kicker}
            </span>
            <h2>
              {s3.titel.vor}
              <span className="o-hl">{s3.titel.hl}</span>
            </h2>
            <p className="o-lead">{s3.lead}</p>
            <ul className="o-punkte">
              {s3.punkte.map((p) => (
                <li key={p}>
                  <Ok />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="o-rahmen o-m-check" role="img" aria-label={s3.mock.label}>
            <div className="o-sa-kopf">
              <div className="o-kal-blatt">
                <small>{s3.mock.tag}</small>
                <b>14</b>
                <em>{s3.mock.monat}</em>
              </div>
              <div>
                <h3>{s3.mock.titel}</h3>
                <p>{s3.mock.info}</p>
              </div>
              <span className="o-chip-l">4 / 6</span>
            </div>
            <div className="o-cl">
              <div className="o-cl-kopf">
                {s3.mock.fortschritt}
                <span>67 %</span>
              </div>
              <div className="o-balken">
                <i style={{ width: "67%" }} />
              </div>
              <ul>
                {s3.mock.punkte.map((p, i) => (
                  <li key={p.was} className={i < 4 ? "o-erledigt" : undefined}>
                    <Ok leer={i >= 4} />
                    <span>{p.was}</span>
                    <em>{p.womit}</em>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>
        <article className="o-stufe" id="s4">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">04</span>
            <span className="o-kicker">
              <Ok />
              {s4.kicker}
            </span>
            <h2>
              {s4.titel.vor}
              <span className="o-hl">{s4.titel.hl}</span>
            </h2>
            <p className="o-lead">{s4.lead}</p>
            <ul className="o-punkte">
              {s4.punkte.map((p) => (
                <li key={p}>
                  <Ok />
                  {p}
                </li>
              ))}
              {sp && (
              <li>
                <PlusAbz />
                <span>{s4.startphase}</span>
              </li>
              )}
            </ul>
          </div>
          <div className="o-rahmen o-m-probe" role="img" aria-label={s4.mock.label}>
            <div className="o-rahmen-kopf">
              {s4.mock.kopf}
              <span className="o-rechts">
                <PlusAbz />
              </span>
            </div>
            <div className="o-probe-raster">
              <ol className="o-aufgaben">
                <li>
                  <span className="o-n">1</span>
                  <span>{s4.mock.aufgaben[0]}</span>
                  <em className="o-ok">12 / 12</em>
                </li>
                <li>
                  <span className="o-n">2</span>
                  <span>{s4.mock.aufgaben[1]}</span>
                  <em className="o-ok">10 / 10</em>
                </li>
                <li>
                  <span className="o-n">3</span>
                  <span>{s4.mock.aufgaben[2]}</span>
                  <em className="o-halb">8 / 12</em>
                </li>
                <li>
                  <span className="o-n">4</span>
                  <span>{s4.mock.aufgaben[3]}</span>
                  <em className="o-halb">8 / 14</em>
                </li>
              </ol>
              <div className="o-note-gross">
                <div className="o-note-ring">
                  <div>
                    <small>{s4.mock.note}</small>
                    <b>2</b>
                    <small>{s4.mock.noteText}</small>
                  </div>
                </div>
                <p>{s4.mock.punkte}</p>
              </div>
            </div>
            <div className="o-probe-fuss">
              <Ok />
              <span>
                {s4.mock.fuss.vor}
                <b>{s4.mock.fuss.b}</b>
                {s4.mock.fuss.nach}
              </span>
            </div>
          </div>
        </article>
        <article className="o-stufe" id="s5">
          <div className="o-stufe-text">
            <span className="o-nr" aria-hidden="true">05</span>
            <span className="o-kicker">
              <Ok />
              {s5.kicker}
            </span>
            <h2>
              {s5.titel.vor}
              <span className="o-hl">{s5.titel.hl}</span>
            </h2>
            <p className="o-lead">{s5.lead}</p>
          </div>
          <div className="o-rahmen o-m-sa" role="img" aria-label={s5.mock.label}>
            <span className="o-klabel">{s5.mock.wann}</span>
            <h3>
              {s5.mock.titel.vor}
              <em>{s5.mock.titel.em}</em>
            </h3>
            <div className="o-sa-voll">
              <span className="o-spur" />
              <span>6 / 6</span>
            </div>
            <ul className="o-sa-liste">
              {s5.mock.liste.map((p) => (
                <li key={p}>
                  <Ok />
                  {p}
                </li>
              ))}
            </ul>
            <span className="o-glueck" aria-hidden="true">{s5.mock.glueck}</span>
          </div>
        </article>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="gemeinsam" aria-labelledby="t-wege" style={{ marginTop: "130px" }}>
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {wege.kicker}
            </span>
            <h2 id="t-wege">
              {wege.titel.vor}
              <span className="o-hl">{wege.titel.hl}</span>
            </h2>
          </div>
          <p className="o-lead">{wege.lead}</p>
        </div>
        <div className="o-pfade">
          <article className="o-pfad">
            <div className="o-pfad-kopf">
              <span className="o-ava">
                <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4.5 20c1.3-4 4.2-6 7.5-6s6.2 2 7.5 6" />
                </svg>
              </span>
              <div>
                <small>{wege.allein.fuer}</small>
                <h3>{wege.allein.titel}</h3>
              </div>
            </div>
            <ol>
              {wege.allein.schritte.map((s) => (
                <li key={s.b}>
                  <span>
                    <b>{s.b}</b>
                    {s.nach}
                  </span>
                </li>
              ))}
            </ol>
            <div className="o-mini" aria-hidden="true">
              <div className="o-blase o-ich">{wege.allein.frage}</div>
              <div className="o-blase o-ki">
                <span className="o-tipp">{wege.allein.tipp}</span>
                <br />
                {wege.allein.antwort}
              </div>
            </div>
          </article>
          <article className="o-pfad">
            <div className="o-pfad-kopf">
              <span className="o-ava" style={{ background: "var(--sky)" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="8" cy="8" r="3.2" />
                  <circle cx="16.5" cy="9" r="2.6" />
                  <path d="M2.5 19.5c.9-3.2 3-5 5.5-5s4.6 1.8 5.5 5M14 14.6c2.6-.6 5.6.7 6.8 4.9" />
                </svg>
              </span>
              <div>
                <small>{wege.gemeinsam.fuer}</small>
                <h3>{wege.gemeinsam.titel}</h3>
              </div>
            </div>
            <ol>
              {wege.gemeinsam.schritte.map((s) => (
                <li key={s.b}>
                  <span>
                    <b>{s.b}</b>
                    {s.nach}
                  </span>
                </li>
              ))}
            </ol>
            <div className="o-mini" aria-hidden="true">
              <div className="o-freigabe">
                <span className="o-av" style={{ background: "#e3dcff" }}>MH</span>
                <div>
                  <b>{wege.gemeinsam.freigabe}</b>
                  <small>{wege.gemeinsam.freigabeInfo}</small>
                </div>
                <span className="o-chip-l">{wege.gemeinsam.neu}</span>
              </div>
              <div className="o-kal">
                <div>
                  <span className="o-dat">{wege.gemeinsam.datum}</span>
                  <span>{wege.gemeinsam.termin}</span>
                  <span className="o-t">{wege.gemeinsam.wann}</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    {demo && (
    <section className="o-abschnitt" id="demo" aria-labelledby="t-demo">
      <div className="o-innen">
        <div className="o-demo o-farbig">
          <div>
            <span className="o-kicker">
              <Ok />
              {t.demo.kicker}
            </span>
            <h2 id="t-demo">{t.demo.titel}</h2>
            <p>{t.demo.text}</p>
            <div className="o-aktionen">
              <Link className="o-knopf o-tinte" href="/demo">
                {t.demo.oeffnen}
                <Pfeil />
              </Link>
              <Link className="o-knopf o-hell" href="/demo/rundgang">{t.demo.rundgang}</Link>
            </div>
          </div>
          <div className="o-demo-fenster" aria-hidden="true">
            <div className="o-demo-leiste">
              <span>prepped.at/demo</span>
            </div>
            <div className="o-demo-inhalt">
              <div className="o-reihe">
                <span className="o-an">{t.demo.faecher[0]}</span>
                <span>{t.demo.faecher[1]}</span>
                <span>{t.demo.faecher[2]}</span>
              </div>
              <b style={{ font: "800 22px/1.1 var(--display)", letterSpacing: "-.03em" }}>{t.demo.beispiel}</b>
              <i />
              <i className="o-k" />
              <i />
              <span className="o-weiter">{t.demo.weiter}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
    )}
    <section className="o-abschnitt o-faq" id="faq" aria-labelledby="t-faq">
      <div className="o-innen o-faq-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            {faq.kicker}
          </span>
          <h2 id="t-faq">
            {faq.titel.vor}
            <span className="o-hl">{faq.titel.hl}</span>
          </h2>
          <p className="o-lead">{faq.lead}</p>
        </div>
        <div>
          {faq.fragen.map((f, i) => (
            <details key={f.frage} open={i === 0}>
              <summary>{f.frage}</summary>
              <p>{f.antwort}</p>
            </details>
          ))}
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
        <p className="o-lead">{schluss.lead}</p>
        <div className="o-aktionen">
          <Link className="o-knopf" href="/registrieren">
            {schluss.starten}
            <Pfeil />
          </Link>
          <Link className="o-knopf o-geist" href={link(sprache, "/funktionen")}>{schluss.funktionen}</Link>
        </div>
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
