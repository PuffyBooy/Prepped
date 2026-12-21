"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { anklopfenAktion, entfernenAktion, losAktion, modusAktion, niveauAktion, nochmalAktion, reinlassenAktion, verlassenAktion, type RaumErgebnis } from "../aktionen";
import { TEXTE, type RaumTexte } from "../texte";
import { Blockieren, Melden } from "@/components/MeldenBlockieren";
import Ikon from "@/components/Ikon";
import { MODUS_IKON } from "@/components/lernraum/GemeinsamKarte";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { codeAnzeige, MAX_PERSONEN, MODI, NIVEAU_OHNE_KI, NIVEAUS, niveauName, TAKT_MS, type MitgliedSicht, type Modus, type RaumSicht } from "@/lib/lernraum-teile";
import "@/components/lernraum/lernraum.css";
import KopfAnKopf from "./KopfAnKopf";
import FehlerFinden from "./FehlerFinden";
import Teamaufgabe from "./Teamaufgabe";
import Probetest from "./Probetest";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type Kontext = {
  sicht: RaumSicht;
  t: RaumTexte;
  /** Server-Aktion ausführen, Fehler zeigen, danach sofort neu abfragen */
  tun: (fn: () => Promise<RaumErgebnis>) => Promise<RaumErgebnis | null>;
  laeuft: boolean;
  neu: () => void;
};
const RaumKontext = createContext<Kontext | null>(null);
export function useRaum(): Kontext {
  const k = useContext(RaumKontext);
  if (!k) throw new Error("useRaum außerhalb von <Raum>");
  return k;
}

/**
 * Lernraum („Gemeinsam lernen“, lib/lernraum.ts): fragt alle TAKT_MS GET /api/raum/<code> (nur bei sichtbarem Tab,
 * beim Zurückkommen sofort; Muster wie components/lehrer/LehrerLive.tsx) und zeigt je nach Stand: Anklopfen, Warteraum
 * (Code, Link, QR, wer drin ist, wer anklopft) oder den Modus.
 */
