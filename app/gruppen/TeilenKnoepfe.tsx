"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { STUFEN } from "@/lib/stufen";
import {
  gruppeStufeAktion,
  themaTeilenAktion,
  weitergabeEinloesenAktion,
  weitergabeLinkAktion,
  weitergabenLoeschenAktion,
  type TeilenErgebnis,
} from "./teilen-aktionen";
import { TEXTE } from "./texte";

/** Etappe 5 (Schalter „teilen“): Knöpfe und Formulare zum Teilen – die Server-Funktionen prüfen die Rechte selbst. */

function useAktion() {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<TeilenErgebnis | null>(null);
  function ausfuehren(aktion: () => Promise<TeilenErgebnis>, frage?: string) {
    if (frage && !window.confirm(frage)) return;
    starten(async () => {
      const e = await aktion();
      setErgebnis(e);
      router.refresh();
    });
  }
  return { laeuft, ergebnis, ausfuehren };
}

function Meldung({ ergebnis }: { ergebnis: TeilenErgebnis | null }) {
  const m = useMeldung();
  if (!ergebnis) return null;
  return (
    <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
      {m(ergebnis.text)}
    </p>
  );
}

/** Ein Thema für die Parallelgruppen freigeben oder zurücknehmen. grund = warum es nicht geht (Knopf ausgegraut). */
export function ThemaTeilenKnopf({ klasseId, themaId, geteilt, grund }: { klasseId: number; themaId: string; geteilt: boolean; grund: string | null }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const aus = laeuft || (!geteilt && Boolean(grund));
  const t = TEXTE[useSprache()].teilen;
  const m = useMeldung();
  return (
    <span className="stapel" style={{ gap: 4 }}>
      <button
        type="button"
        className={`knopf klein ${geteilt ? "geist" : ""}`}
        disabled={aus}
        title={!geteilt && grund ? (m(grund) ?? undefined) : undefined}
        data-test="thema-teilen"
        onClick={() => ausfuehren(() => themaTeilenAktion(klasseId, themaId, !geteilt))}
      >
        {geteilt ? t.zuruecknehmen : t.freigeben}
      </button>
      <Meldung ergebnis={ergebnis} />
    </span>
  );
}

/** Schulstufe der Gruppe (ohne Stufe gibt es keine Parallelgruppen) */
export function StufeWahl({ klasseId, stufe }: { klasseId: number; stufe: number | null }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const t = TEXTE[useSprache()];
  return (
    <div className="stapel" style={{ gap: 4 }}>
      <label className="reihe klein" htmlFor="teilen-stufe" style={{ gap: 8 }}>
        {t.teilen.stufeLabel}
        <Auswahl
          className="eingabe"
          id="teilen-stufe"
          value={stufe === null ? "" : String(stufe)}
          disabled={laeuft}
          onChange={(e) => ausfuehren(() => gruppeStufeAktion(klasseId, e.target.value ? Number(e.target.value) : null))}
        >
          <option value="">{t.keine}</option>
          {STUFEN.map((s) => (
            <option key={s} value={String(s)}>
              {t.stufe(s)}
            </option>
          ))}
        </Auswahl>
      </label>
      <Meldung ergebnis={ergebnis} />
    </div>
  );
}

/** Weitergabe-Link erstellen (wird nur einmal gezeigt) und offene Links löschen */
export function WeitergabeLink({ klasseId, offen }: { klasseId: number; offen: number }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [kopiert, setKopiert] = useState(false);
  const link = ergebnis?.ok ? ergebnis.link : undefined;
  const t = TEXTE[useSprache()];
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        <button type="button" className="knopf klein" disabled={laeuft} data-test="weitergabe-erstellen" onClick={() => ausfuehren(() => weitergabeLinkAktion(klasseId))}>
          {t.teilen.linkErstellen}
        </button>
        {offen > 0 && (
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            onClick={() => ausfuehren(() => weitergabenLoeschenAktion(klasseId), t.teilen.loeschenFrage)}
          >
            {t.teilen.offeneLoeschen(offen)}
          </button>
        )}
      </div>
      {link && (
        <div className="stapel" style={{ gap: 6 }}>
          <input className="eingabe mono klein" readOnly value={link} aria-label={t.teilen.linkLabel} data-test="weitergabe-link" onFocus={(e) => e.target.select()} />
          <div className="reihe">
            <button
              type="button"
              className="knopf geist klein"
              onClick={() =>
                navigator.clipboard?.writeText(link).then(
                  () => setKopiert(true),
                  () => setKopiert(false),
                )
              }
            >
              {kopiert ? t.kopiert : t.linkKopieren}
            </button>
          </div>
          <span className="leise klein">{t.teilen.linkNurJetzt}</span>
        </div>
      )}
      <Meldung ergebnis={ergebnis} />
    </div>
  );
}

/** Formular hinter dem Link: Name und Stufe der neuen Gruppe */
export function WeitergabeEinloesen({ token, name, stufe }: { token: string; name: string; stufe: number | null }) {
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState("");
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form
      className="panel stapel"
      style={{ gap: 10 }}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = String(f.get("stufe") ?? "");
        starten(async () => {
          const r = await weitergabeEinloesenAktion(token, String(f.get("name") ?? ""), s ? Number(s) : null);
          if (!r.ok) setFehler(r.text);
        });
      }}
    >
      <label className="stapel" style={{ gap: 4 }} htmlFor="wg-name">
        <span className="klein">{t.teilen.nameNeu}</span>
        <input className="eingabe" id="wg-name" name="name" defaultValue={name} minLength={2} maxLength={60} required />
      </label>
      <label className="stapel" style={{ gap: 4 }} htmlFor="wg-stufe">
        <span className="klein">{t.teilen.schulstufe}</span>
        <Auswahl className="eingabe" id="wg-stufe" name="stufe" defaultValue={stufe === null ? "" : String(stufe)}>
          <option value="">{t.keine}</option>
          {STUFEN.map((s) => (
            <option key={s} value={String(s)}>
              {t.stufe(s)}
            </option>
          ))}
        </Auswahl>
      </label>
      <button type="submit" className="knopf" disabled={laeuft} data-test="weitergabe-einloesen" style={{ justifySelf: "start" }}>
        {laeuft ? t.teilen.wirdAngelegt : t.teilen.neuAnlegen}
      </button>
      {fehler && (
        <p className="meldung fehler klein" role="status">
          {m(fehler)}
        </p>
      )}
    </form>
  );
}
