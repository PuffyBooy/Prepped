import type { Metadata } from "next";
import Link from "next/link";
import Ikon, { type IkonName } from "@/components/Ikon";
import { schalterAn } from "@/lib/schalter";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";
import { NurAnsehenHinweis } from "../BereichKopf";
import { kontoNutzer } from "../konto-daten";
import { mitgliedschaftLaden, type Etikett, type PlusKachel, type Vorschau } from "./daten";
import { FunktionsFilter, WunschKnopf } from "./Teile";
import { aboLaeuft, bezahlStandSicher } from "./bezahl-daten";
import { AboVerwaltenKnopf, PlusHolenKnopf } from "./PlusHolen";
import type { BezahlStand } from "@/lib/zahlung-vertrag";
import "./mitgliedschaft.css";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta };
}

type T = (typeof TEXTE)["de"];

/**
 * Etappe 6.3: Konto → Mitgliedschaft (früher „Plan & Codes“, Adresse bleibt /konto/plan, alte Anker #plan führen her).
 * Oben vier Pakete (Gratis, Plus, Duo, Schularbeits-Pass) wie in einem Shop, „Dein Plan“ nach dem echten Plan; darunter die
 * Zeitleiste (nur Startphase/Gründer-Plus), alle Plus-Funktionen als Kacheln mit Status und das Grundpaket.
 * Codes einlösen: Konto → Schule & Klassen (ein Feld für alle Codes).
 */
