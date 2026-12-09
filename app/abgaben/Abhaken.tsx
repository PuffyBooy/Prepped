"use client";
import { useEffect, useState, useTransition } from "react";
import { belohnungKurz, beispielText, bonusVerdient, noetigeAnzahl, type Beispiel, type BonusGruppe } from "@/lib/aufgaben-parser";
import { HakenZeichen } from "@/components/wow/Haken";
import { abhakMoment, feiernWennFertig } from "@/components/wow/feier";
import { abhakenAktion, frageAktion, kommentarAktion } from "./aktionen";
import FormelVorschau from "@/components/mitdenken/FormelVorschau";
import Gespeichert, { useGespeichert } from "@/components/mitdenken/Gespeichert";

type Props = {
  blattId: number;
  beispiele: Beispiel[];
  /** freiwillige Bonus-Stufen (zählen nicht zum Stand) */
  bonus?: BonusGruppe[];
  schwelle: number;
  frist: string | null;
  nachFrist: string;
  gesperrt: boolean;
  startErledigt: Record<string, { verspaetet: boolean }>;
  startFragen: Record<string, { text: string; beantwortet: boolean }>;
  startKommentar: string;
};

/** "noch 2 Tage 3 Std." / "noch 45 Min." / null wenn vorbei */
function restzeit(frist: string | null, jetzt: number) {
  if (!frist) return null;
  const ms = Date.parse(frist) - jetzt;
  if (ms <= 0) return null;
  const min = Math.floor(ms / 60000);
  const tage = Math.floor(min / 1440);
  const std = Math.floor((min % 1440) / 60);
  if (tage > 0) return `noch ${tage} ${tage === 1 ? "Tag" : "Tage"}${std ? ` ${std} Std.` : ""}`;
  if (std > 0) return `noch ${std} Std. ${min % 60} Min.`;
  return `noch ${Math.max(1, min)} Min.`;
}

/**
 * Beispiele antippen = erledigt (wird sofort gespeichert). Mit „?“ stellt man eine Frage zu einem Beispiel,
 * die die Lehrkraft gesammelt sieht. Unten ein Kommentar zum ganzen Blatt.
 */
