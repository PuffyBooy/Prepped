import type { Metadata } from "next";
import Link from "next/link";
import Ikon, { type IkonName } from "@/components/Ikon";
import { datumDeutsch } from "@/lib/plaene-katalog";
import { schalterAn } from "@/lib/schalter";
import { NurAnsehenHinweis } from "../BereichKopf";
import { kontoNutzer } from "../konto-daten";
import { mitgliedschaftLaden, type Etikett, type PlusKachel, type Vorschau } from "./daten";
import { FunktionsFilter, WunschKnopf } from "./Teile";
import "./mitgliedschaft.css";

export const metadata: Metadata = { title: "Mitgliedschaft – Mein Konto" };

/**
 * Etappe 6.3: Konto → Mitgliedschaft (früher „Plan & Codes“, Adresse bleibt /konto/plan, alte Anker #plan führen her).
 * Oben vier Pakete (Gratis, Plus, Duo, Schularbeits-Pass) wie in einem Shop, „Dein Plan“ nach dem echten Plan; darunter die
 * Zeitleiste (nur Startphase/Gründer-Plus), alle Plus-Funktionen als Kacheln mit Status und das Grundpaket.
 * Codes einlösen: Konto → Schule & Klassen (ein Feld für alle Codes).
 */
export default async function MitgliedschaftSeite() {
  const nutzer = await kontoNutzer();
  const [m, wunsch] = await Promise.all([
    mitgliedschaftLaden(nutzer),
    nutzer.demo || nutzer.ansichtVon ? Promise.resolve(false) : schalterAn("feedback_knopf", nutzer),
  ]);
  const frei = m.kacheln.filter((k) => k.frei).length;
  const lehrkraft = nutzer.rolle !== "mitglied";

  return (
    <div className="konto-seite ms-seite sprung-ziel" id="plan" data-zustand={m.zustand} data-mein={m.mein}>
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <header className="konto-kopf">
        <Link href="/konto" className="konto-zurueck">
          ‹ Konto
        </Link>
        <span className="konto-eyebrow">Mein Konto · Mitgliedschaft</span>
        <h1>
          {m.kopf.vor}
          <mark>{m.kopf.mark}</mark>
          {m.kopf.nach}
        </h1>
        <p className="leise ms-lead">{m.kopf.text}</p>
      </header>

      {/* ---------- Pakete ---------- */}
      <div className="ms-pakete" role="list" aria-label="Pakete">
        <article className={`ms-paket${m.mein === "gratis" ? " mein" : ""}`} role="listitem" data-paket="gratis">
          {m.mein === "gratis" && <MeinPlanMarke />}
          <div>
            <span className="ms-zeichen">
              <Ikon name="start" groesse={18} />
            </span>
            <span className="ms-fuer">Für alle</span>
            <h2 data-plan-name={m.mein === "gratis" ? "" : undefined}>{m.mein === "gratis" ? m.planName : "Gratis"}</h2>
          </div>
          <div>
            <div className="ms-preis">kostenlos</div>
            <div className="ms-unter" data-plan-quelle={m.mein === "gratis" ? "" : undefined}>
              {m.mein === "gratis" ? m.planQuelle : "ohne Ablauf"}
            </div>
          </div>
          <div className="ms-status">
            <EtikettZeichen e={{ art: "inklusive", text: "inklusive" }} />
          </div>
          <Liste punkte={m.gratisListe} />
          <span className="knopf geist klein ms-knopf-info">{m.mein === "gratis" ? "Ist schon dabei" : "In deinem Plan enthalten"}</span>
        </article>

        <article className={`ms-paket ms-plus${m.mein === "plus" ? " mein" : ""}`} role="listitem" data-paket="plus">
          {m.mein === "plus" && <MeinPlanMarke />}
          {m.plus.stempel && <span className="ms-stempel">Jetzt gratis</span>}
          <div>
            <span className="ms-fuer">Für die heiße Phase</span>
            <h2 data-plan-name={m.mein === "plus" ? "" : undefined}>
              <span className="ms-plus-z">
                <Ikon name="plus" groesse={18} strich={3} />
              </span>
              Plus
            </h2>
          </div>
          <div>
            <div className="ms-preis">Preis folgt</div>
            <div className="ms-unter" data-plan-quelle={m.mein === "plus" ? "" : undefined}>
              {m.mein === "plus" ? m.planQuelle : m.plus.unter}
            </div>
          </div>
          <div className="ms-status">
            <EtikettZeichen e={m.plus.etikett} />
          </div>
          <Liste punkte={m.plusListe} />
          {m.plus.knopf ? <span className="knopf geist klein ms-knopf-info">{m.plus.knopf}</span> : <BaldKnopf />}
        </article>

        <article className="ms-paket" role="listitem" data-paket="duo">
          <div>
            <span className="ms-zeichen peach">
              <Ikon name="personen" groesse={18} />
            </span>
            <span className="ms-fuer">Für dich und eine Freundin</span>
            <h2>Duo</h2>
          </div>
          <div>
            <div className="ms-preis">Preis folgt</div>
            <div className="ms-unter">für 2 Konten</div>
          </div>
          <div className="ms-status">
            <EtikettZeichen e={{ art: "zu", text: "nicht dabei" }} />
          </div>
          <Liste punkte={["Plus für euch beide", "Eigene Stapel, eigener Verlauf", "Eine Rechnung"]} />
          <BaldKnopf />
        </article>

        <article className="ms-paket" role="listitem" data-paket="pass">
          <div>
            <span className="ms-zeichen sky">
              <Ikon name="pruefungen" groesse={18} />
            </span>
            <span className="ms-fuer">Ohne Abo</span>
            <h2>Schularbeits-Pass</h2>
          </div>
          <div>
            <div className="ms-preis">Preis folgt</div>
            <div className="ms-unter">einmal, 7 Tage Plus</div>
          </div>
          <div className="ms-status">
            <EtikettZeichen e={{ art: "zu", text: "nicht dabei" }} />
          </div>
          <Liste punkte={["Eine Woche alles von Plus", "Endet von selbst", "Nichts zu kündigen"]} />
          <BaldKnopf />
        </article>
      </div>

      {m.mein === "zeile" ? (
        <div className="ms-schulzeile mein" data-paket="anderer">
          <Ikon name={m.admin ? "einstellungen" : "schule"} groesse={18} />
          <span>
            <b data-plan-name="">{m.planName}</b> · <span data-plan-quelle="">{m.planQuelle}</span>
          </span>
          <span className="ms-marke-klein">
            <Ikon name="haken" groesse={13} strich={3} /> Dein Plan
          </span>
        </div>
      ) : (
        <div className="ms-schulzeile">
          <Ikon name="schule" groesse={18} />
          <span>Deine Schule kann Plus für alle holen.</span>
          <Link href="/fuer-schulen">
            {lehrkraft ? "So geht der Schul-Plan" : "Lehrkraft davon erzählen"} <Ikon name="pfeil" groesse={16} />
          </Link>
        </div>
      )}

      {/* ---------- Zeitleiste ---------- */}
      {m.zeit && (
        <section className="ms-zeit" aria-label="Zeitleiste" data-zeitleiste="">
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
          titel={m.admin ? "Was Plus kann" : "Alle Plus-Funktionen"}
          satz={
            m.admin
              ? "Als Admin ist alles für dich frei."
              : frei === 0
                ? `0 von ${m.kacheln.length} freigeschaltet.`
                : `${frei} von ${m.kacheln.length} aktiv${m.aktivBis ? `, bis ${datumDeutsch(m.aktivBis)}` : ""}.`
          }
          zahlen={{ alle: m.kacheln.length, aktiv: frei, zu: m.kacheln.length - frei }}
        >
          {m.kacheln.map((k) => (
            <Kachel key={k.schluessel} k={k} />
          ))}
          {wunsch && (
            <article className="ms-kachel ms-wunsch" data-wunsch="">
              <div className="ms-vorschau">
                <span className="ms-wunsch-satz">
                  Was fehlt dir?
                  <br />
                  Wünsch dir was.
                </span>
              </div>
              <h3>Dein Wunsch</h3>
              <p>Eine Funktion, die hier noch fehlt.</p>
              <div className="ms-fuss">
                <WunschKnopf />
              </div>
            </article>
          )}
        </FunktionsFilter>
      )}

      {/* ---------- Grundpaket ---------- */}
      <h2 className="ms-zwischen">Im Grundpaket · immer dabei</h2>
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
            <EtikettZeichen e={{ art: "inklusive", text: "inklusive" }} />
          </div>
        ))}
      </div>

      {m.zustand === "gratis" && (
        <div className="ms-hinweis">
          <span className="ms-kz">
            <Ikon name="uhr" groesse={18} />
          </span>
          <div>
            <b>Die Pakete kommen bald.</b>
            <p>Preis folgt. Sobald er feststeht, schaltest du sie genau hier frei.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function MeinPlanMarke() {
  return (
    <span className="ms-marke" data-mein-plan="">
      <Ikon name="haken" groesse={13} strich={3} />
      Dein Plan
    </span>
  );
}

function BaldKnopf() {
  return (
    <button type="button" className="knopf ms-bald" disabled aria-disabled="true">
      <Ikon name="sanduhr" groesse={16} />
      Bald verfügbar
    </button>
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

function Kachel({ k }: { k: PlusKachel }) {
  return (
    <article className={`ms-kachel ${FARBE[k.gruppe]}`} data-funktion={k.schluessel} data-frei={k.frei ? "ja" : "nein"}>
      <div className="ms-vorschau">
        <span className="ms-grp">{k.gruppe}</span>
        <div className="ms-bild" aria-hidden="true">
          <VorschauBild v={k.vorschau} zahl={k.zahl} />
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
function VorschauBild({ v, zahl }: { v: Vorschau; zahl?: number }) {
  switch (v) {
    case "fragen":
      return (
        <div className="vs-chat">
          <span className="vs-zahl">
            {zahl}
            <small>/Tag</small>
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
          <div>Was ist eine Funktion?</div>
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
          <span className="an">Teil 1</span>
          <span>Teil 2</span>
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
              <b>Quadratische Gleichungen</b>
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
            Gratis
          </div>
          <div className="s">
            <Turm n={14} />
            Plus
          </div>
        </div>
      );
    case "mehr_seiten":
      return (
        <div className="vs-seiten">
          <span>Lernseite</span>
          <span className="an">Übung</span>
          <span className="an">Probetest</span>
        </div>
      );
    case "nochmal":
      return (
        <div className="vs-nochmal">
          <span>Bitte mehr Beispiele mit Brüchen</span>
          <b>Nochmal bauen</b>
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
