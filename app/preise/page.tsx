import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { HINWEISE, oeffentlicheLage, startphaseOeffentlich } from "@/lib/oeffentlich";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  const [sp, sprache] = await Promise.all([startphaseOeffentlich(), spracheAktuell()]);
  const t = TEXTE[sprache].meta;
  return oeffentlicheSeite({
    titel: t.titel,
    beschreibung: sp ? t.beschreibungSp(sp.bis) : t.beschreibung,
    pfad: "/preise",
    sprache,
  });
}

type VgTexte = (typeof TEXTE)["de"]["vergleich"];
/** Zelle der Vergleichstabelle: j = enthalten, n = nicht enthalten, sonst ein Wert (klein = kleinere Schrift) */
type Zelle = "j" | "n" | { wert: (t: VgTexte) => string; klein?: boolean };
type VgZeile = { gruppe: keyof VgTexte["gruppen"] } | { zeile: keyof VgTexte["zeilen"]; zellen: [Zelle, Zelle, Zelle, Zelle] };

const fest = (wert: string): Zelle => ({ wert: () => wert });
const mehr: Zelle = { wert: (t) => t.mehr };

/** Vergleichstabelle: Spalten Gratis, Plus, Schul-Plan, Schulen & Träger (Texte in texte.tsx) */
const VERGLEICH: VgZeile[] = [
  { gruppe: "lernen" },
  { zeile: "hochladen", zellen: ["j", "j", "j", "j"] },
  { zeile: "stapel", zellen: [fest("3"), mehr, mehr, mehr] },
  { zeile: "lernseiten", zellen: ["j", "j", "j", "j"] },
  { zeile: "uebungenBauen", zellen: ["n", "j", "j", "j"] },
  { zeile: "neuBauen", zellen: ["n", "j", "j", "j"] },
  { zeile: "podcast", zellen: ["n", "j", "j", "j"] },
  { gruppe: "tutor" },
  { zeile: "fragen", zellen: [fest("10"), fest("50"), fest("50"), fest("50")] },
  { zeile: "tipps", zellen: ["j", "j", "j", "j"] },
  { zeile: "foto", zellen: ["n", "j", "j", "j"] },
  { zeile: "muendlich", zellen: ["n", "j", "j", "j"] },
  { gruppe: "ueben" },
  { zeile: "checkliste", zellen: ["j", "j", "j", "j"] },
  { zeile: "uebungen", zellen: ["n", "j", "j", "j"] },
  { zeile: "probetest", zellen: ["n", "j", "j", "j"] },
  { zeile: "matura", zellen: ["n", "j", "j", "j"] },
  { gruppe: "gemeinsam" },
  { zeile: "gruppen", zellen: ["j", "j", "j", "j"] },
  { zeile: "gruppenPass", zellen: ["j", "j", "j", "j"] },
  { gruppe: "schulen" },
  { zeile: "schulPlus", zellen: ["n", "n", "j", "j"] },
  { zeile: "kiBudget", zellen: ["n", "n", "j", "j"] },
  { zeile: "mehrereSchulen", zellen: ["n", "n", "n", "j"] },
  { zeile: "avv", zellen: ["n", "n", { wert: (t) => t.aufAnfrage, klein: true }, { wert: (t) => t.aufAnfrage, klein: true }] },
  { zeile: "ansprechperson", zellen: ["n", "n", "n", "j"] },
];

function VgZelle({ zelle, t }: { zelle: Zelle; t: VgTexte }) {
  if (zelle === "j") return <Ok label={t.enthalten} />;
  if (zelle === "n")
    return (
      <span className="o-nein" aria-label={t.nichtEnthalten}>
        –
      </span>
    );
  return zelle.klein ? (
    <span className="o-wert" style={{ fontSize: "14px" }}>
      {zelle.wert(t)}
    </span>
  ) : (
    <span className="o-wert">{zelle.wert(t)}</span>
  );
}

const MITGLIEDER = [
  { farbe: "#c6f432", kuerzel: "LM", name: "Lena" },
  { farbe: "#cfe6ff", kuerzel: "JK", name: "Jonas" },
  { farbe: "#ffd9bf", kuerzel: "AS", name: "Aylin" },
  { farbe: "#e3dcff", kuerzel: "MB", name: "Max" },
  { farbe: "#fff2a8", kuerzel: "SR", name: "Sara" },
  { farbe: "#cfe6ff", kuerzel: "TP", name: "Tim" },
  { farbe: "#ffd9bf", kuerzel: "NH", name: "Nora" },
  { farbe: "#c6f432", kuerzel: "EK", name: "Emil" },
];