export default function Abhaken(p: Props) {
  const [erledigt, setErledigt] = useState(p.startErledigt);
  const [fragen, setFragen] = useState(p.startFragen);
  const [frageOffen, setFrageOffen] = useState<string | null>(null);
  const [frageText, setFrageText] = useState("");
  const [kommentar, setKommentar] = useState(p.startKommentar);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [jetzt, setJetzt] = useState<number | null>(null);
  const [, starten] = useTransition();
  // Schalter „mitdenken“: „Gespeichert ✓“ beim Abhaken (Fehler meldet die Seite schon selbst)
  const gespeichert = useGespeichert({ fehlerStill: true });

  // Restzeit jede Minute neu (erst im Browser, damit Server und Browser gleich rendern)
  useEffect(() => {
    const t0 = setTimeout(() => setJetzt(Date.now()), 0);
    const t = setInterval(() => setJetzt(Date.now()), 30_000);
    return () => {
      clearTimeout(t0);
      clearInterval(t);
    };
  }, []);
  const vorbei = Boolean(p.frist && jetzt !== null && Date.parse(p.frist) <= jetzt);
  const gesperrt = p.gesperrt || (vorbei && p.nachFrist === "sperren");

  const ids = new Set(p.beispiele.map((b) => b.id));
  const anzahl = Object.keys(erledigt).filter((id) => ids.has(id)).length;
  const noetig = noetigeAnzahl(p.beispiele.length, p.schwelle);
  const prozent = p.beispiele.length ? Math.round((anzahl / p.beispiele.length) * 100) : 0;
  const rest = restzeit(p.frist, jetzt ?? 0);
  const bonus = p.bonus ?? [];
  const verdient = bonusVerdient(bonus, (id) => Boolean(erledigt[id]));

  function umschalten(id: string, knopf?: HTMLElement) {
    if (gesperrt) return;
    const neu = !erledigt[id];
    // Idee 2: kleiner Moment bei jedem Haken; Feier, wenn damit alle Beispiele des Blatts erledigt sind (Bonus zählt nicht)
    if (neu && knopf) {
      const zeile = knopf.closest("li");
      abhakMoment(zeile);
      if (ids.has(id)) feiernWennFertig(zeile, anzahl + 1, p.beispiele.length);
    }
    const vorher = erledigt;
    // gleich anzeigen, Server im Hintergrund
    setErledigt((e) => {
      const kopie = { ...e };
      if (neu) kopie[id] = { verspaetet: vorbei };
      else delete kopie[id];
      return kopie;
    });
    starten(async () => {
      const r = await gespeichert.merken(() => abhakenAktion(p.blattId, id, neu));
      if (!r.ok) {
        setErledigt(vorher);
        setMeldung({ ok: false, text: r.text || "Konnte nicht gespeichert werden." });
      } else setMeldung(null);
    });
  }

  function frageOeffnen(id: string) {
    setFrageOffen(frageOffen === id ? null : id);
    setFrageText(fragen[id]?.text ?? "");
  }

  function frageSpeichern(id: string, text: string | null) {
    starten(async () => {
      const r = await frageAktion(p.blattId, id, text);
      setMeldung(r);
      if (r.ok) {
        setFragen((f) => {
          const kopie = { ...f };
          if (text === null) delete kopie[id];
          else kopie[id] = { text: text.trim(), beantwortet: false };
          return kopie;
        });
        setFrageOffen(null);
      }
    });
  }

  function kachel(b: Beispiel, istBonus = false) {
    const e = erledigt[b.id];
    const f = fragen[b.id];
    return (
      <li key={b.id} className={`beispiel-kachel${istBonus ? " bonus" : ""}${e ? " erledigt" : ""}${f ? " mit-frage" : ""}`}>
        <button type="button" className="beispiel-haken" aria-pressed={Boolean(e)} disabled={gesperrt} onClick={(ev) => umschalten(b.id, ev.currentTarget)}>
          <span className={`haken-box wow-haken-kasten${e ? " an" : " leer"}`} aria-hidden>
            <HakenZeichen />
          </span>
          <span className="mono">{beispielText(b)}</span>
          {e?.verspaetet && <small className="leise">verspätet</small>}
        </button>
        <button
          type="button"
          className={`beispiel-frage${f ? " aktiv" : ""}`}
          aria-label={`Frage zu ${b.id}`}
          aria-expanded={frageOffen === b.id}
          title={f ? `Deine Frage: ${f.text}` : "Frage stellen"}
          onClick={() => frageOeffnen(b.id)}
        >
          ?
        </button>
        {frageOffen === b.id && (
          <form
            className="beispiel-frage-form"
            onSubmit={(ev) => {
              ev.preventDefault();
              frageSpeichern(b.id, frageText);
            }}
          >
            <textarea
              className="eingabe"
              rows={2}
              value={frageText}
              onChange={(ev) => setFrageText(ev.target.value.slice(0, 500))}
              placeholder={`Was ist bei ${b.id} unklar? (optional)`}
              autoFocus
            />
            <FormelVorschau text={frageText} />
            <div className="reihe" style={{ gap: 6 }}>
              <button type="submit" className="knopf klein">
                {f ? "Frage ändern" : "Frage stellen"}
              </button>
              {f && (
                <button type="button" className="knopf geist klein" onClick={() => frageSpeichern(b.id, null)}>
                  Zurückziehen
                </button>
              )}
            </div>
            {f?.beantwortet && <small className="leise">Die Lehrkraft hat die Frage als beantwortet markiert.</small>}
          </form>
        )}
      </li>
    );
  }

  return (
    <div className="stapel">
      <section className="panel stand-karte">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <b className="stand-zahl">
            {anzahl}/{p.beispiele.length}
          </b>
          <span className="reihe" style={{ gap: 6 }}>
            <Gespeichert g={gespeichert} />
            {verdient.map((v) => (
              <span key={v} className="abzeichen gold" title={`Bonus: ${v}`}>
                ★ {belohnungKurz(v)}
              </span>
            ))}
            <span className={`abzeichen ${anzahl >= noetig ? "gruen" : "grau"}`}>
              {anzahl >= noetig ? "✓ genug gerechnet" : `noch ${noetig - anzahl} bis ${p.schwelle} %`}
            </span>
          </span>
        </div>
        <div className="fortschritt" role="progressbar" aria-valuenow={anzahl} aria-valuemin={0} aria-valuemax={p.beispiele.length} aria-label="Erledigte Beispiele">
          <div style={{ width: `${prozent}%` }} />
          <span className="fortschritt-marke" style={{ left: `${p.schwelle}%` }} title={`${p.schwelle} %`} />
        </div>
        <span className="leise klein">
          {p.frist
            ? jetzt === null
              ? " "
              : rest
                ? rest
                : gesperrt
                  ? "Frist vorbei, das Blatt ist gesperrt."
                  : "Frist vorbei: was du jetzt abhakst, wird als „verspätet“ markiert."
            : "Ohne Frist."}
        </span>
      </section>

      {meldung && !meldung.ok && (
        <p className="meldung fehler" role="alert">
          {meldung.text}
        </p>
      )}

      <section className="stapel" style={{ gap: 8 }}>
        <p className="leise klein">Tippe auf ein Beispiel, wenn du es gerechnet hast. „?“ = Frage an die Lehrkraft.</p>
        <ul className="beispiel-raster">
          {p.beispiele.map((b) => kachel(b))}
        </ul>
      </section>

      {bonus.map((g) => {
        const geschafft = verdient.includes(g.belohnung);
        return (
          <section key={g.belohnung + g.eingabe} className="bonus-stufe">
            <h3>
              Freiwillig · {g.belohnung}
              <span className="abzeichen gold">{geschafft ? `★ ${belohnungKurz(g.belohnung)} geschafft` : `${g.beispiele.filter((b) => erledigt[b.id]).length}/${g.beispiele.length}`}</span>
            </h3>
            <p className="leise klein">Zählt nicht zu den nötigen Beispielen. Hak alle ab, dann sieht deine Lehrkraft: {g.belohnung} verdient.</p>
            <ul className="beispiel-raster">{g.beispiele.map((b) => kachel(b, true))}</ul>
          </section>
        );
      })}

      <form
        className="panel"
        onSubmit={(ev) => {
          ev.preventDefault();
          starten(async () => setMeldung(await kommentarAktion(p.blattId, kommentar)));
        }}
      >
        <div className="feld">
          <label htmlFor="kommentar">Kommentar an die Lehrkraft (optional)</label>
          <textarea
            className="eingabe"
            id="kommentar"
            rows={2}
            value={kommentar}
            onChange={(ev) => setKommentar(ev.target.value.slice(0, 1000))}
            placeholder="z. B. War am Mittwoch krank."
          />
        </div>
        <div className="reihe">
          <button type="submit" className="knopf klein">
            Kommentar speichern
          </button>
          {meldung?.ok && <span className="meldung ok klein">{meldung.text}</span>}
        </div>
      </form>
    </div>
  );
}
