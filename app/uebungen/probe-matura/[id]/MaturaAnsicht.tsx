"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import ErgebnisSammler from "@/components/bloecke/ErgebnisSammler";
import { KorrekturAnzeige } from "@/components/bloecke/Lernhilfen";
import type { Entwurf, UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import type { Block } from "@/lib/bloecke";
import type { PmAufgabe, PmErgebnisGanz, PmZwischen } from "@/lib/probe-matura";
import { noteName, noteText, zahl } from "../../texte";
import { pmAbgebenAktion, pmLoeschenAktion, pmNeuBauenAktion, pmNochmalNeuAktion, pmPauseAktion, pmSpeichernAktion, pmStartenAktion, pmStatusAktion } from "../aktionen";
import { TEXTE } from "../texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type Teil = { id: string; name: string; punkte: number };
type Props = {
  probe: { id: number; status: string; fach: string; minuten: number; gestartetAm: string | null; punkte: number | null; maxPunkte: number; note: number | null };
  set: { id: number; status: string; fehler: string | null; bloecke: Block[] };
  aufgaben: PmAufgabe[];
  teile: Teil[];
  schluessel: { grenzen: number[]; max: number; offiziell: boolean; quelle: string; stand: string };
  zwischen: PmZwischen;
  ergebnis: PmErgebnisGanz | null;
};

const zwei = (n: number) => String(n).padStart(2, "0");
const uhr = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${zwei(Math.floor((s % 3600) / 60))}:${zwei(s % 60)}` : `${Math.floor(s / 60)}:${zwei(s % 60)}`);

/** Bausteine nach Teilen (Überschrift „pm-teil-<id>“ trennt sie, lib/probe-matura.ts) */
function nachTeilen(bloecke: Block[]): Map<string, Block[]> {
  const aus = new Map<string, Block[]>();
  let teil = "";
  for (const b of bloecke) {
    if (b.id.startsWith("pm-teil-")) {
      teil = b.id.slice(8);
      aus.set(teil, []);
      continue;
    }
    if (!aus.has(teil)) aus.set(teil, []);
    aus.get(teil)!.push(b);
  }
  return aus;
}

/** Probe-Matura: bauen lassen → Start mit Uhr → Teil-Reiter, Pause, Zwischenspeichern → Abgabe → Note nach dem Schlüssel */
export default function MaturaAnsicht({ probe, set, aufgaben, teile, schluessel, zwischen, ergebnis }: Props) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  const [gestartet, setGestartet] = useState<number | null>(probe.gestartetAm ? Date.parse(probe.gestartetAm) : null);
  const [pauseSeit, setPauseSeit] = useState<number | null>(zwischen.pauseSeit ? Date.parse(zwischen.pauseSeit) : null);
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [aktiv, setAktiv] = useState(teile.some((x) => x.id === zwischen.teil) ? zwischen.teil : (teile[0]?.id ?? ""));
  const [abgegeben, setAbgegeben] = useState(false);
  const [wertet, setWertet] = useState(false);
  const [speicher, setSpeicher] = useState<"ok" | "laeuft" | null>(null);
  const ergebnisse = useRef(new Map<string, UebungsErgebnis>());

  // Zwischenspeichern: Eingaben je Baustein, gebündelt 600 ms nach der letzten Änderung
  const antworten = useRef<Record<string, unknown>>({ ...zwischen.antworten });
  const aktivRef = useRef(aktiv);
  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speichern = useCallback(() => {
    if (zeit.current) clearTimeout(zeit.current);
    zeit.current = null;
    setSpeicher("laeuft");
    return pmSpeichernAktion(probe.id, antworten.current, aktivRef.current)
      .then((r) => setSpeicher(r.ok ? "ok" : null))
      .catch(() => setSpeicher(null));
  }, [probe.id]);
  const entwurf = useMemo<Entwurf>(
    () => ({
      lesen: (id) => antworten.current[id],
      schreiben: (id, wert) => {
        antworten.current[id] = wert;
        if (zeit.current) clearTimeout(zeit.current);
        zeit.current = setTimeout(() => void speichern(), 500);
      },
    }),
    [speichern],
  );
  useEffect(() => {
    aktivRef.current = aktiv;
  }, [aktiv]);
  // beim Verlassen der Seite (Tab zu, Neuladen) noch Ausstehendes speichern – so gut es geht
  useEffect(() => {
    const weg = () => {
      if (zeit.current) void speichern();
    };
    window.addEventListener("pagehide", weg);
    document.addEventListener("visibilitychange", weg);
    return () => {
      window.removeEventListener("pagehide", weg);
      document.removeEventListener("visibilitychange", weg);
      if (zeit.current) clearTimeout(zeit.current);
    };
  }, [speichern]);

  const gruppen = useMemo(() => nachTeilen(set.bloecke), [set.bloecke]);
  // die Uhr rendert jede Sekunde neu – die Aufgaben nicht jedes Mal mitrechnen
  const anzeigen = useMemo(() => new Map(teile.map((x) => [x.id, <BloeckeAnzeige key={x.id} bloecke={gruppen.get(x.id) ?? []} materialien={{}} />])), [teile, gruppen]);
  const ende = gestartet ? gestartet + probe.minuten * 60_000 : null;
  const bezug = pauseSeit ?? jetzt;
  const rest = ende ? Math.max(0, Math.round((ende - bezug) / 1000)) : probe.minuten * 60;
  // automatisch abgeben nur, wenn die Uhr in dieser Sitzung abläuft
  const autoAbgabe = useRef(ende !== null && ende > jetzt);

  const baut = set.status === "wartet" || set.status === "laeuft";
  useEffect(() => {
    if (!baut) return;
    const x = setInterval(async () => {
      const s = await pmStatusAktion(probe.id).catch(() => null);
      if (s && s.status !== "wartet" && s.status !== "laeuft") router.refresh();
    }, 3000);
    return () => clearInterval(x);
  }, [baut, probe.id, router]);

  const abgeben = useCallback(() => {
    if (abgegeben) return;
    setAbgegeben(true);
    setWertet(true);
    if (zeit.current) clearTimeout(zeit.current);
    setTimeout(() => {
      const liste = [...ergebnisse.current.values()].map(({ blockId, nr, typ, frage, deine, loesung, richtig }) => ({ blockId, nr, typ, frage: frage.slice(0, 4000), deine: deine.slice(0, 2000), loesung: loesung.slice(0, 4000), richtig }));
      const dauer = gestartet ? Math.round((Date.now() - gestartet) / 1000) : 0;
      pmAbgebenAktion(probe.id, liste, dauer)
        .then((r) => {
          if (r.ok) router.refresh();
          else {
            setMeldung(r.text);
            setWertet(false);
            setAbgegeben(false);
          }
        })
        .catch(() => {
          setMeldung(t.abgabeFehler);
          setWertet(false);
          setAbgegeben(false);
        });
    }, 700);
  }, [abgegeben, gestartet, probe.id, router, t.abgabeFehler]);

  useEffect(() => {
    if (!ende || abgegeben || pauseSeit || probe.status === "abgegeben") return;
    const x = setInterval(() => {
      const n = Date.now();
      setJetzt(n);
      if (n >= ende && autoAbgabe.current) {
        clearInterval(x);
        abgeben();
      }
    }, 1000);
    return () => clearInterval(x);
  }, [ende, abgegeben, abgeben, pauseSeit, probe.status]);

  if (probe.status === "abgegeben" && ergebnis?.matura) return <Ergebnis probe={probe} set={set} aufgaben={aufgaben} teile={teile} schluessel={schluessel} ergebnis={ergebnis} />;

  if (baut) {
    return (
      <section className="panel stapel" role="status" data-test="pm-baut">
        <b>{t.stelltZusammen}</b>
        <p className="leise" style={{ margin: 0 }}>
          {t.dauertHinweis}
        </p>
        <div className="lade-balken" aria-hidden />
      </section>
    );
  }

  if (set.status === "fehler") {
    return (
      <section className="panel stapel">
        <p className="meldung fehler" style={{ margin: 0 }}>
          {m(set.fehler) || t.nichtGeklappt}
          <KiZustimmenLink text={set.fehler} />
        </p>
        <div className="reihe">
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            onClick={() =>
              starten(async () => {
                const r = await pmNeuBauenAktion(probe.id);
                setMeldung(r.text);
                if (r.ok) router.refresh();
              })
            }
          >
            {t.nochmalBauen}
          </button>
        </div>
        {meldung && <p className="leise klein">{m(meldung)}</p>}
      </section>
    );
  }

  if (!gestartet) {
    return (
      <section className="sticker gerade stapel" data-test="pm-bereit">
        <div className="reihe" style={{ justifyContent: "space-between", gap: 10 }}>
          <span className="kicker">{t.bereit}</span>
          <span className="leise klein">{t.umfangText(aufgaben.length, probe.minuten)}</span>
        </div>
        {teile.map((x) => {
          const liste = aufgaben.filter((a) => a.teil === x.id);
          return (
            <div key={x.id} className="stapel" style={{ gap: 4 }}>
              <b>
                {x.name} <span className="leise klein">· {t.teilAufgaben(liste.length)}</span>
              </b>
              <ol className="klein" style={{ margin: 0, paddingLeft: 20 }} start={liste[0]?.nr ?? 1}>
                {liste.map((a) => (
                  <li key={a.nr}>{a.titel}</li>
                ))}
              </ol>
            </div>
          );
        })}
        <p className="ps-hinweis" style={{ margin: 0 }}>
          {t.wieEcht}
        </p>
        <div className="reihe" style={{ gap: 10 }}>
          <button
            type="button"
            className="knopf lime gross"
            disabled={laeuft}
            onClick={() =>
              starten(async () => {
                const r = await pmStartenAktion(probe.id);
                autoAbgabe.current = true;
                setJetzt(Date.now());
                setGestartet(r.gestartet ? Date.parse(r.gestartet) : Date.now());
                window.scrollTo({ top: 0 });
              })
            }
          >
            {t.los}
          </button>
          <button
            type="button"
            className="knopf geist klein warn-text"
            disabled={laeuft}
            onClick={() => {
              if (!window.confirm(t.loeschenFrage)) return;
              starten(async () => {
                await pmLoeschenAktion(probe.id);
                router.push("/uebungen/probe-matura");
              });
            }}
          >
            {t.loeschen}
          </button>
        </div>
      </section>
    );
  }

  const pause = (an: boolean) =>
    starten(async () => {
      if (an) await speichern();
      const r = await pmPauseAktion(probe.id, an);
      if (r.gestartet) setGestartet(Date.parse(r.gestartet));
      setPauseSeit(r.pauseSeit ? Date.parse(r.pauseSeit) : null);
      setJetzt(Date.now());
    });

  return (
    <>
      <section className="panel uebung-leiste pm-leiste" data-test="pm-laeuft">
        {/* Server und Browser rechnen die Restzeit mit eigener Uhr – eine Sekunde Unterschied ist kein Fehler */}
        <b className={`ps-uhr${rest < 60 ? " knapp" : ""}`} aria-live="off" data-test="pm-uhr" suppressHydrationWarning>
          ⏱ {uhr(rest)}
        </b>
        <span className="leise klein pm-speicher" data-test="pm-speicher">
          {rest === 0 ? t.zeitUm : speicher === "laeuft" ? t.speichert : speicher === "ok" ? `✓ ${t.gespeichert}` : ""}
        </span>
        {!abgegeben && (
          <button type="button" className="knopf geist klein" onClick={() => pause(!pauseSeit)} disabled={laeuft} data-test="pm-pause">
            {pauseSeit ? t.weiter : t.pause}
          </button>
        )}
        {!pauseSeit && (
          <button
            type="button"
            className="knopf klein"
            onClick={() => {
              if (rest === 0 || window.confirm(t.abgebenFrage)) abgeben();
            }}
            disabled={abgegeben}
          >
            {t.abgeben}
          </button>
        )}
      </section>
      {wertet && (
        <p className="panel" role="status">
          {t.wertet}
        </p>
      )}
      {meldung && (
        <p className="meldung fehler klein" role="alert">
          {m(meldung)}
          <KiZustimmenLink text={meldung} />
        </p>
      )}
      {pauseSeit ? (
        <section className="sticker gerade stapel pm-pause" role="status" data-test="pm-pausiert">
          <b style={{ fontSize: 20 }}>{t.pauseTitel}</b>
          <p style={{ margin: 0 }}>{t.pauseText}</p>
          <button type="button" className="knopf lime" style={{ justifySelf: "start" }} onClick={() => pause(false)} disabled={laeuft}>
            {t.weiter}
          </button>
        </section>
      ) : (
        <div role="tablist" aria-label={t.teileNav} className="pm-reiter">
          {teile.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              id={`pm-tab-${x.id}`}
              aria-controls={`pm-teil-${x.id}`}
              aria-selected={aktiv === x.id}
              className="pm-reiter-knopf"
              onClick={() => {
                setAktiv(x.id);
                aktivRef.current = x.id;
                void speichern();
                window.scrollTo({ top: 0 });
              }}
            >
              <b>{x.name}</b>
              <small>{t.teilAufgaben(aufgaben.filter((a) => a.teil === x.id).length)}</small>
            </button>
          ))}
        </div>
      )}
      <ErgebnisSammler quelle={null} kiQuelle={`set:${set.id}`} pruefung abgegeben={abgegeben} entwurf={entwurf} weiter={(e) => ergebnisse.current.set(`${e.blockId}:${e.nr}`, e)}>
        {teile.map((x) => (
          <div key={x.id} role="tabpanel" id={`pm-teil-${x.id}`} aria-labelledby={`pm-tab-${x.id}`} hidden={Boolean(pauseSeit) || aktiv !== x.id} className="stapel pm-teil" data-teil={x.id}>
            {anzeigen.get(x.id)}
          </div>
        ))}
      </ErgebnisSammler>
      {!abgegeben && !pauseSeit && (
        <div className="reihe" style={{ justifyContent: "center", gap: 10 }}>
          {teile.map((x, i) =>
            x.id === aktiv && teile[i + 1] ? (
              <button
                key={x.id}
                type="button"
                className="knopf geist"
                onClick={() => {
                  setAktiv(teile[i + 1].id);
                  aktivRef.current = teile[i + 1].id;
                  void speichern();
                  window.scrollTo({ top: 0 });
                }}
              >
                {teile[i + 1].name} →
              </button>
            ) : null,
          )}
          <button
            type="button"
            className="knopf lime"
            onClick={() => {
              if (rest === 0 || window.confirm(t.abgebenFrage)) abgeben();
            }}
          >
            {t.abgeben}
          </button>
        </div>
      )}
    </>
  );
}

/** Ergebnis: Note mit Begründung, Punkte je Teil, Bereiche, verlorene Punkte, offene Antworten, nochmal */
function Ergebnis({ probe, set, aufgaben, teile, schluessel, ergebnis }: Omit<Props, "zwischen" | "ergebnis"> & { ergebnis: PmErgebnisGanz }) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  const r = ergebnis.matura;
  const pz = (x: number) => (Number.isInteger(x) ? String(x) : zahl(x, sprache, 1));
  const note = r.note;
  const besser = note > 1 ? r.grenzen[note - 2] - r.gesamt : 0;
  const polster = note < 5 ? r.gesamt - r.grenzen[note - 1] : 0;
  const teilVon = new Map(aufgaben.map((a) => [a.nr, a.teil]));
  const verloren = ergebnis.aufgaben.filter((a) => a.punkte < a.max).sort((a, b) => b.max - b.punkte - (a.max - a.punkte));
  const offene = ergebnis.aufgaben.filter((a) => a.bewertungen?.length);
  return (
    <>
      <section className="sticker gerade stapel" data-test="pm-ergebnis" role="status">
        <div className="ps-kopf">
          <div className="ps-note" aria-label={`${t.note} ${note}: ${noteText(note, sprache)}`}>
            <small>{t.probeMatura}</small>
            <b data-test="pm-note">{note}</b>
            <span>{noteText(note, sprache)}</span>
          </div>
          <div className="stapel" style={{ gap: 6 }}>
            <div className="ps-punkte" data-test="pm-punkte">
              {pz(r.gesamt)} <small>{t.vonPunkten(pz(r.gesamtMax))}</small>
            </div>
            {r.kurz && <span className="klein leise">{t.hochgerechnet}</span>}
            {!r.offiziell && <span className="klein leise">{t.schaetzungHinweis}</span>}
          </div>
        </div>
        <div className="stapel" style={{ gap: 10 }}>
          {r.teile.map((x) => (
            <div key={x.id} className="ps-balken" data-test="pm-teil-ergebnis" data-teil={x.id}>
              <span>{x.name}</span>
              <b>
                {pz(x.matura)}/{pz(x.maturaMax)}
              </b>
              <i aria-hidden>
                <em style={{ width: `${x.maturaMax ? Math.round((x.matura / x.maturaMax) * 100) : 0}%` }} />
              </i>
            </div>
          ))}
        </div>
        <div className="stapel pm-begruendung" style={{ gap: 4 }} data-test="pm-begruendung">
          <b>{t.begruendung}</b>
          <ul className="klein" style={{ margin: 0, paddingLeft: 20 }}>
            {r.teile.map((x) => (
              <li key={x.id}>{t.teilZeile(x.name, x.punkte, x.max, pz(x.matura), pz(x.maturaMax))}</li>
            ))}
            {r.teile
              .filter((x) => x.gestrichen.length)
              .map((x) => (
                <li key={`g-${x.id}`}>{t.gestrichen(x.name, x.gestrichen.join(", "))}</li>
              ))}
            <li>
              <b>{t.summeZeile(pz(r.gesamt), pz(r.gesamtMax), note, noteText(note, sprache), note < 5 ? pz(r.grenzen[note - 1]) : null)}</b>
            </li>
            <li>
              {note > 1 ? t.besser(pz(besser), noteName(note - 1, sprache)) : t.bestNote}
              {note < 5 ? ` ${polster === 0 ? t.grenze(noteName(note + 1, sprache)) : t.polster(pz(polster), noteName(note + 1, sprache))}` : ""}
            </li>
          </ul>
          <p className="ps-hinweis" style={{ margin: 0 }}>
            {schluessel.offiziell ? t.offiziell : t.schaetzung} · {t.quelle(schluessel.quelle, schluessel.stand)}
          </p>
        </div>
        {ergebnis.hinweis && (
          <p className="meldung klein">
            {m(ergebnis.hinweis)}
            <KiZustimmenLink text={ergebnis.hinweis} />
          </p>
        )}
        {meldung && <p className="meldung fehler klein">{m(meldung)}<KiZustimmenLink text={meldung} /></p>}
        <div className="reihe" style={{ gap: 8 }}>
          <button
            type="button"
            className="knopf lime klein"
            disabled={laeuft}
            data-test="pm-nochmal"
            onClick={() =>
              starten(async () => {
                const x = await pmNochmalNeuAktion(probe.id);
                if (x.ok && x.id) router.push(`/uebungen/probe-matura/${x.id}`);
                else setMeldung(x.text);
              })
            }
          >
            {t.nochmalNeu}
          </button>
          <Link href="/uebungen/probe-matura" className="knopf geist klein">
            {t.zurListe}
          </Link>
        </div>
      </section>

      {r.bereiche.length > 0 && (
        <section className="app-kachel stapel" data-test="pm-bereiche">
          <h2 style={{ fontSize: 20 }}>{t.daneben}</h2>
          <p className="klein leise" style={{ margin: 0 }}>
            {t.danebenText}
          </p>
          <ul className="pm-bereiche">
            {r.bereiche.map((b) => (
              <li key={b.name}>
                <b>{b.name}</b> <span className="leise klein mono">{t.bereichPunkte(b.punkte, b.max)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="app-kachel stapel">
        <h2 style={{ fontSize: 20 }}>{t.aufgaben}</h2>
        {teile.map((x) => (
          <div key={x.id} className="stapel" style={{ gap: 8 }}>
            <b className="kicker">{x.name}</b>
            {ergebnis.aufgaben
              .filter((a) => teilVon.get(a.nr) === x.id)
              .map((a) => (
                <div key={a.nr} className={`ps-balken${r.teile.find((y) => y.id === x.id)?.gestrichen.includes(a.nr) ? " pm-gestrichen" : ""}`} data-test="pm-aufgabe" data-nr={a.nr}>
                  <span>
                    {a.nr} · {a.titel}
                  </span>
                  <b>
                    {a.punkte}/{a.max}
                  </b>
                  <i aria-hidden>
                    <em style={{ width: `${a.max ? Math.round((a.punkte / a.max) * 100) : 0}%` }} />
                  </i>
                </div>
              ))}
          </div>
        ))}
      </section>

      {verloren.length > 0 && (
        <section className="app-kachel ps-verlust" data-test="pm-verloren">
          <h2 style={{ fontSize: 20 }}>{t.verloren}</h2>
          {verloren.map((a) => (
            <div key={a.nr} className="ps-verlust-p">
              <span className="ps-minus">−{a.max - a.punkte}</span>
              <div className="stapel" style={{ gap: 4 }}>
                <b>{t.aufgabe(a.nr, a.titel)}</b>
                {a.fehler.slice(0, 2).map((f, i) => (
                  <span key={i} className="klein">
                    {f.frage.replace(/\s+/g, " ").slice(0, 160)}
                    {t.deineAntwort}
                    <b>{f.deine.slice(0, 120) || "–"}</b>
                    {t.richtig}
                    <b>{f.loesung.replace(/\s+/g, " ").slice(0, 160) || "–"}</b>
                  </span>
                ))}
              </div>
            </div>
          ))}
          <Link href={`/uebungen/fehlerheft?fach=${probe.fach}`} className="klein">
            {t.zumFehlerheft}
          </Link>
        </section>
      )}

      {offene.map((a) => (
        <section key={a.nr} className="app-kachel" data-test="pm-offen">
          <h2 style={{ fontSize: 20 }}>{t.aufgabePunkte(a.nr, a.titel, a.punkte, a.max)}</h2>
          {a.bewertungen!.map((b, i) => (
            <div key={i} className="stapel" style={{ gap: 8 }}>
              <b>{b.frage}</b>
              <p className="klein" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                {b.antwort || "–"}
              </p>
              {b.korrektur ? <KorrekturAnzeige k={b.korrektur} /> : <p className="leise klein">{m(b.hinweis) ?? t.nichtBewertet}</p>}
            </div>
          ))}
        </section>
      ))}

      <details className="panel">
        <summary>{t.loesungen}</summary>
        <BloeckeAnzeige bloecke={set.bloecke} materialien={{}} />
      </details>
    </>
  );
}
