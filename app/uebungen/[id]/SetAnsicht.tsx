"use client";
import Info from "@/components/Info";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import ErgebnisSammler from "@/components/bloecke/ErgebnisSammler";
import type { UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import type { Block } from "@/lib/bloecke";
import WartenShow from "@/components/wow/WartenShow";
import { feiern } from "@/components/wow/feier";
import { umfrageAnfragen } from "@/components/umfrage/umfrage-client";
import { setLoeschen, setMehrAktion, setStatus, versuchSpeichern } from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { funktionGenutzt, nutzungEreignis } from "@/lib/browser/nutzung";
import { noteText, TEXTE } from "../texte";
import { erwarteteAufgaben, rundeFertig, vorschlagWaehlen, type Gefuehl, type Ziel } from "@/lib/naechster-schritt";
import type { NaechsterSchrittDaten } from "@/lib/naechster-schritt-server";
import { NaechsterSchritt } from "@/components/ueben/NaechsterSchritt";
import { einschaetzungLesen, einschaetzungMerken, SelbstFrage, SelbstVergleich } from "@/components/ueben/SelbstEinschaetzen";
import { TEXTE as UEBEN_TEXTE } from "@/components/ueben/texte";
import { useFokusAus } from "@/components/ueben/FokusSitzung";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type Props = {
  set: { id: number; status: string; fehler: string | null; bloecke: Block[]; anzahl: number; fokus?: string | null; fach?: string | null };
  versuche: { id: number; richtig: number; gesamt: number; note: number | null; wann: string }[];
  /** Idee 9 (Schalter wow_momente): was die KI beim Bauen tut; null = bisherige Anzeige mit Ladebalken */
  warten?: { titel: string; schritte: string[] } | null;
  /** Schalter naechster_schritt: Daten für den einen Vorschlag in der Ergebniskarte; null = aus */
  schritt?: NaechsterSchrittDaten | null;
  /** Schalter selbst_einschaetzen: vorher 😬/🙂/😎, nachher der Vergleich (nur im Übungsmodus) */
  einschaetzen?: boolean;
};

/** Merker: Person war auf der Seite, während das Set gebaut wurde – nur dann einmal feiern, wenn es fertig ist */
const merker = (id: number) => `wow-set-baut:${id}`;

export default function SetAnsicht({ set, versuche, warten = null, schritt = null, einschaetzen = false }: Props) {
  const sprache = useSprache();
  const t = TEXTE[sprache].ansicht;
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  const [modus, setModus] = useState<"ueben" | "pruefung">("ueben");
  // Schalter „fokus_sitzung“: im Prüfungsmodus keine Fokus-Leiste (und nichts zählen)
  useFokusAus(modus === "pruefung");
  const [runde, setRunde] = useState(0);
  const [minuten, setMinuten] = useState(Math.max(10, Math.round(set.anzahl * 1.2)));
  const [ende, setEnde] = useState<number | null>(null);
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [abgegeben, setAbgegeben] = useState(false);
  const [ergebnis, setErgebnis] = useState<{ richtig: number; gesamt: number; note: number | null } | null>(null);
  const start = useRef(0);
  const ergebnisse = useRef(new Map<string, UebungsErgebnis>());
  // Schalter naechster_schritt / selbst_einschaetzen: Ergebnis einer Runde im Übungsmodus, sobald alles geprüft ist
  const uebenKarte = Boolean(schritt) || einschaetzen;
  const erwartet = useMemo(() => (uebenKarte ? erwarteteAufgaben(set.bloecke) : new Map<string, number>()), [uebenKarte, set.bloecke]);
  const [uebenErgebnis, setUebenErgebnis] = useState<{ richtig: number; gesamt: number } | null>(null);
  // „Nochmal mit neuen Zahlen“: andere Zufallszahlen beim Rechnen (nur über diesen Knopf, sonst bleibt alles wie bisher)
  const [zahlenRunde, setZahlenRunde] = useState<number | undefined>(undefined);
  // Einschätzung vor dem Start: gewählt (auch aus einer früheren Runde, je Set im Browser gemerkt) oder übersprungen
  const [gefuehl, setGefuehl] = useState<Gefuehl | null>(null);
  const [frageWeg, setFrageWeg] = useState(false);
  const [angefangen, setAngefangen] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- erst im Browser bekannt (localStorage)
    if (einschaetzen) setGefuehl(einschaetzungLesen(`set:${set.id}`));
  }, [einschaetzen, set.id]);
  // Nutzungsmessung: Runde angefangen (erste Antwort oder Start-Knopf) / fertig (abgegeben bzw. alle Aufgaben beantwortet)
  const messung = useRef({ gestartet: false, fertig: false, modus: "ueben" as "ueben" | "pruefung" });
  // Die Uhr im Prüfungsmodus rendert jede Sekunde neu – die Aufgaben (Markdown, Formeln) sollen dabei nicht jedes Mal
  // mitgerechnet werden (das ruckelte am Handy beim Tippen). Gleiches Element = React überspringt es.
  const aufgaben = useMemo(() => <BloeckeAnzeige bloecke={set.bloecke} materialien={{}} />, [set.bloecke]);

  // Solange die KI baut: alle 3 Sekunden nachfragen
  const baut = set.status === "wartet" || set.status === "laeuft";
  useEffect(() => {
    if (!baut) return;
    const t = setInterval(async () => {
      const s = await setStatus(set.id).catch(() => null);
      if (s && s.status !== "wartet" && s.status !== "laeuft") router.refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [baut, set.id, router]);

  // Idee 9: beim Bauen merken; ist das Set danach fertig (Seite lädt neu), einmal feiern – nicht bei jedem späteren Öffnen
  const leisteRef = useRef<HTMLElement>(null);
  useEffect(() => {
    try {
      if (baut) {
        if (warten) sessionStorage.setItem(merker(set.id), "1");
        return;
      }
      if (sessionStorage.getItem(merker(set.id)) !== "1") return;
      sessionStorage.removeItem(merker(set.id));
    } catch {
      return;
    }
    if (set.status === "fertig" && set.bloecke.length) feiern(leisteRef.current, t.fertig);
  }, [baut, warten, set.id, set.status, set.bloecke.length, t.fertig]);


  const erfolgMelden = useCallback(() => {
    const m = messung.current;
    if (m.fertig) return;
    m.fertig = true;
    if (m.gestartet) nutzungEreignis("lern_erfolg", { art: "uebung", fach: set.fach ?? undefined });
  }, [set.fach]);

  const beantwortet = useCallback(
    (e: UebungsErgebnis) => {
      ergebnisse.current.set(`${e.blockId}:${e.nr}`, e);
      if (uebenKarte && messung.current.modus === "ueben") {
        setAngefangen(true);
        const fertig = rundeFertig(erwartet, ergebnisse.current.values());
        if (fertig) setUebenErgebnis(fertig);
      }
      const m = messung.current;
      if (!m.gestartet) {
        m.gestartet = true;
        funktionGenutzt("uebung");
      }
      // Übungsmodus: alle Aufgaben beantwortet = fertig (im Prüfungsmodus erst beim Abgeben)
      if (m.modus === "ueben" && set.anzahl > 0 && ergebnisse.current.size >= set.anzahl) erfolgMelden();
    },
    [set.anzahl, erfolgMelden, uebenKarte, erwartet],
  );

  // angefangen, aber vor dem Ende weg (andere Seite, Tab zu): „uebung_abgebrochen“ – je Runde höchstens einmal
  // (Anzahl und Fach über eine Ref: router.refresh nach „Mehr Aufgaben“ ist kein Verlassen)
  const setInfo = useRef({ anzahl: set.anzahl, fach: set.fach });
  useEffect(() => {
    setInfo.current = { anzahl: set.anzahl, fach: set.fach };
  }, [set.anzahl, set.fach]);
  useEffect(() => {
    const weg = () => {
      const m = messung.current;
      if (!m.gestartet || m.fertig) return;
      m.fertig = true;
      const { anzahl, fach } = setInfo.current;
      nutzungEreignis("uebung_abgebrochen", { erledigt: ergebnisse.current.size, gesamt: anzahl, modus: m.modus, fach: fach ?? undefined });
    };
    window.addEventListener("pagehide", weg);
    return () => {
      window.removeEventListener("pagehide", weg);
      weg();
    };
  }, [set.id]);

  const abgeben = useCallback(() => {
    setAbgegeben(true);
    // alle Übungen werten sich jetzt selbst aus und melden; kurz warten, dann zusammenzählen
    setTimeout(() => {
      const liste = [...ergebnisse.current.values()].filter((e) => e.typ !== "erklaeren");
      const richtig = liste.filter((e) => e.richtig).length;
      const gesamt = liste.length;
      const dauer = Math.round((Date.now() - start.current) / 1000);
      erfolgMelden();
      if (!gesamt) {
        setErgebnis({ richtig: 0, gesamt: 0, note: null });
        return;
      }
      versuchSpeichern(set.id, richtig, gesamt, dauer)
        .then((r) => setErgebnis({ richtig, gesamt, note: r.note }))
        .catch(() => setErgebnis({ richtig, gesamt, note: null }))
        // Aktives Feedback (lib/umfragen.ts): nach dem Ergebnis vielleicht kurz fragen – erst das Ergebnis sehen lassen
        .finally(() => umfrageAnfragen("uebung", { bezug: String(set.id), fach: set.fach ?? undefined, verzoegerung: 1500 }));
    }, 600);
  }, [set.id, set.fach, erfolgMelden]);

  // Prüfungsmodus: Uhr – ist die Zeit um, wird automatisch abgegeben
  useEffect(() => {
    if (modus !== "pruefung" || abgegeben || !ende) return;
    const t = setInterval(() => {
      const n = Date.now();
      setJetzt(n);
      if (n >= ende) {
        clearInterval(t);
        abgeben();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [modus, abgegeben, ende, abgeben]);

  const rest = ende ? Math.max(0, Math.round((ende - jetzt) / 1000)) : 0;

  const neuStarten = (m: "ueben" | "pruefung", neueZahlen = false) => {
    ergebnisse.current = new Map();
    setUebenErgebnis(null);
    setAngefangen(false);
    setFrageWeg(false);
    // neue Runde: neu einschätzen (die letzte Einschätzung bleibt im Browser, bis eine neue kommt)
    setGefuehl(null);
    if (neueZahlen) setZahlenRunde((z) => (z ?? 0) + 1);
    messung.current = { gestartet: true, fertig: false, modus: m };
    funktionGenutzt("uebung");
    setErgebnis(null);
    setAbgegeben(false);
    setModus(m);
    setRunde((r) => r + 1);
    start.current = Date.now();
    setJetzt(Date.now());
    setEnde(m === "pruefung" ? Date.now() + minuten * 60_000 : null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (baut && warten) {
    return (
      <WartenShow
        titel={warten.titel}
        schritte={warten.schritte}
        hinweis={t.wartenHinweis}
      />
    );
  }
  if (baut) {
    return (
      <section className="panel stapel" role="status">
        <b>{t.baut}</b>
        <p className="leise" style={{ margin: 0 }}>
          {t.wartenHinweis}
        </p>
        <div className="lade-balken" aria-hidden />
      </section>
    );
  }

  const mehrKnopf = (
    <button
      type="button"
      className="knopf geist klein"
      disabled={laeuft}
      onClick={() =>
        starten(async () => {
          const r = await setMehrAktion(set.id);
          setMeldung(r.text);
          if (r.ok) router.refresh();
        })
      }
    >
      {set.bloecke.length ? t.mehr : t.nochmal}
    </button>
  );

  if (set.status === "fehler" && !set.bloecke.length) {
    return (
      <section className="panel stapel">
        <p className="meldung fehler" style={{ margin: 0 }}>
          {m(set.fehler) || t.nichtGeklappt}
          <KiZustimmenLink text={set.fehler} />
        </p>
        <div className="reihe">{mehrKnopf}</div>
        {meldung && (
          <p className="leise klein">
            {m(meldung)}
            <KiZustimmenLink text={meldung} />
          </p>
        )}
      </section>
    );
  }

  const pruefung = modus === "pruefung";
  const probe = set.fokus === "fehler";
  const tu = UEBEN_TEXTE[sprache];
  // genau ein Vorschlag (lib/naechster-schritt.ts): bei 100 % nächstes Thema, sonst ein neues Set; knapp → nochmal
  const neueZahlen = set.bloecke.some((b) => b.typ === "rechnen");
  const ersatzZiel: Ziel = { titel: tu.schritt.neuesSet, href: set.fach ? `/uebungen/neu?fach=${encodeURIComponent(set.fach)}` : "/uebungen/neu", art: "set" };
  const vorschlagFuer = (r: { richtig: number; gesamt: number } | null) =>
    schritt && r ? vorschlagWaehlen({ richtig: r.richtig, gesamt: r.gesamt, ziel: schritt.ziel ?? ersatzZiel, fehlerHref: schritt.fehlerHref, training: schritt.training, nochmal: true, neueZahlen }) : null;
  // Zusammenfassung (vom Tutor): nur lesen – kein Üben, kein Prüfungsmodus
  const zf = set.fokus === "zusammenfassung";
  return (
    <>
      {probe && !pruefung && !abgegeben && (
        <section className="panel stapel" style={{ gap: 6 }}>
          <b>{t.probeTitel}</b>
          <span className="leise klein">{t.probeText}</span>
        </section>
      )}
      {/* data-tutor-pause: im laufenden Prüfungsmodus kein Seitenchat (globals.css blendet ihn aus) */}
      <section ref={leisteRef} className="panel uebung-leiste" data-tutor-pause={pruefung && !abgegeben ? "" : undefined}>
        {pruefung && !abgegeben ? (
          <>
            <b className={`uebung-uhr${rest < 60 ? " knapp" : ""}`} aria-live="off">
              ⏱ {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, "0")}
            </b>
            <span className="leise klein">{t.pruefungsmodus}</span>
            <button type="button" className="knopf klein" onClick={abgeben}>
              {t.abgeben}
            </button>
          </>
        ) : (
          <>
            {!zf && (
              <>
            <button type="button" className={`knopf klein${modus === "ueben" && !abgegeben ? "" : " geist"}`} onClick={() => neuStarten("ueben")}>
              {t.ueben}
            </button>
            <span className="reihe" style={{ gap: 6 }}>
              <Auswahl className="eingabe schmal" value={minuten} onChange={(e) => setMinuten(Number(e.target.value))} aria-label={t.zeitLabel}>
                {[5, 10, 15, 20, 30, 45, 50].map((n) => (
                  <option key={n} value={n}>
                    {t.minuten(n)}
                  </option>
                ))}
              </Auswahl>
              <button type="button" className="knopf geist klein" onClick={() => neuStarten("pruefung")}>
                {t.starten}
              </button>
              <Info>{t.info}</Info>
            </span>
            {mehrKnopf}
              </>
            )}
            <button
              type="button"
              className="knopf geist klein warn-text"
              onClick={() => {
                if (!window.confirm(t.loeschenFrage)) return;
                starten(async () => {
                  await setLoeschen(set.id);
                  router.push("/uebungen");
                });
              }}
            >
              {t.loeschen}
            </button>
          </>
        )}
      </section>
      {meldung && (
        <p className="meldung ok klein" role="status">
          {m(meldung)}
        </p>
      )}
      {set.status === "fehler" && set.fehler && <p className="meldung fehler klein">{m(set.fehler)}<KiZustimmenLink text={set.fehler} /></p>}

      {pruefung && abgegeben && (
        <section className="panel uebung-ergebnis" role="status">
          {ergebnis ? (
            ergebnis.gesamt ? (
              <>
                <b className="uebung-note">{ergebnis.note ? t.note(ergebnis.note, noteText(ergebnis.note, sprache)) : t.ausgewertet}</b>
                <span>{t.richtig(ergebnis.richtig, ergebnis.gesamt, Math.round((ergebnis.richtig / ergebnis.gesamt) * 100))}</span>
              </>
            ) : (
              <span>{t.keineBewertbar}</span>
            )
          ) : (
            <span>{t.wirdAusgewertet}</span>
          )}
          <div className="reihe" style={{ gap: 8 }}>
            <button type="button" className="knopf klein" onClick={() => neuStarten("pruefung")}>
              {t.neuerVersuch}
            </button>
            <Link href="/uebungen/fehlerheft" className="knopf geist klein">
              {t.zumFehlerheft}
            </Link>
          </div>
          {ergebnis && <NaechsterSchritt vorschlag={vorschlagFuer(ergebnis)} nochmal={() => neuStarten("pruefung", neueZahlen)} />}
        </section>
      )}

      {/* Übungsmodus (Schalter selbst_einschaetzen): vor dem Start optional die Einschätzung – ein Tipp, überspringbar */}
      {einschaetzen && !zf && !pruefung && !abgegeben && !uebenErgebnis && !frageWeg && (!angefangen || gefuehl) && set.bloecke.length > 0 && (
        <section className="panel" style={{ padding: "10px 14px" }}>
          <SelbstFrage
            wert={gefuehl}
            waehlen={(g) => {
              setGefuehl(g);
              einschaetzungMerken(`set:${set.id}`, g);
            }}
            ueberspringen={() => setFrageWeg(true)}
            aendern={() => setGefuehl(null)}
          />
        </section>
      )}

      <ErgebnisSammler
        key={runde}
        quelle={`set:${set.id}`}
        pruefung={pruefung}
        abgegeben={abgegeben}
        weiter={beantwortet}
        zahlenRunde={zahlenRunde}
      >
        {aufgaben}
      </ErgebnisSammler>

      {/* Übungsmodus: Ergebniskarte, sobald alles geprüft ist (nur mit naechster_schritt oder selbst_einschaetzen) */}
      {!pruefung && !zf && uebenErgebnis && (
        <section className="panel uebung-ergebnis ueben-ergebnis" role="status" data-test="ueben-ergebnis">
          <b>
            {tu.schritt.fertig} · {tu.schritt.ergebnis(uebenErgebnis.richtig, uebenErgebnis.gesamt)}
          </b>
          {einschaetzen && <SelbstVergleich gefuehl={gefuehl} richtig={uebenErgebnis.richtig} gesamt={uebenErgebnis.gesamt} />}
          <NaechsterSchritt vorschlag={vorschlagFuer(uebenErgebnis)} nochmal={() => neuStarten("ueben", neueZahlen)} />
        </section>
      )}

      {pruefung && !abgegeben && (
        <div className="reihe" style={{ justifyContent: "center" }}>
          <button type="button" className="knopf" onClick={abgeben}>
            {t.abgeben}
          </button>
        </div>
      )}

      {versuche.length > 0 && (
        <section className="panel stapel" style={{ gap: 6 }}>
          <h2 style={{ fontSize: 18 }}>{t.bisher}</h2>
          <ul className="klein" style={{ margin: 0, paddingLeft: 18 }}>
            {versuche.map((v) => (
              <li key={v.id}>{t.versuch(v.wann, v.richtig, v.gesamt, v.note)}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