export default function Raum({ start, link, qr, melden }: { start: RaumSicht; link: string; qr: string; melden: boolean }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [sicht, setSicht] = useState(start);
  const [weg, setWeg] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const version = useRef(start.version);

  const holen = useCallback(async (immer = false) => {
    try {
      const r = await fetch(`/api/raum/${start.code}${immer ? "" : `?v=${version.current}`}`, { cache: "no-store", headers: { accept: "application/json" } });
      if (r.status === 404) return setWeg(true);
      if (!r.ok) return;
      const d = (await r.json()) as { ok: boolean; gleich?: boolean; sicht?: RaumSicht };
      if (d.ok && d.sicht) {
        version.current = d.sicht.version;
        setSicht(d.sicht);
      }
    } catch {
      /* offline – beim nächsten Mal */
    }
  }, [start.code]);

  useEffect(() => {
    let zuletzt = Date.now();
    let aktiv = false;
    const takt = setInterval(async () => {
      if (aktiv || document.visibilityState !== "visible") return;
      aktiv = true;
      zuletzt = Date.now();
      await holen();
      aktiv = false;
    }, TAKT_MS);
    const sichtbar = () => {
      if (document.visibilityState === "visible" && Date.now() - zuletzt > TAKT_MS) void holen();
    };
    document.addEventListener("visibilitychange", sichtbar);
    return () => {
      clearInterval(takt);
      document.removeEventListener("visibilitychange", sichtbar);
    };
  }, [holen]);

  const tun = useCallback(
    (fn: () => Promise<RaumErgebnis>) =>
      new Promise<RaumErgebnis | null>((fertig) => {
        setFehler(null);
        starten(async () => {
          const r = await fn().catch(() => ({ ok: false, text: t.keineVerbindung }) as RaumErgebnis);
          if (!r.ok) setFehler(m(r.text) ?? r.text);
          await holen(true);
          fertig(r);
        });
      }),
    [holen, m, t.keineVerbindung],
  );
  const neu = useCallback(() => void holen(true), [holen]);

  const ich = sicht.ich;
  const drin = ich?.status === "drin";
  const ersteller = sicht.mitglieder.find((x) => x.ersteller)?.vorname ?? "";
  const modusName = t.modi[sicht.modus].name;
  const uhr = new Date(sicht.gueltigBis).toLocaleTimeString(useSprache() === "en" ? "en-GB" : "de-AT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna" });

  const kopf = (
    <header className="stapel" style={{ gap: 8 }}>
      <p className="kicker brotkrumen">
        <span className="fach-punkt" aria-hidden />
        <span>{sicht.thema.fachName}</span> <span aria-hidden>/</span> <span>{sicht.thema.titel}</span> <span aria-hidden>·</span>{" "}
        <span data-test="raum-code-kicker">
          {t.raum} {codeAnzeige(sicht.code)}
        </span>
      </p>
      <div className="gl-kopfzeile">
        <h1>
          <span className="mark">{modusName}</span>
        </h1>
        {drin && !sicht.abgelaufen && (
          <div className="reihe" style={{ gap: 8 }}>
            <span className="abz leise">{t.bisUhr(uhr)}</span>
            <button
              type="button"
              className="knopf hell klein"
              data-test="raum-verlassen"
              onClick={() => {
                if (!window.confirm(sicht.ersteller ? t.schliessenFrage : t.verlassenFrage)) return;
                void tun(() => verlassenAktion(sicht.code));
              }}
            >
              {sicht.ersteller ? t.schliessen : t.verlassen}
            </button>
          </div>
        )}
      </div>
    </header>
  );

  let inhalt: React.ReactNode;
  if (weg || sicht.abgelaufen) {
    inhalt = (
      <div className="panel stapel" data-test="raum-abgelaufen">
        <p className="meldung fehler">{weg ? t.nichtDa : t.abgelaufen}</p>
        <p className="leise">{t.abgelaufenText}</p>
        <Link href={`/${sicht.thema.id}`} className="knopf hell" style={{ justifySelf: "start" }}>
          {t.zumThema}
        </Link>
      </div>
    );
  } else if (!drin) {
    inhalt = <Beitreten sicht={sicht} ersteller={ersteller} />;
  } else if (sicht.status === "warten") {
    inhalt = <Warteraum link={link} qr={qr} melden={melden} />;
  } else {
    inhalt = (
      <>
        {sicht.ersteller && sicht.klopfende.length > 0 && <Klopfende />}
        {sicht.modus === "kopf" && <KopfAnKopf />}
        {sicht.modus === "fehler" && <FehlerFinden />}
        {sicht.modus === "team" && <Teamaufgabe />}
        {sicht.modus === "probe" && <Probetest />}
        <details className="panel gl-leute-klein">
          <summary>
            {t.imRaum} · {t.personen(sicht.mitglieder.length, MAX_PERSONEN)} · {t.raum} <b className="mono">{codeAnzeige(sicht.code)}</b>
          </summary>
          <Leute melden={melden} />
        </details>
      </>
    );
  }

  return (
    <RaumKontext.Provider value={{ sicht, t, tun, laeuft, neu }}>
      {kopf}
      {fehler && (
        <p className="meldung fehler" role="alert" data-test="raum-fehler">
          {fehler}
          <KiZustimmenLink text={fehler} />
        </p>
      )}
      {inhalt}
      {drin && !sicht.abgelaufen && <p className="leise klein">{t.vonKi}</p>}
    </RaumKontext.Provider>
  );
}

/* ------------------------------ Beitreten ------------------------------ */

function Beitreten({ sicht, ersteller }: { sicht: RaumSicht; ersteller: string }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [laeuft, starten] = useTransition();
  const [text, setText] = useState<string | null>(null);
  const [status, setStatus] = useState(sicht.ich?.status ?? null);
  const s = sicht.ich?.status ?? status;
  if (s === "klopft")
    return (
      <div className="panel stapel gl-warten" data-test="raum-klopft" aria-live="polite">
        <span className="gl-puls" aria-hidden />
        <p>{t.klopft(ersteller)}</p>
      </div>
    );
  if (s === "abgelehnt" || s === "entfernt")
    return (
      <div className="panel stapel" data-test="raum-draussen">
        <p className="meldung fehler">{s === "abgelehnt" ? t.abgelehnt : t.entfernt}</p>
      </div>
    );
  return (
    <div className="panel stapel gl-beitreten" data-test="raum-beitreten">
      <h2>{t.eingeladen(ersteller, sicht.thema.titel)}</h2>
      <p className="leise">{t.eingeladenText}</p>
      {text && (
        <p className="meldung fehler" role="alert">
          {text}
          <KiZustimmenLink text={text} />
        </p>
      )}
      <button
        type="button"
        className="knopf lime gross"
        style={{ justifySelf: "start" }}
        disabled={laeuft}
        data-test="anklopfen"
        onClick={() =>
          starten(async () => {
            const r = await anklopfenAktion(sicht.code).catch(() => ({ ok: false, text: t.keineVerbindung }));
            if (r.ok) setStatus(r.text);
            else setText(m(r.text) ?? r.text);
          })
        }
      >
        {t.anklopfen}
      </button>
    </div>
  );
}