/**
 * Preise (Etappe 6). Plan-Karten so gebaut, dass später echte Preise (monatlich/jährlich) eingesetzt werden können;
 * bis dahin „Preis folgt“. Alles zur Startphase nur, solange sie läuft (Datum aus dem Admin).
 * Zweisprachig: /preise und /en/pricing (Texte in texte.tsx, Sprache aus lib/sprache-server.ts).
 */
export default async function PreiseSeite() {
  const [{ sp, demo, unter14 }, sprache] = await Promise.all([oeffentlicheLage(), spracheAktuell()]);
  const t = TEXTE[sprache];
  const h = HINWEISE[sprache];
  const p = t.plaene;
  const vg = t.vergleich;
  const anfrage = link(sprache, "/fuer-schulen#anfrage");
  return (
    <OeffentlicherRahmen seite="preise" familie="f1" aktiv="preise">
    <section className="o-held-seite" aria-labelledby="titel">
      <div className="o-innen">
        <div>
          {sp && (
            <a className="o-etikett" href="#gruender" data-startphase="">
              <span className="o-punkt" />
              <span>{t.held.etikett(sp.bis)}</span>
            </a>
          )}
          {sp ? (
            <h1 id="titel">
              <span className="o-zeile">{t.held.titelSp[0]}</span>
              <span className="o-zeile">
                <span className="o-mark">
                  {t.held.titelSp[1]}
                  <MarkHaken />
                </span>
              </span>
            </h1>
          ) : (
            <h1 id="titel">
              <span className="o-zeile">{t.held.titel[0]}</span>
              <span className="o-zeile">
                <span className="o-mark">
                  {t.held.titel[1]}
                  <MarkHaken />
                </span>
              </span>
            </h1>
          )}
          {sp ? (
            <p className="o-unter" data-startphase="">
              {t.held.unterSp(sp.bis)}
              {sp.gruenderMonate > 0 && (
                <>
                  {" "}
                  {t.held.unterGruender(sp.gruenderMonate)}
                </>
              )}{" "}
              {h.keinAbo}
            </p>
          ) : (
            <p className="o-unter">{t.held.unter}</p>
          )}
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {t.held.start}
              <Pfeil />
            </Link>
            <a className="o-knopf o-hell" href="#vergleich">
              {t.held.vergleichen}
            </a>
          </div>
          {sp && unter14 && <small className="o-u14">{h.unter14}</small>}
        </div>
        {sp && (
        <div className="o-ticket-buehne" aria-hidden="true">
          <div className="o-ticket">
            <div className="o-ticket-l">
              <span className="o-klabel">{t.ticket.label}</span>
              <b>
                {t.ticket.zeile1}
                <br />
                {t.ticket.zeile2}
              </b>
              <ul>
                {t.ticket.punkte.map((punkt) => (
                  <li key={punkt}>
                    <Ok />
                    {punkt}
                  </li>
                ))}
              </ul>
            </div>
            <div className="o-ticket-r" data-startphase="">
              <small>{t.ticket.gueltigBis}</small>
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
              {t.ticket.gruender}
            </span>
            <b>{t.ticket.geschenkt(sp.gruenderMonate)}</b>
            <p>{t.ticket.fuerAlle(sp.kurz)}</p>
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
              {p.kicker}
            </span>
            <h2 id="t-plaene">
              {p.titel}
              <span className="o-hl">{p.titelHl}</span>
            </h2>
          </div>
          <p className="o-lead">{p.lead}</p>
        </div>
        <div className="o-umschalt-zeile">
          <div className="o-umschalter" role="group" aria-label={p.abrechnung}>
            <span className="o-an">{p.monatlich}</span>
            <span>{p.jaehrlich}</span>
          </div>
          <span className="o-chip-o">{sp ? p.preiseFolgenSp : p.preiseFolgen}</span>
        </div>
        <div className="o-plaene4">
          <article className="o-plan">
            <div>
              <span className="o-fuer">{p.gratis.fuer}</span>
              <h3>{p.gratis.name}</h3>
            </div>
            <div>
              <div className="o-preis-gross">{p.gratis.preis}</div>
              <p className="o-preis-unter">{p.gratis.unter}</p>
            </div>
            <div className="o-trenner" />
            <ul>
              {p.gratis.punkte.map((punkt) => (
                <li key={punkt}>
                  <Ok />
                  {punkt}
                </li>
              ))}
            </ul>
            <Link className="o-knopf o-hell" href="/registrieren">
              {p.gratis.knopf}
            </Link>
          </article>
          <article className="o-plan o-plus o-nacht">
            {sp && <span className="o-plan-stempel">{p.plus.stempel}</span>}
            <div>
              <span className="o-fuer">{p.plus.fuer}</span>
              <h3>{p.plus.name}</h3>
            </div>
            <div>
              <div className="o-preis-gross o-text">{p.plus.preis}</div>
              {sp && (
                <p className="o-preis-unter" data-startphase="">
                  {p.plus.unterSp(sp.kurz)}
                </p>
              )}
            </div>
            <div className="o-trenner" />
            <ul>
              {p.plus.punkte.map((punkt) => (
                <li key={punkt}>
                  <Ok />
                  {punkt}
                </li>
              ))}
            </ul>
            <Link className="o-knopf" href="/registrieren">
              {sp ? p.plus.knopfSp : p.plus.knopf}
            </Link>
          </article>
          <article className="o-plan o-schule o-farbig">
            <div>
              <span className="o-fuer">{p.schule.fuer}</span>
              <h3>{p.schule.name}</h3>
            </div>
            <div>
              <div className="o-preis-gross o-text">{p.schule.preis}</div>
              <p className="o-preis-unter">{p.schule.unter}</p>
            </div>
            <div className="o-trenner" />
            <ul>
              {p.schule.punkte.map((punkt) => (
                <li key={punkt}>
                  <Ok />
                  {punkt}
                </li>
              ))}
            </ul>
            <Link className="o-knopf o-tinte" href={anfrage}>
              {p.schule.knopf}
            </Link>
          </article>
          <article className="o-plan o-traeger o-farbig">
            <div>
              <span className="o-fuer">{p.traeger.fuer}</span>
              <h3>{p.traeger.name}</h3>
            </div>
            <div>
              <div className="o-preis-gross o-text">{p.traeger.preis}</div>
              <p className="o-preis-unter">{p.traeger.unter}</p>
            </div>
            <div className="o-trenner" />
            <ul>
              {p.traeger.punkte.map((punkt) => (
                <li key={punkt}>
                  <Ok />
                  {punkt}
                </li>
              ))}
            </ul>
            <Link className="o-knopf o-hell" href={anfrage}>
              {p.traeger.knopf}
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
            {t.gruppenPass.kicker}
          </span>
          <h2 id="t-gp">
            {t.gruppenPass.titel}
            <span className="o-hl">{t.gruppenPass.titelHl}</span>
          </h2>
          <p className="o-lead">{t.gruppenPass.lead}</p>
          <ol className="o-gp-schritte">
            {t.gruppenPass.schritte.map((s) => (
              <li key={s.titel}>
                <div>
                  <b>{s.titel}</b>
                  <span>{s.text}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="o-gruppe" role="img" aria-label={t.gruppenPass.beispielLabel}>
          <span className="o-gp-sticker" aria-hidden="true">{t.gruppenPass.sticker}</span>
          <div className="o-gruppe-kopf">
            <span className="o-ava" style={{ background: "var(--lime)" }}>6B</span>
            <div>
              <b>{t.gruppenPass.gruppe}</b>
              <small>{t.gruppenPass.gruppeUnter}</small>
            </div>
            <span className="o-chip-l">{t.gruppenPass.chip}</span>
          </div>
          <div className="o-mitglieder">
            {MITGLIEDER.map((m) => (
              <div className="o-mitglied" key={m.kuerzel}>
                <i style={{ background: m.farbe }}>{m.kuerzel}</i>
                {m.name}
              </div>
            ))}
            <div className="o-mitglied o-offen">
              <i>+</i>
              {t.gruppenPass.frei}
            </div>
            <div className="o-mitglied o-offen">
              <i>+</i>
              {t.gruppenPass.frei}
            </div>
          </div>
          <div className="o-gp-balken">
            <div>
              <span>{t.gruppenPass.bestaetigt}</span>
              <b>8 / 10</b>
            </div>
            <div className="o-spur">
              <i />
            </div>
          </div>
          <div className="o-einladung">
            <span>prepped.at/g/mathe-crew-6b</span>
            <b>{t.gruppenPass.linkKopieren}</b>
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
              {t.gruender.kicker}
            </span>
            <h2 id="t-gruender">
              {t.gruender.titel}
              <span className="o-hl">{t.gruender.titelHl}</span>
            </h2>
          </div>
          <p className="o-lead">{t.gruender.lead(sp.bis, sp.gruenderMonate)}</p>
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
              <small>{t.gruender.heute.klein}</small>
              <b>{t.gruender.heute.titel}</b>
              <span>{t.gruender.heute.text}</span>
            </div>
            <div>
              <small>{t.gruender.bis.klein(sp.kurz)}</small>
              <b>
                <span className="o-hl-b">{t.gruender.bis.titel}</span>
              </b>
              <span>{t.gruender.bis.text}</span>
            </div>
            <div>
              <small>{t.gruender.danach.klein}</small>
              <b>{t.gruender.danach.titel(sp.gruenderMonate)}</b>
              <span>{t.gruender.danach.text}</span>
            </div>
            <div>
              <small>{t.gruender.dann.klein}</small>
              <b>{t.gruender.dann.titel}</b>
              <span>{t.gruender.dann.text}</span>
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
              {vg.kicker}
            </span>
            <h2 id="t-vergleich" className="o-h2-breit">
              {vg.titel}
              <span className="o-hl">{vg.titelHl}</span>
            </h2>
          </div>
          <p className="o-lead">{vg.lead}{sp && vg.leadSp}</p>
        </div>
        <p className="o-wisch-hinweis">{vg.wischen}</p>
        <div className="o-vg-huelle">
          <div className="o-vg-scroll">
            <table className="o-vg">
              <thead>
                <tr>
                  <th scope="col">{vg.funktion}</th>
                  <th scope="col">
                    <b>{vg.spalten.gratis.name}</b>
                    <small>{vg.spalten.gratis.preis}</small>
                  </th>
                  <th scope="col" className="o-sp-plus">
                    <b>{vg.spalten.plus.name}</b>
                    <small>{vg.spalten.plus.preis}</small>
                  </th>
                  <th scope="col">
                    <b>{vg.spalten.schule.name}</b>
                    <small>{vg.spalten.schule.preis}</small>
                  </th>
                  <th scope="col">
                    <b>{vg.spalten.traeger.name}</b>
                    <small>{vg.spalten.traeger.preis}</small>
                  </th>
                </tr>
              </thead>
              <tbody>
                {VERGLEICH.map((z, i) => {
                  if ("gruppe" in z)
                    return (
                      <tr className="o-gruppe-z" key={z.gruppe}>
                        <td colSpan={i === 0 ? 1 : undefined}>{vg.gruppen[z.gruppe]}</td>
                        <td />
                        <td className="o-sp-plus" />
                        <td />
                        <td />
                      </tr>
                    );
                  const zeile: { name: string; klein?: string } = vg.zeilen[z.zeile];
                  return (
                    <tr key={z.zeile}>
                      <td>
                        {zeile.name}
                        {zeile.klein && <small>{zeile.klein}</small>}
                      </td>
                      {z.zellen.map((zelle, s) => (
                        <td key={s} className={s === 1 ? "o-sp-plus" : undefined}>
                          <VgZelle zelle={zelle} t={vg} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {sp && (
          <div className="o-vg-fuss">
            <span>
              <Ok />
              <span style={{ display: "block" }}>{vg.fussSp(sp.kurz)}</span>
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
            {t.faq.kicker}
          </span>
          <h2 id="t-faq">
            {t.faq.titel}
            <span className="o-hl">{t.faq.titelHl}</span>
          </h2>
          <p className="o-lead">{t.faq.lead}</p>
        </div>
        <div>
          {sp ? (
            <>
              <details open>
                <summary>{t.faq.jetztFrage}</summary>
                <p>
                  {t.faq.jetztAntwort(sp.bis)}
                  {h.keinAbo}
                  {unter14 && ` ${h.unter14}`}
                </p>
              </details>
              <details>
                <summary>{t.faq.danachFrage(sp.bis)}</summary>
                <p>
                  {t.faq.danachAntwort}
                  {sp.gruenderMonate > 0 && t.faq.danachGruender(sp.bis, sp.gruenderMonate)}
                </p>
              </details>
            </>
          ) : (
            <details open>
              <summary>{t.faq.kostenFrage}</summary>
              <p>{t.faq.kostenAntwort}</p>
            </details>
          )}
          <details>
            <summary>{t.faq.passFrage}</summary>
            <p>{t.faq.passAntwort}</p>
          </details>
          <details>
            <summary>{t.faq.schuleFrage}</summary>
            <p>{t.faq.schuleAntwort}</p>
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
            {t.schluss.start}
            <Pfeil />
          </Link>
          {demo && (
            <Link className="o-knopf o-geist" href="/demo">
              {t.schluss.demo}
            </Link>
          )}
        </div>
      </div>
    </section>
    </OeffentlicherRahmen>
  );
}
