"use client";
import { useId, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import Ikon from "@/components/Ikon";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { link } from "@/lib/sprache";
import type { BezahlStand } from "@/lib/zahlung-vertrag";
import { plusAboVerwalten, plusElternAnfragen, plusKasseStarten } from "../bezahlen-aktionen";
import { TEXTE } from "./texte";

type Wer = "eltern" | "selbst";
const nichts = () => () => {};

/**
 * Bezahlen für Plus: Knopf „Plus holen“ in der Plus-Karte und der kleine Dialog dazu (natives <dialog>: Fokus bleibt
 * drin, Esc schließt). Der Dialog hängt per Portal am <body>, weil die Plus-Karte ihre Farben umstellt (immer dunkel).
 * Schüler:innen wählen „Meine Eltern zahlen“ (Mail an die Eltern) oder „Ich bin mindestens 18 und zahle selbst“.
 * Selbst zahlen: zwei getrennte Häkchen (FAGG § 18), dann zur Stripe-Kasse.
 */
export function PlusHolenKnopf({ stand }: { stand: BezahlStand }) {
  const sprache = useSprache();
  const t = TEXTE[sprache].bezahlen;
  const m = useMeldung();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  // erst im Browser (Portal braucht document.body)
  const da = useSyncExternalStore(nichts, () => true, () => false);
  // Bekannt minderjährig: nur „Eltern zahlen“, keine Auswahl
  const nurEltern = stand.elternWahl && !stand.selbstMoeglich;
  const [wer, setWer] = useState<Wer>(stand.elternWahl ? "eltern" : "selbst");
  const [volljaehrig, setVolljaehrig] = useState(false);
  const [sofort, setSofort] = useState(false);
  const [widerruf, setWiderruf] = useState(false);
  const [email, setEmail] = useState(stand.elternEmail ?? "");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [gesendet, setGesendet] = useState(false);
  const [laeuft, starten] = useTransition();

  function oeffnen() {
    setMeldung(null);
    dialog.current?.showModal();
  }

  function zurKasse(e: React.FormEvent) {
    e.preventDefault();
    if (stand.elternWahl && !volljaehrig) return setMeldung({ ok: false, text: t.fehler.volljaehrig });
    if (!sofort || !widerruf) return setMeldung({ ok: false, text: t.fehler.haken });
    setMeldung(null);
    starten(async () => {
      const r = await plusKasseStarten({ sofortBeginnen: sofort, widerrufVerzicht: widerruf, volljaehrig: stand.elternWahl ? volljaehrig : undefined });
      if (r.ok) window.location.assign(r.url);
      else setMeldung({ ok: false, text: r.fehler });
    });
  }

  function elternSchicken(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    setMeldung(null);
    starten(async () => {
      const r = await plusElternAnfragen(email);
      setGesendet(r.ok);
      setMeldung({ ok: r.ok, text: r.ok ? t.mailUnterwegs : r.text });
    });
  }

  const preis = stand.preis ? t.bedingungen(stand.preis.betrag, t.intervall(stand.preis.intervall)) : null;
  const offen = stand.elternAnfrageOffen || gesendet;

  const inhalt = (
    <dialog ref={dialog} className="ms-dialog" aria-labelledby={`${id}-titel`} data-plus-dialog="">
      <div className="ms-dialog-kopf">
        <h2 id={`${id}-titel`}>
          <span className="ms-plus-z" aria-hidden="true">
            <Ikon name="plus" groesse={16} strich={3} />
          </span>
          {t.dialogTitel}
        </h2>
        {stand.testmodus && (
          <span className="abzeichen warn" title={t.testmodusTitel} data-testmodus="">
            {t.testmodus}
          </span>
        )}
        <button type="button" className="ms-dialog-zu" onClick={() => dialog.current?.close()} aria-label={t.schliessen}>
          <Ikon name="schliessen" groesse={18} />
        </button>
      </div>

      {nurEltern && (
        <p className="klein leise" data-nur-eltern="">
          {t.nurEltern}
        </p>
      )}
      {stand.elternWahl && !nurEltern && (
        <fieldset className="ms-wer">
          <legend>{t.werZahlt}</legend>
          {(["eltern", "selbst"] as const).map((w) => (
            <label key={w} className={`ms-wahl${wer === w ? " an" : ""}`}>
              <input type="radio" name={`${id}-wer`} value={w} checked={wer === w} onChange={() => { setWer(w); setMeldung(null); }} />
              <span>
                <b>{w === "eltern" ? t.elternZahlen : t.selbstZahlen}</b>
                {w === "eltern" && <small>{t.elternZahlenText}</small>}
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {wer === "eltern" || nurEltern ? (
        <form className="stapel" style={{ gap: 10 }} onSubmit={elternSchicken}>
          {offen && (
            <p className="klein ms-offen" data-anfrage-offen="">
              <Ikon name="uhr" groesse={15} /> {t.anfrageOffen}
            </p>
          )}
          <label className="stapel" style={{ gap: 4 }}>
            <span className="klein">{t.elternEmail}</span>
            <input
              className="eingabe"
              type="email"
              required
              maxLength={200}
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.elternPlatzhalter}
              id={`${id}-email`}
            />
          </label>
          {preis && <p className="leise klein">{preis}</p>}
          <button type="submit" className="knopf" disabled={laeuft} data-eltern-senden="">
            {laeuft ? t.moment : offen ? t.nochmalSchicken : t.elternSenden}
          </button>
        </form>
      ) : (
        <form className="stapel" style={{ gap: 10 }} onSubmit={zurKasse}>
          {stand.elternWahl && (
            <label className="haken ms-haken">
              <input type="checkbox" checked={volljaehrig} onChange={(e) => setVolljaehrig(e.target.checked)} name="volljaehrig" />
              <span>{t.volljaehrig}</span>
            </label>
          )}
          <label className="haken ms-haken">
            <input type="checkbox" checked={sofort} onChange={(e) => setSofort(e.target.checked)} name="sofortBeginnen" />
            <span>{t.sofort}</span>
          </label>
          <label className="haken ms-haken">
            <input type="checkbox" checked={widerruf} onChange={(e) => setWiderruf(e.target.checked)} name="widerrufVerzicht" />
            <span>{t.widerruf}</span>
          </label>
          <p className="leise klein">
            {preis}{" "}
            <a href={link(sprache, "/nutzungsbedingungen")} target="_blank" rel="noopener">
              {t.nutzungsbedingungen}
            </a>
          </p>
          {stand.testmodus && <p className="klein leise">{t.testHinweis}</p>}
          <button type="submit" className="knopf" disabled={laeuft || !sofort || !widerruf || (stand.elternWahl && !volljaehrig)} data-zur-kasse="">
            {laeuft ? t.moment : t.zurKasse}
            {!laeuft && <Ikon name="pfeil" groesse={16} />}
          </button>
        </form>
      )}

      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </dialog>
  );

  return (
    <>
      <button type="button" className="knopf ms-holen" onClick={oeffnen} aria-haspopup="dialog" data-plus-holen="">
        <Ikon name="plus" groesse={16} strich={3} />
        {t.plusHolen}
      </button>
      {da && createPortal(inhalt, document.body)}
    </>
  );
}

/** „Abo verwalten“ (selbst bezahlt): öffnet das Stripe-Kundenportal */
export function AboVerwaltenKnopf() {
  const t = TEXTE[useSprache()].bezahlen;
  const m = useMeldung();
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <button
        type="button"
        className="knopf geist klein"
        disabled={laeuft}
        data-abo-verwalten=""
        onClick={() =>
          starten(async () => {
            setFehler(null);
            const r = await plusAboVerwalten();
            if (r.ok) window.location.assign(r.url);
            else setFehler(r.fehler);
          })
        }
      >
        {laeuft ? t.moment : t.aboVerwalten}
      </button>
      {fehler && (
        <p className="meldung fehler klein" role="status">
          {m(fehler)}
        </p>
      )}
    </div>
  );
}