export default async function MitgliedschaftSeite({ searchParams }: { searchParams: Promise<{ bezahlt?: string; abbruch?: string }> }) {
  const nutzer = await kontoNutzer();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const q = await searchParams;
  const [m, wunsch, bezahl] = await Promise.all([
    mitgliedschaftLaden(nutzer, sprache),
    nutzer.demo || nutzer.ansichtVon ? Promise.resolve(false) : schalterAn("feedback_knopf", nutzer),
    // Bezahlen für Plus (Schalter „bezahlen“): null = aus, dann bleibt alles wie bisher („Preis folgt“, „Bald verfügbar“)
    bezahlStandSicher(nutzer),
  ]);
  const tb = t.bezahlen;
  const abo = aboLaeuft(bezahl) ? bezahl!.abo : null;
  // Rückkehr von der Stripe-Kasse: ?bezahlt=1 (der Webhook kann ein paar Sekunden hinterher sein) oder ?abbruch=1
  const rueckkehr = !bezahl ? null : q.bezahlt === "1" ? "bezahlt" : q.abbruch === "1" ? "abbruch" : null;
  const frei = m.kacheln.filter((k) => k.frei).length;
  const lehrkraft = nutzer.rolle !== "mitglied";

  return (
    <div className="konto-seite ms-seite sprung-ziel" id="plan" data-zustand={m.zustand} data-mein={m.mein}>
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <header className="konto-kopf">
        <Link href="/konto" className="konto-zurueck">
          {t.zurueck}
        </Link>
        <span className="konto-eyebrow">{t.eyebrow}</span>
        <h1>
          {m.kopf.vor}
          <mark>{m.kopf.mark}</mark>
          {m.kopf.nach}
        </h1>
        <p className="leise ms-lead">{m.kopf.text}</p>
      </header>

      {rueckkehr && (
        <div className="ms-hinweis ms-rueckkehr" role="status" data-bezahl-rueckkehr={rueckkehr}>
          <span className={`ms-kz${rueckkehr === "bezahlt" ? " gut" : ""}`}>
            <Ikon name={rueckkehr === "bezahlt" ? "haken" : "zurueck"} groesse={18} />
          </span>
          <div>
            <b>{rueckkehr === "bezahlt" ? tb.bezahltTitel : tb.abbruchTitel}</b>
            <p>{rueckkehr === "bezahlt" ? tb.bezahltText : tb.abbruchText}</p>
          </div>
        </div>
      )}

      {/* ---------- Pakete ---------- */}
      <div className="ms-pakete" role="list" aria-label={t.pakete}>
        <article className={`ms-paket${m.mein === "gratis" ? " mein" : ""}`} role="listitem" data-paket="gratis">
          {m.mein === "gratis" && <MeinPlanMarke t={t} />}
          <div>
            <span className="ms-zeichen">
              <Ikon name="start" groesse={18} />
            </span>
            <span className="ms-fuer">{t.fuerAlle}</span>
            <h2 data-plan-name={m.mein === "gratis" ? "" : undefined}>{m.mein === "gratis" ? m.planName : t.gratis}</h2>
          </div>
          <div>
            <div className="ms-preis">{t.kostenlos}</div>
            <div className="ms-unter" data-plan-quelle={m.mein === "gratis" ? "" : undefined}>
              {m.mein === "gratis" ? m.planQuelle : t.ohneAblauf}
            </div>
          </div>
          <div className="ms-status">
            <EtikettZeichen e={{ art: "inklusive", text: t.inklusive }} />
          </div>
          <Liste punkte={m.gratisListe} />
          <span className="knopf geist klein ms-knopf-info">{m.mein === "gratis" ? t.istDabei : t.inDeinemPlan}</span>
        </article>

        <article className={`ms-paket ms-plus${m.mein === "plus" ? " mein" : ""}`} role="listitem" data-paket="plus">
          {m.mein === "plus" && <MeinPlanMarke t={t} />}
          {m.plus.stempel && <span className="ms-stempel">{t.jetztGratis}</span>}
          <div>
            <span className="ms-fuer">{t.heissePhase}</span>
            <h2 data-plan-name={m.mein === "plus" ? "" : undefined}>
              <span className="ms-plus-z">
                <Ikon name="plus" groesse={18} strich={3} />
              </span>
              Plus
            </h2>
          </div>
          <div>
            {bezahl?.preis ? (
              <div className="ms-preis" data-plus-preis="">
                {bezahl.preis.betrag} <small>{tb.intervall(bezahl.preis.intervall)}</small>
              </div>
            ) : (
              <div className="ms-preis">{t.preisFolgt}</div>
            )}
            <div className="ms-unter" data-plan-quelle={m.mein === "plus" ? "" : undefined}>
              {m.mein === "plus" ? m.planQuelle : bezahl && m.zustand === "gratis" ? tb.monatlichKuendbar : m.plus.unter}
            </div>
          </div>
          <div className="ms-status">
            <EtikettZeichen e={m.plus.etikett} />
            {bezahl?.testmodus && (
              <span className="ms-et test" title={tb.testmodusTitel} data-testmodus="">
                {tb.testmodus}
              </span>
            )}
          </div>
          <Liste punkte={m.plusListe} />
          {abo ? (
            <AboStand abo={abo} t={t} />
          ) : m.plus.knopf ? (
            <span className="knopf geist klein ms-knopf-info">{m.plus.knopf}</span>
          ) : bezahl ? (
            <PlusHolenKnopf stand={bezahl} />
          ) : (
            <BaldKnopf t={t} />
          )}
        </article>

        <article className="ms-paket" role="listitem" data-paket="duo">
          <div>
            <span className="ms-zeichen peach">
              <Ikon name="personen" groesse={18} />
            </span>
            <span className="ms-fuer">{t.duoFuer}</span>
            <h2>Duo</h2>
          </div>
          <div>
            <div className="ms-preis">{t.preisFolgt}</div>
            <div className="ms-unter">{t.duoUnter}</div>
          </div>
          <div className="ms-status">
            <EtikettZeichen e={{ art: "zu", text: t.nichtDabei }} />
          </div>
          <MehrListe punkte={t.duoListe} t={t} />
          <BaldKnopf t={t} />
        </article>

        <article className="ms-paket" role="listitem" data-paket="pass">
          <div>
            <span className="ms-zeichen sky">
              <Ikon name="pruefungen" groesse={18} />
            </span>
            <span className="ms-fuer">{t.passFuer}</span>
            <h2>{t.passName}</h2>
          </div>
          <div>
            <div className="ms-preis">{t.preisFolgt}</div>
            <div className="ms-unter">{t.passUnter}</div>
          </div>
          <div className="ms-status">
            <EtikettZeichen e={{ art: "zu", text: t.nichtDabei }} />
          </div>
          <MehrListe punkte={t.passListe} t={t} />
          <BaldKnopf t={t} />
        </article>
      </div>

      {m.mein === "zeile" ? (
        <div className="ms-schulzeile mein" data-paket="anderer">
          <Ikon name={m.admin ? "einstellungen" : "schule"} groesse={18} />
          <span>
            <b data-plan-name="">{m.planName}</b> · <span data-plan-quelle="">{m.planQuelle}</span>
          </span>
          <span className="ms-marke-klein">
            <Ikon name="haken" groesse={13} strich={3} /> {t.deinPlan}
          </span>
        </div>
      ) : (
        <div className="ms-schulzeile">
          <Ikon name="schule" groesse={18} />
          <span>{t.schuleKann}</span>
          <Link href="/fuer-schulen">
            {lehrkraft ? t.schulPlan : t.lehrkraftErzaehlen} <Ikon name="pfeil" groesse={16} />
          </Link>
        </div>
      )}

      {/* ---------- Zeitleiste ---------- */}
      {m.zeit && (
        <section className="ms-zeit" aria-label={t.zeitleiste} data-zeitleiste="">
          <div className="ms-tage">
            {m.zeit.tage}
            <small>{m.zeit.tageText}</small>
          </div>
          <div className="ms-zl" style={{ gridTemplateColumns: m.zeit.segmente.map((_, n) => (n === 0 && m.zustand === "startphase" ? "2.4fr" : "1fr")).join(" ") }}>
            {m.zeit.segmente.map((s) => (
              <div key={s.name} className={`ms-st ${s.art}`} style={s.p !== undefined ? ({ "--p": `${s.p}%` } as React.CSSProperties) : undefined}>
                <i>{s.p !== undefined && <span className="ms-jetzt" style={{ left: `${s.p}%` }} />}</i>
                <span>
                  <b>{s.name}</b>
                  <small>{s.unter}</small>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Plus-Funktionen ---------- */}
      {m.kacheln.length > 0 && (
        <FunktionsFilter
          titel={m.admin ? t.admin.wasPlus : t.allePlus}
          satz={
            m.admin
              ? t.admin.satz
              : frei === 0
                ? t.nullVon(m.kacheln.length)
                : t.aktivVon(frei, m.kacheln.length, m.aktivBis ? t.datum(m.aktivBis) : null)
          }
          zahlen={{ alle: m.kacheln.length, aktiv: frei, zu: m.kacheln.length - frei }}
        >
          {m.kacheln.map((k) => (
            <Kachel key={k.schluessel} k={k} t={t} />
          ))}
          {wunsch && (
            <article className="ms-kachel ms-wunsch" data-wunsch="">
              <div className="ms-vorschau">
                <span className="ms-wunsch-satz">
                  {t.wunschSatz[0]}
                  <br />
                  {t.wunschSatz[1]}
                </span>
              </div>
              <h3>{t.wunschTitel}</h3>
              <p>{t.wunschText}</p>
              <div className="ms-fuss">
                <WunschKnopf />
              </div>
            </article>
          )}
        </FunktionsFilter>
      )}

      {/* ---------- Grundpaket ---------- */}
      <details className="ms-auf">
        <summary className="ms-zwischen">
          {t.grundpaket} <span className="ms-zeigen">{t.filter.zeigen}</span>
        </summary>
        <div className="ms-grund">
          {m.grund.map((g) => (
            <div key={g.name}>
              <span className="ms-kz">
                <Ikon name={g.ikon} groesse={18} />
              </span>
              <span className="ms-grund-text">
                <b>{g.name}</b>
                {g.nutzung && (
                  <small className="mono" data-verbrauch={g.verbrauch}>
                    {g.nutzung}
                  </small>
                )}
              </span>
              <EtikettZeichen e={{ art: "inklusive", text: t.inklusive }} />
            </div>
          ))}
        </div>
      </details>

      {m.zustand === "gratis" && (
        <div className="ms-hinweis">
          <span className="ms-kz">
            <Ikon name="uhr" groesse={18} />
          </span>
          <div>
            <b>{bezahl ? tb.jetztTitel : t.baldTitel}</b>
            <p>{bezahl ? tb.jetztText : t.baldText}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function MeinPlanMarke({ t }: { t: T }) {
  return (
    <span className="ms-marke" data-mein-plan="">
      <Ikon name="haken" groesse={13} strich={3} />
      {t.deinPlan}
    </span>
  );
}

/** Bezahlen für Plus: Stand des eigenen Abos (statt „Plus holen“) */
function AboStand({ abo, t }: { abo: NonNullable<BezahlStand["abo"]>; t: T }) {
  const tb = t.bezahlen;
  const bis = abo.bis ? t.datum(abo.bis) : null;
  const eltern = abo.zahler === "eltern";
  const text =
    abo.status === "zahlung_offen"
      ? eltern
        ? tb.aboZahlungOffenEltern
        : tb.aboZahlungOffen
      : abo.status === "gekuendigt" || abo.endetAmLaufzeitende
        ? tb.aboGekuendigt(bis)
        : tb.aboAktiv(bis);
  return (
    <div className="ms-abo stapel" data-abo={abo.status} data-zahler={abo.zahler}>
      <span className={`ms-et ${abo.status === "zahlung_offen" ? "zu" : "aktiv"}`}>
        <Ikon name={abo.status === "zahlung_offen" ? "warnung" : "uhr"} groesse={13} strich={2.4} />
        {text}
      </span>
      {eltern ? <p className="ms-abo-eltern">{tb.elternVerwalten}</p> : <AboVerwaltenKnopf />}
    </div>
  );
}

function BaldKnopf({ t }: { t: T }) {
  return (
    <button type="button" className="knopf ms-bald" disabled aria-disabled="true">
      <Ikon name="sanduhr" groesse={16} />
      {t.baldKnopf}
    </button>
  );
}

/** Pakete, die noch nicht zu haben sind: die Liste zugeklappt („Mehr dazu“) */
function MehrListe({ punkte, t }: { punkte: string[]; t: T }) {
  return (
    <details className="ms-auf">
      <summary className="leise klein">
        <span className="ms-zeigen">{t.mehrDazu}</span>
      </summary>
      <Liste punkte={punkte} />
    </details>
  );
}

function Liste({ punkte }: { punkte: string[] }) {
  return (
    <ul className="ms-liste">
      {punkte.map((p) => (
        <li key={p}>
          <Ikon name="haken" groesse={16} strich={3} />
          {p}
        </li>
      ))}
    </ul>
  );
}

const ETIKETT_IKON: Record<Etikett["art"], IkonName> = { aktiv: "uhr", ablauf: "uhr", inklusive: "haken", zu: "schloss" };

function EtikettZeichen({ e }: { e: Etikett }) {
  return (
    <span className={`ms-et ${e.art}`} data-etikett={e.art}>
      <Ikon name={ETIKETT_IKON[e.art]} groesse={13} strich={2.4} />
      {e.text}
    </span>
  );
}

const FARBE: Record<PlusKachel["gruppe"], string> = { Tutor: "sky", Üben: "peach", "Hören & Hochladen": "lila" };

function Kachel({ k, t }: { k: PlusKachel; t: T }) {
  return (
    <article className={`ms-kachel ${FARBE[k.gruppe]}`} data-funktion={k.schluessel} data-frei={k.frei ? "ja" : "nein"}>
      <div className="ms-vorschau">
        <span className="ms-grp">{t.gruppen[k.gruppe] ?? k.gruppe}</span>
        <div className="ms-bild" aria-hidden="true">
          <VorschauBild v={k.vorschau} zahl={k.zahl} t={t} />
        </div>
        {!k.frei && (
          <div className="ms-sperre" aria-hidden="true">
            <span>
              <Ikon name="schloss" groesse={19} />
            </span>
          </div>
        )}
      </div>
      <h3>{k.name}</h3>
      <p>{k.text}</p>
      <div className="ms-fuss">
        <EtikettZeichen e={k.etikett} />
        {k.nutzung && (
          <span className="ms-nutz" data-verbrauch={k.schluessel}>
            {k.nutzung}
          </span>
        )}
      </div>
    </article>
  );
}

const WELLE = [18, 30, 44, 26, 52, 36, 22, 40, 56, 30, 18, 34, 46, 24, 14];

/** Kleine gezeichnete Vorschau je Funktion (nur Deko) */
function VorschauBild({ v, zahl, t }: { v: Vorschau; zahl?: number; t: T }) {
  const w = t.vorschau;
  switch (v) {
    case "fragen":
      return (
        <div className="vs-chat">
          <span className="vs-zahl">
            {zahl}
            <small>{t.proTag}</small>
          </span>
          <i className="ich" />
          <i style={{ width: "80%" }} />
        </div>
      );
    case "foto":
      return <div className="vs-foto">x² − 5x + 6</div>;
    case "muendlich":
      return (
        <div className="vs-welle">
          {WELLE.map((h, n) => (
            <i key={n} style={{ height: h }} />
          ))}
        </div>
      );
    case "uebungen":
      return (
        <div className="vs-karten">
          <div />
          <div />
          <div>{w.funktion}</div>
        </div>
      );
    case "probetest":
      return (
        <div className="vs-test">
          <i />
          <i style={{ width: "70%" }} />
          <i />
          <i style={{ width: "50%" }} />
          <b>2</b>
        </div>
      );
    case "matura":
      return (
        <div className="vs-matura">
          <span className="an">{w.teil1}</span>
          <span>{w.teil2}</span>
        </div>
      );
    case "podcast":
      return (
        <div className="vs-pod">
          <div className="z">
            <span className="rund-knopf">
              <Ikon name="play" groesse={16} />
            </span>
            <span>
              <b>{w.podcast}</b>
              <small>04:12 / 11:30</small>
            </span>
          </div>
          <div className="balken">
            <i />
          </div>
        </div>
      );
    case "stapel":
      return (
        <div className="vs-stapel">
          <div className="s wenig">
            <Turm n={3} />
            {t.gratis}
          </div>
          <div className="s">
            <Turm n={14} />
            {w.plus}
          </div>
        </div>
      );
    case "mehr_seiten":
      return (
        <div className="vs-seiten">
          <span>{w.lernseite}</span>
          <span className="an">{w.uebung}</span>
          <span className="an">{w.probetest}</span>
        </div>
      );
    case "nochmal":
      return (
        <div className="vs-nochmal">
          <span>{w.nochmal}</span>
          <b>{w.nochmalKnopf}</b>
        </div>
      );
  }
}

function Turm({ n }: { n: number }) {
  return (
    <div className="turm">
      {Array.from({ length: n }, (_, x) => (
        <i key={x} />
      ))}
    </div>
  );
}
