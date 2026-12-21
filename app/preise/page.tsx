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
type VgZeile = { gruppe: keyof VgTexte["gruppen"] } | { zeile: keyof VgTexte["zeilen"]; zellen: [Zelle, Zelle] };

const fest = (wert: string): Zelle => ({ wert: () => wert });
const mehr: Zelle = { wert: (t) => t.mehr };

/** Vergleichstabelle: Spalten Gratis und Plus (Texte in texte.tsx). Schulen stehen auf /fuer-schulen. */
const VERGLEICH: VgZeile[] = [
  { gruppe: "lernen" },
  { zeile: "hochladen", zellen: ["j", "j"] },
  { zeile: "stapel", zellen: [fest("3"), mehr] },
  { zeile: "lernseiten", zellen: ["j", "j"] },
  { zeile: "uebungenBauen", zellen: ["n", "j"] },
  { zeile: "neuBauen", zellen: ["n", "j"] },
  { zeile: "podcast", zellen: ["n", "j"] },
  { gruppe: "tutor" },
  { zeile: "fragen", zellen: [fest("10"), fest("50")] },
  { zeile: "tipps", zellen: ["j", "j"] },
  { zeile: "foto", zellen: ["n", "j"] },
  { zeile: "muendlich", zellen: ["n", "j"] },
  { gruppe: "ueben" },
  { zeile: "checkliste", zellen: ["j", "j"] },
  { zeile: "uebungen", zellen: ["n", "j"] },
  { zeile: "probetest", zellen: ["n", "j"] },
  { zeile: "matura", zellen: ["n", "j"] },
  { gruppe: "gemeinsam" },
  { zeile: "gruppen", zellen: ["j", "j"] },
  { zeile: "gruppenPass", zellen: ["j", "j"] },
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
 * Preise (Etappe 6): Gratis und Plus, Gruppen-Pass, Vergleichstabelle (zugeklappt). Bis es einen Preis gibt „Preis folgt“;
 * kein Monat/Jahr-Umschalter ohne Jahrespreis. Schulen stehen auf /fuer-schulen (nur ein Link hier).
 * Alles zur Startphase nur, solange sie läuft (Datum aus dem Admin). Der Gründer-Vorteil steht nur im Ticket.
 * Zweisprachig: /preise und /en/pricing (Texte in texte.tsx, Sprache aus lib/sprache-server.ts).
 */
export default async function PreiseSeite() {
  const [{ sp, demo, unter14 }, sprache] = await Promise.all([oeffentlicheLage(), spracheAktuell()]);
  const t = TEXTE[sprache];
  const h = HINWEISE[sprache];
  const p = t.plaene;
  const vg = t.vergleich;
  const anfrage = link(sprache, "/fuer-schulen#plaene");
  return (
    <OeffentlicherRahmen seite="preise" familie="f1" aktiv="preise">
    <section className="o-held-seite" aria-labelledby="titel">
      <div className="o-innen">
        <div>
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
              {t.held.unterSp(sp.bis)} {h.keinAbo}
            </p>
          ) : (
            <p className="o-unter">{t.held.unter}</p>
          )}
          <div className="o-aktionen">
            <Link className="o-knopf" href="/registrieren">
              {t.held.start}
              <Pfeil />
            </Link>
            <a className="o-knopf o-hell" href="#plaene">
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
          <h2 id="t-plaene">{p.titel}</h2>
        </div>
        {/* nur zwei Karten: Raster passt sich an (auf dem Handy eine Spalte) */}
        <div className="o-plaene4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}>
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
              {p.plus.knopf}
            </Link>
          </article>
        </div>
        <p style={{ marginTop: "28px" }}>
          <Link className="o-pfeil-link" href={anfrage}>
            {p.schulen}
          </Link>
        </p>
      </div>
    </section>
    <section className="o-nacht o-nacht-band" id="gruppen-pass" aria-labelledby="t-gp" style={{ marginTop: "120px" }}>
      <div className="o-innen o-gp-raster">
        <div>
          <h2 id="t-gp">
            {t.gruppenPass.titel}
            <span className="o-hl">{t.gruppenPass.titelHl}</span>
          </h2>
          <p className="o-lead">{t.gruppenPass.lead}</p>
          <ol className="o-gp-schritte">
            {t.gruppenPass.schritte.map((schritt) => (
              <li key={schritt}>
                <div>
                  <b>{schritt}</b>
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
    <section className="o-abschnitt" id="vergleich" aria-labelledby="t-vergleich">
      <div className="o-innen">
        {/* Tabelle zugeklappt: die Karten oben reichen den meisten */}
        <details>
          <summary style={{ cursor: "pointer" }}>
            <h2 id="t-vergleich" style={{ display: "inline" }}>
              {vg.titel}
            </h2>
          </summary>
        <div className="o-vg-huelle" style={{ marginTop: "24px" }}>
          <div className="o-vg-scroll">
            <table className="o-vg" style={{ minWidth: 0 }}>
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
        </div>
        </details>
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