/* ------------------------------ Warteraum ------------------------------ */

function Warteraum({ link, qr, melden }: { link: string; qr: string; melden: boolean }) {
  const { sicht, t, tun, laeuft } = useRaum();
  const [kopiert, setKopiert] = useState(false);
  const [minuten, setMinuten] = useState(20);
  const ersteller = sicht.mitglieder.find((x) => x.ersteller)?.vorname ?? "";
  const genug = sicht.mitglieder.length >= 2;
  return (
    <div className="gl-warteraum">
      <section className="panel stapel gl-einladen" aria-label={t.einladen}>
        <p className="kicker">{t.einladen}</p>
        <div className="gl-code" data-test="raum-code">
          {codeAnzeige(sicht.code)}
        </div>
        <p className="leise klein">{t.einladenText}</p>
        <div className="gl-link-zeile">
          <input className="eingabe mono klein" readOnly value={link} aria-label={t.link} data-test="raum-link" onFocus={(e) => e.currentTarget.select()} />
          <button
            type="button"
            className="knopf hell klein"
            onClick={async () => {
              await navigator.clipboard?.writeText(link).catch(() => {});
              setKopiert(true);
              setTimeout(() => setKopiert(false), 2000);
            }}
          >
            {kopiert ? t.kopiert : t.kopieren}
          </button>
        </div>
        <div className="gl-qr" role="img" aria-label={t.qrAlt(codeAnzeige(sicht.code))} dangerouslySetInnerHTML={{ __html: qr }} />
      </section>

      <div className="stapel" style={{ gap: 16, minWidth: 0 }}>
        {sicht.ersteller && sicht.klopfende.length > 0 && <Klopfende />}
        <section className="panel stapel">
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <p className="kicker">{t.imRaum}</p>
            <span className="abz leise">{t.personen(sicht.mitglieder.length, MAX_PERSONEN)}</span>
          </div>
          <Leute melden={melden} />
        </section>

        {sicht.modus === "kopf" && <NiveauWahl />}

        <section className="panel stapel" data-test="raum-modus">
          <p className="kicker">{t.modusLabel}</p>
          {sicht.ersteller ? (
            <div className="gl-modi gl-modi-reihe" role="radiogroup" aria-label={t.modusWaehlen}>
              {MODI.map((x: Modus) => (
                <button key={x} type="button" role="radio" aria-checked={sicht.modus === x} className={`gl-modus${sicht.modus === x ? " an" : ""}`} disabled={laeuft} data-modus={x} onClick={() => sicht.modus !== x && void tun(() => modusAktion(sicht.code, x))}>
                  <span className="gl-modus-symbol" aria-hidden>
                    <Ikon name={MODUS_IKON[x]} groesse={18} />
                  </span>
                  <span className="gl-modus-text">
                    <b>{t.modi[x].name}</b>
                    <span className="leise klein">{t.modi[x].text}</span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p>
              <b>{t.modi[sicht.modus].name}</b> – <span className="leise">{t.modi[sicht.modus].text}</span>
            </p>
          )}
          <InhaltStand />
          {sicht.ersteller && sicht.modus === "probe" && (
            <label className="feld" style={{ maxWidth: 240 }}>
              <span>{t.dauerLabel}</span>
              <Auswahl className="eingabe" value={minuten} onChange={(e) => setMinuten(Number(e.target.value))} data-test="probe-dauer">
                {[20, 30, 50].map((n) => (
                  <option key={n} value={n}>
                    {t.minuten(n)}
                  </option>
                ))}
              </Auswahl>
            </label>
          )}
          {sicht.ersteller ? (
            <div className="reihe">
              <button type="button" className="knopf lime" disabled={laeuft || !genug || sicht.inhalt.status !== "fertig"} data-test="raum-los" onClick={() => void tun(() => losAktion(sicht.code, sicht.modus === "probe" ? minuten : null))}>
                {t.losGehts}
              </button>
              {!genug && <span className="leise klein">{t.mindestensZwei}</span>}
            </div>
          ) : (
            <p className="leise gl-warten-text" data-test="raum-wartet">
              <span className="gl-puls" aria-hidden /> {t.wartenAufErsteller(ersteller)}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function InhaltStand() {
  const { sicht, t, tun, laeuft } = useRaum();
  const s = sicht.inhalt.status;
  if (s === "fertig")
    return (
      <p className="leise klein" data-test="inhalt-fertig">
        <Ikon name="haken" groesse={14} /> {t.inhaltFertig}
      </p>
    );
  if (s === "fehler" || s === "fehlt")
    return (
      <div className="reihe" data-test="inhalt-fehler">
        <span className="meldung fehler klein">{sicht.inhalt.fehler || t.inhaltFehler}</span>
        {sicht.ersteller && (
          <button type="button" className="knopf hell klein" disabled={laeuft} onClick={() => void tun(() => nochmalAktion(sicht.code))}>
            {t.nochmal}
          </button>
        )}
      </div>
    );
  return (
    <p className="leise klein gl-warten-text" data-test="inhalt-baut">
      <span className="gl-puls" aria-hidden /> {t.inhaltBaut}
    </p>
  );
}

function NiveauWahl() {
  const { sicht, t, tun, laeuft } = useRaum();
  const ich = sicht.ich;
  if (!ich) return null;
  const max = ich.ki ? 5 : NIVEAU_OHNE_KI;
  return (
    <section className="panel stapel" data-test="niveau-wahl">
      <p className="kicker">{t.niveauWaehlen}</p>
      <div className="reihe" role="radiogroup" aria-label={t.niveauWaehlen}>
        {NIVEAUS.map((n) => (
          <button key={n} type="button" role="radio" aria-checked={ich.niveau === n} className={`gl-chip${ich.niveau === n ? " an" : ""}`} disabled={laeuft || n > max} data-niveau={n} onClick={() => void tun(() => niveauAktion(sicht.code, n))}>
            {niveauName(n, sicht.thema.sprache, t.stufe)}
          </button>
        ))}
      </div>
      <p className="leise klein">{ich.ki ? t.niveauHilfe : t.niveauOhneKi}</p>
    </section>
  );
}

/** Ersteller: „Mia möchte rein · Reinlassen / Nein“ */
function Klopfende() {
  const { sicht, t, tun, laeuft } = useRaum();
  return (
    <section className="panel stapel gl-klopfende" aria-live="polite" data-test="klopfende">
      {sicht.klopfende.map((k) => (
        <div key={k.nr} className="gl-klopf-zeile" data-klopft={k.vorname}>
          <span className="gl-avatar" aria-hidden>
            {k.vorname.slice(0, 1)}
          </span>
          <b>{t.klopftAn(k.vorname)}</b>
          <span className="reihe" style={{ gap: 8, marginLeft: "auto" }}>
            <button type="button" className="knopf lime klein" disabled={laeuft} data-test="reinlassen" onClick={() => void tun(() => reinlassenAktion(sicht.code, k.nr, true))}>
              {t.reinlassen}
            </button>
            <button type="button" className="knopf hell klein" disabled={laeuft} data-test="ablehnen" onClick={() => void tun(() => reinlassenAktion(sicht.code, k.nr, false))}>
              {t.nein}
            </button>
          </span>
        </div>
      ))}
    </section>
  );
}

/** Wer ist drin (nur Vornamen); Ersteller kann entfernen; Melden/Blockieren (PR #152) */
function Leute({ melden }: { melden: boolean }) {
  const { sicht, t, tun, laeuft } = useRaum();
  return (
    <ul className="gl-leute" data-test="raum-leute">
      {sicht.mitglieder.map((p: MitgliedSicht) => (
        <li key={p.nr} data-person={p.vorname}>
          <span className={`gl-avatar${p.ich ? " ich" : ""}`} aria-hidden>
            {p.vorname.slice(0, 1)}
          </span>
          <span className="gl-leute-name">
            <b>{p.vorname}</b>
            {p.ich && <span className="leise klein"> ({t.du})</span>}
            {p.ersteller && <span className="leise klein"> · {t.startetRaum}</span>}
          </span>
          {!p.ich && (
            <span className="reihe gl-leute-knoepfe" style={{ gap: 6 }}>
              {sicht.ersteller && (
                <button type="button" className="knopf geist klein" disabled={laeuft} data-test="entfernen" onClick={() => window.confirm(t.entfernenFrage(p.vorname)) && void tun(() => entfernenAktion(sicht.code, p.nr))}>
                  {t.entfernen}
                </button>
              )}
              {melden && p.uid && <Melden art="person" ziel={p.uid} />}
              {p.uid && <Blockieren userId={p.uid} name={p.vorname} blockiert={Boolean(p.blockiert)} />}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
