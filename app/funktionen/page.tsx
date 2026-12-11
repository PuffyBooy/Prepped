import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import M from "@/components/oeffentlich/Markiert";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil, PlusAbz } from "@/components/oeffentlich/Symbole";
import { HINWEISE, oeffentlicheLage } from "@/lib/oeffentlich";
import { schalterAn } from "@/lib/schalter";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/funktionen", sprache });
}

/** Funktionen (Etappe 6): alles, was Prepped kann, in fünf Bereichen. Textmarker (Idee 7) nur mit Schalter „wow_momente“. */
export default async function FunktionenSeite() {
  const { sp, unter14 } = await oeffentlicheLage();
  const wow = await schalterAn("wow_momente", null);
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const { held, lernen, tutor, ueben, gemeinsam, organisieren, ehrlich, schluss } = t;
  return (
    <OeffentlicherRahmen seite="funktionen" familie="f1" aktiv="funktionen">
    <section className="o-held-f" aria-labelledby="titel">
      <div className="o-innen">
        <div className="o-oben">
          <div>
            <a className="o-etikett" href="#lernen">
              <span className="o-punkt" />
              {held.etikett}
            </a>
            <h1 id="titel">
              <span className="o-zeile">{held.zeile1}</span>
              <span className="o-zeile">
                <span className="o-mark">
                  {held.mark}
                  <MarkHaken />
                </span>
              </span>
            </h1>
          </div>
          <div>
            <p className="o-unter">
              {held.unter}
            </p>
            <p className="o-legende">
              <PlusAbz title={sprache === "en" ? "Plus feature" : undefined} />
              <span>{held.legende}{sp && held.legendeStartphase(sp.kurz)}</span>
            </p>
          </div>
        </div>
        <ul className="o-wegweiser" aria-label={held.wegweiser}>
          <li>
            <a href="#lernen">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z" />
                </svg>
              </span>
              <b>{held.gruppen.lernen.titel}</b>
              <small>{held.gruppen.lernen.text}</small>
            </a>
          </li>
          <li>
            <a href="#tutor">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-4 3v-3H6a2 2 0 0 1-2-2z" />
                </svg>
              </span>
              <b>{held.gruppen.tutor.titel}</b>
              <small>{held.gruppen.tutor.text}</small>
            </a>
          </li>
          <li>
            <a href="#ueben">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <b>{held.gruppen.ueben.titel}</b>
              <small>{held.gruppen.ueben.text}</small>
            </a>
          </li>
          <li>
            <a href="#gemeinsam">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <circle cx="8" cy="8" r="3" />
                  <circle cx="16.5" cy="9" r="2.5" />
                  <path d="M2.5 19.5c.9-3.2 3-5 5.5-5s4.6 1.8 5.5 5M14 14.6c2.6-.6 5.6.7 6.8 4.9" />
                </svg>
              </span>
              <b>{held.gruppen.gemeinsam.titel}</b>
              <small>{held.gruppen.gemeinsam.text}</small>
            </a>
          </li>
          <li>
            <a href="#organisieren">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <rect x="4" y="5" width="16" height="15" rx="2" />
                  <path d="M4 10h16M9 3v4M15 3v4" />
                </svg>
              </span>
              <b>{held.gruppen.organisieren.titel}</b>
              <small>{held.gruppen.organisieren.text}</small>
            </a>
          </li>
        </ul>
      </div>
    </section>
    <section className="o-abschnitt" id="lernen" aria-labelledby="t-lernen">
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">01</span>
          <div>
            <span className="o-kicker">
              <Ok />
              {lernen.kicker}
            </span>
            <h2 id="t-lernen">
              {lernen.titel.vor}
              <span className="o-hl">{lernen.titel.hl}</span>
            </h2>
          </div>
          <p className="o-lead">
            {lernen.lead.vor}
            <M an={wow}>{lernen.lead.mark}</M>
            {lernen.lead.nach}
          </p>
        </div>
        <div className="o-fx-raster">
          <article className="o-fx o-lime o-farbig">
            <h3>{lernen.hochladen.titel}</h3>
            <p>{lernen.hochladen.text}</p>
            <div className="o-mock" aria-hidden="true">
              <div className="o-formate">
                <span>
                  <i style={{ background: "#cfe6ff" }} />
                  {lernen.hochladen.foto}
                </span>
                <span>
                  <i style={{ background: "#ffd9bf" }} />
                  PDF
                </span>
                <span>
                  <i style={{ background: "#e3dcff" }} />
                  Word
                </span>
                <span>
                  <i style={{ background: "#fff2a8" }} />
                  GoodNotes
                </span>
              </div>
              <div className="o-hoch-zeile">
                <span>IMG_2041.jpg</span>
                <span className="o-spur">
                  <i />
                </span>
                <span>{lernen.hochladen.fertig}</span>
              </div>
            </div>
          </article>
          <article className="o-fx">
            <h3>{lernen.lernseiten.titel}</h3>
            <p>{lernen.lernseiten.text}</p>
            <div className="o-mock o-mini-seite" aria-hidden="true">
              <b>{lernen.lernseiten.beispiel}</b>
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
              <i />
              <i style={{ width: "70%" }} />
            </div>
          </article>
          <article className="o-fx o-sky o-farbig">
            <h3>{lernen.lernkarten.titel}</h3>
            <p>{lernen.lernkarten.text}</p>
            <div className="o-mock o-stapel" aria-hidden="true">
              {lernen.lernkarten.karten.map((k) => (
                <div key={k}>{k}</div>
              ))}
            </div>
          </article>
          <article className="o-fx o-peach o-farbig">
            <div className="o-fx-kopf">
              <h3>{lernen.podcast.titel}</h3>
              <PlusAbz title={sprache === "en" ? "Plus feature" : undefined} />
            </div>
            <p>{lernen.podcast.text}</p>
            <div className="o-mock" aria-hidden="true">
              <div className="o-player">
                <span className="o-pl-k">
                  <svg viewBox="0 0 24 24">
                    <path d="M7 4.5v15l12.5-7.5z" fill="#c6f432" />
                  </svg>
                </span>
                <div className="o-welle">
                  <i style={{ height: "40%" }} />
                  <i style={{ height: "70%" }} />
                  <i style={{ height: "55%" }} />
                  <i style={{ height: "90%" }} />
                  <i style={{ height: "60%" }} />
                  <i style={{ height: "35%" }} />
                  <i style={{ height: "80%" }} />
                  <i style={{ height: "50%" }} />
                  <i style={{ height: "95%" }} />
                  <i style={{ height: "65%" }} />
                  <i className="o-n" style={{ height: "45%" }} />
                  <i className="o-n" style={{ height: "75%" }} />
                  <i className="o-n" style={{ height: "30%" }} />
                  <i className="o-n" style={{ height: "85%" }} />
                  <i className="o-n" style={{ height: "55%" }} />
                  <i className="o-n" style={{ height: "40%" }} />
                  <i className="o-n" style={{ height: "70%" }} />
                  <i className="o-n" style={{ height: "50%" }} />
                </div>
                <small>{lernen.podcast.beispiel}</small>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="tutor" aria-labelledby="t-tutor-f">
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">02</span>
          <div>
            <span className="o-kicker">
              <Ok />
              {tutor.kicker}
            </span>
            <h2 id="t-tutor-f">
              {tutor.titel.vor}
              <span className="o-hl">{tutor.titel.hl}</span>
            </h2>
          </div>
          <p className="o-lead">
            {tutor.lead.vor}
            <M an={wow}>{tutor.lead.mark}</M>
            {tutor.lead.nach}
          </p>
        </div>
        <div className="o-tutor-f">
          <div>
            <div className="o-chat" role="img" aria-label={tutor.chat.label}>
              <div className="o-chat-kopf">
                <span className="o-ava">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
                  </svg>
                </span>
                <div>
                  <b>{tutor.chat.name}</b>
                  <small>{tutor.chat.kennt}</small>
                </div>
                <span className="o-chip2">{tutor.chat.modus}</span>
              </div>
              <div className="o-blase o-ich">{tutor.chat.frage}</div>
              <div className="o-blase o-ki">
                <span className="o-tipp">{tutor.chat.tipp}</span>
                <br />
                {tutor.chat.antwort}
              </div>
              <div className="o-blase o-ich">{tutor.chat.loesung}</div>
              <div className="o-chat-chips" aria-hidden="true">
                {tutor.chat.chips.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </div>
            <div className="o-limit" aria-label={tutor.limit.label}>
              <div className="o-limit-z">
                <span>{tutor.limit.gratis}</span>
                <span className="o-spur">
                  <i style={{ width: "20%" }} />
                </span>
                <b>{tutor.limit.gratisWert}</b>
              </div>
              <div className="o-limit-z">
                <span>{tutor.limit.plus}</span>
                <span className="o-spur">
                  <i style={{ width: "100%" }} />
                </span>
                <b>{tutor.limit.plusWert}</b>
              </div>
            </div>
          </div>
          <div className="o-fd-raster">
            <article className="o-fd o-s3 o-hervor">
              <h3>{tutor.stoff.titel}</h3>
              <p>{tutor.stoff.text}</p>
            </article>
            <article className="o-fd o-s3">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" />
                </svg>
              </span>
              <h3>{tutor.tipps.titel}</h3>
              <p>{tutor.tipps.text}</p>
            </article>
            <article className="o-fd o-s3">
              <div className="o-fx-kopf">
                <span className="o-ic">
                  <svg viewBox="0 0 24 24">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
                <PlusAbz title={sprache === "en" ? "Plus feature" : undefined} />
              </div>
              <h3>{tutor.foto.titel}</h3>
              <p>{tutor.foto.text}</p>
            </article>
            <article className="o-fd o-s3">
              <div className="o-fx-kopf">
                <span className="o-ic">
                  <svg viewBox="0 0 24 24">
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
                  </svg>
                </span>
                <PlusAbz title={sprache === "en" ? "Plus feature" : undefined} />
              </div>
              <h3>{tutor.muendlich.titel}</h3>
              <p>{tutor.muendlich.text}</p>
            </article>
            <article className="o-fd o-s3">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9 10h.01M15 10h.01M8.5 14.5c1.8 2 5.2 2 7 0" />
                </svg>
              </span>
              <h3>{tutor.einfach.titel}</h3>
              <p>{tutor.einfach.text}</p>
            </article>
            <article className="o-fd o-s3">
              <span className="o-ic">
                <svg viewBox="0 0 24 24">
                  <path d="M5 5h9M9.5 3v2M7 5c0 4 3 7 6 8M12 5c-.5 3.5-3 7-7 9M13 21l4-9 4 9M14.5 18h5" />
                </svg>
              </span>
              <h3>{tutor.latein.titel}</h3>
              <p>{tutor.latein.text}</p>
            </article>
          </div>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="ueben" aria-labelledby="t-ueben">
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">03</span>
          <div>
            <span className="o-kicker">
              <Ok />
              {ueben.kicker}
            </span>
            <h2 id="t-ueben">
              {ueben.titel.vor}
              <span className="o-hl">{ueben.titel.hl}</span>
            </h2>
          </div>
          <p className="o-lead">{ueben.lead}</p>
        </div>
        <div className="o-fx-raster">
          <article className="o-fx o-s4">
            <h3>{ueben.uebungen.titel}</h3>
            <p>{ueben.uebungen.text}</p>
            <div className="o-mock o-ueb" aria-hidden="true">
              <div className="o-frage">{ueben.uebungen.frage}</div>
              <div className="o-zahlen">
                <span>a = 2</span>
                <span>b = −8</span>
                <span>c = 6</span>
                <span className="o-neu">{ueben.uebungen.neu}</span>
              </div>
              <div className="o-weg">{ueben.uebungen.weg}</div>
            </div>
          </article>
          <article className="o-fx o-s2 o-lime o-farbig">
            <div className="o-fx-kopf">
              <h3>{ueben.probetest.titel}</h3>
              <PlusAbz title={sprache === "en" ? "Plus feature" : undefined} />
            </div>
            <p>{ueben.probetest.text}</p>
            <div className="o-mock o-probe" aria-hidden="true">
              <div className="o-ring">
                <svg viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15" style={{ stroke: "rgba(0,0,0,.15)" }} />
                  <circle cx="18" cy="18" r="15" style={{ stroke: "#111" }} strokeDasharray="80 95" strokeLinecap="round" />
                </svg>
                <b>2</b>
              </div>
              <div>
                <strong>{ueben.probetest.note}</strong>
                <small>{ueben.probetest.punkte}</small>
              </div>
            </div>
          </article>
          <article className="o-fx o-s2">
            <div className="o-fx-kopf">
              <h3>{ueben.eigene.titel}</h3>
              <PlusAbz title={sprache === "en" ? "Plus feature" : undefined} />
            </div>
            <p>{ueben.eigene.text}</p>
            <div className="o-mock o-prompt" aria-hidden="true">
              <div className="o-eingabe">
                <span>{ueben.eigene.eingabe}</span>
                <b>{ueben.eigene.los}</b>
              </div>
              <div className="o-vor">
                {ueben.eigene.vorschlaege.map((v) => (
                  <span key={v}>{v}</span>
                ))}
              </div>
            </div>
          </article>
          <article className="o-fx o-s4 o-lila o-farbig">
            <div className="o-fx-kopf">
              <h3>{ueben.matura.titel}</h3>
              <PlusAbz title={sprache === "en" ? "Plus feature" : undefined} />
            </div>
            <p>{ueben.matura.text}</p>
            <div className="o-mock o-matura" aria-hidden="true">
              <div>
                {ueben.matura.teil1}
                <em>{ueben.matura.format}</em>
              </div>
              <div>
                {ueben.matura.teil2}
                <em>{ueben.matura.format}</em>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="gemeinsam" aria-labelledby="t-gem" style={{ marginTop: "120px" }}>
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">04</span>
          <div>
            <span className="o-kicker">
              <Ok />
              {gemeinsam.kicker}
            </span>
            <h2 id="t-gem">
              {gemeinsam.titel.vor}
              <span className="o-hl">{gemeinsam.titel.hl}</span>
            </h2>
          </div>
          <p className="o-lead">{gemeinsam.lead}</p>
        </div>
        <div className="o-fd-raster">
          <article className="o-fd">
            <h3>{gemeinsam.gruppen.titel}</h3>
            <p>{gemeinsam.gruppen.text}</p>
            <div className="o-mock o-einladung" aria-hidden="true">
              <span>prepped.at/g/mathe-crew-6b</span>
              <b>{gemeinsam.gruppen.kopieren}</b>
            </div>
          </article>
          <article className="o-fd">
            <h3>{gemeinsam.teilen.titel}</h3>
            <p>{gemeinsam.teilen.text}</p>
            <div className="o-mock o-geteilt" aria-hidden="true">
              <div>
                <span className="o-av" style={{ background: "#cfe6ff" }}>JK</span>
                <span>{gemeinsam.teilen.stoff1}</span>
                <small>{gemeinsam.teilen.fach1}</small>
              </div>
              <div>
                <span className="o-av" style={{ background: "#ffd9bf" }}>AS</span>
                <span>{gemeinsam.teilen.stoff2}</span>
                <small>{gemeinsam.teilen.fach2}</small>
              </div>
            </div>
          </article>
          <article className="o-fd">
            <h3>{gemeinsam.challenges.titel}</h3>
            <p>{gemeinsam.challenges.text}</p>
            <div className="o-mock o-mini-podium" aria-hidden="true">
              <div className="o-p2">
                <span className="o-av" style={{ background: "#7cc4ff" }}>JK</span>
                <div className="o-st">2</div>
              </div>
              <div className="o-p1">
                <span className="o-av" style={{ background: "#c6f432" }}>{gemeinsam.challenges.du}</span>
                <div className="o-st">1</div>
              </div>
              <div className="o-p3">
                <span className="o-av" style={{ background: "#c9a7ff" }}>LM</span>
                <div className="o-st">3</div>
              </div>
            </div>
          </article>
          <article className="o-fd o-s3 o-hervor">
            <h3>{gemeinsam.pass.titel}</h3>
            <p>{gemeinsam.pass.text}</p>
            <div className="o-mock o-pass-mini" aria-hidden="true">
              <div>
                <span>{gemeinsam.pass.bestaetigt}</span>
                <span>8 / 10</span>
              </div>
              <div className="o-spur">
                <i />
              </div>
            </div>
            <Link className="o-pfeil-link" href={link(sprache, "/preise#gruppen-pass")} style={{ font: "700 15px var(--display)", color: "#111" }}>{gemeinsam.pass.mehr}</Link>
          </article>
          <article className="o-fd o-s3">
            <h3>{gemeinsam.lehrkraft.titel}</h3>
            <p>{gemeinsam.lehrkraft.text}</p>
            <div className="o-mock o-geteilt" aria-hidden="true">
              <div>
                <span className="o-av" style={{ background: "#e3dcff" }}>MH</span>
                <span>{gemeinsam.lehrkraft.beispiel}</span>
                <span className="o-chip-l">{gemeinsam.lehrkraft.neu}</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" id="organisieren" aria-labelledby="t-org">
      <div className="o-innen">
        <div className="o-gk">
          <span className="o-zahl" aria-hidden="true">05</span>
          <div>
            <span className="o-kicker">
              <Ok />
              {organisieren.kicker}
            </span>
            <h2 id="t-org">
              {organisieren.titel.vor}
              <span className="o-hl">{organisieren.titel.hl}</span>
            </h2>
          </div>
          <p className="o-lead">{organisieren.lead}</p>
        </div>
        <div className="o-fx-raster">
          <article className="o-fx">
            <h3>{organisieren.checkliste.titel}</h3>
            <p>{organisieren.checkliste.text}</p>
            <div className="o-mock o-cl" aria-hidden="true">
              <div className="o-cl-kopf">
                {organisieren.checkliste.kopf}
                <span>4 / 6</span>
              </div>
              <div className="o-balken">
                <i style={{ width: "67%" }} />
              </div>
              <ul>
                <li className="o-erledigt">
                  <Ok />
                  <span>{organisieren.checkliste.punkte[0]}</span>
                </li>
                <li className="o-erledigt">
                  <Ok />
                  <span>{organisieren.checkliste.punkte[1]}</span>
                </li>
                <li>
                  <Ok leer />
                  <span>{organisieren.checkliste.punkte[2]}</span>
                </li>
              </ul>
            </div>
          </article>
          <article className="o-fx o-sky o-farbig">
            <h3>{organisieren.kalender.titel}</h3>
            <p>{organisieren.kalender.text}</p>
            <div className="o-mock o-kal" aria-hidden="true" style={{ "--karte2": "#fff", "--linie": "rgba(0,0,0,.14)", "--muted": "#3b3b36" } as React.CSSProperties}>
              {organisieren.kalender.termine.map((termin) => (
                <div key={termin.datum}>
                  <span className="o-dat" style={{ color: "#111" }}>{termin.datum}</span>
                  <span>{termin.was}</span>
                  <span className="o-t">{termin.wann}</span>
                </div>
              ))}
            </div>
          </article>
          <article className="o-fx o-peach o-farbig">
            <h3>{organisieren.schule.titel}</h3>
            <p>{organisieren.schule.text}</p>
            <div className="o-mock o-such-mock" aria-hidden="true">
              <div className="o-schulsuche">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input tabIndex={-1} defaultValue="BRG Musterstadt" readOnly />
                <button type="button" tabIndex={-1}>{organisieren.schule.suchen}</button>
              </div>
              <div className="o-treffer">
                <span className="o-av" style={{ background: "var(--lime)" }}>BRG</span>
                <div>
                  <b>BRG Musterstadt</b>
                  <small>{organisieren.schule.treffer}</small>
                </div>
              </div>
            </div>
          </article>
          <article className="o-fx o-lime o-farbig">
            <h3>{organisieren.ueberall.titel}</h3>
            <p>{organisieren.ueberall.text}</p>
            <div className="o-mock o-geraete" aria-hidden="true">
              <span className="o-geraet o-h">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="o-geraet o-t">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="o-geraet o-l">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="o-install">{organisieren.ueberall.installieren}</span>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section className="o-abschnitt" aria-labelledby="t-ehrlich">
      <div className="o-innen">
        <span className="o-kicker">
          <Ok />
          {ehrlich.kicker}
        </span>
        <h2 id="t-ehrlich" className="o-h2-breit">
          {ehrlich.titel.vor}
          <span className="o-hl">{ehrlich.titel.hl}</span>
          {ehrlich.titel.nach}
        </h2>
        <div className="o-ehrlich">
          {ehrlich.punkte.map((p) => (
            <div key={p.titel}>
              <span className="o-x" aria-hidden="true">✕</span>
              <b>{p.titel}</b>
              <span>{p.text}</span>
            </div>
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
        {sp && (
          <p className="o-lead" data-startphase="">
            {schluss.startphase.vor}
            {sp.bis}
            {schluss.startphase.nach}
            {unter14 && <small className="o-u14">{HINWEISE[sprache].unter14}</small>}
          </p>
        )}
        <div className="o-aktionen">
          <Link className="o-knopf" href="/registrieren">
            {schluss.starten}
            <Pfeil />
          </Link>
          <Link className="o-knopf o-geist" href={link(sprache, "/so-funktionierts")}>{schluss.soFunktionierts}</Link>
        </div>
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
