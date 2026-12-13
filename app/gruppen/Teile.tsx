"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import Ikon from "@/components/Ikon";
import PruefungThemenWahl, { type ThemaZurWahl } from "@/components/PruefungThemenWahl";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { nutzungEreignis } from "@/lib/browser/nutzung";
import { TEXTE } from "./texte";
import {
  gruppeAnlegenAktion,
  gruppeBeitretenAktion,
  gruppeLoeschenAktion,
  gruppenAdminAktion,
  gruppenCodeNeuAktion,
  gruppenPruefungAktion,
  gruppenPruefungLoeschenAktion,
  gruppenRechteAktion,
  gruppeUmbenennenAktion,
  gruppeVerknuepfenAktion,
  gruppeVerlassenAktion,
  mitgliedEntfernenAktion,
  type Ergebnis,
} from "./aktionen";

/** Server-Funktion ausführen, Ergebnis zeigen, Seite neu laden (mit Ziel leitet die Server-Funktion selbst weiter). */
function useAktion() {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  function ausfuehren(aktion: () => Promise<Ergebnis>, frage?: string) {
    if (frage && !window.confirm(frage)) return;
    starten(async () => {
      const e = await aktion();
      setErgebnis(e);
      router.refresh();
    });
  }
  return { laeuft, ergebnis, ausfuehren };
}

function Meldung({ ergebnis }: { ergebnis: Ergebnis | null }) {
  const m = useMeldung();
  if (!ergebnis) return null;
  return (
    <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
      {m(ergebnis.text)}
    </p>
  );
}

/**
 * „Neue Gruppe“: nur ein Name – wer sie anlegt, ist Gruppen-Admin.
 * `gross`: große Karte „Gruppe gründen“ mit lime Knopf (oben auf /gruppen, solange es noch keine Gruppe gibt)
 */
export function NeueGruppe({ id = "neue-gruppe", gross = false }: { id?: string; gross?: boolean }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(gruppeAnlegenAktion, null);
  const t = TEXTE[useSprache()];
  const feld = (
    <input
      className="eingabe"
      name="name"
      placeholder={t.neu.platzhalter}
      aria-label={t.neu.nameLabel}
      minLength={2}
      maxLength={60}
      required
      style={gross ? undefined : { maxWidth: 320 }}
    />
  );
  if (gross)
    return (
      <form className="panel stapel start-karte" action={aktion} id={id} data-test="gruppe-gruenden">
        <span className="ikon-kachel lime" aria-hidden>
          <Ikon name="plus" />
        </span>
        <h2>{t.neu.gruenden}</h2>
        <p className="leise">{t.neu.gruendenText}</p>
        {feld}
        <button className="knopf lime" type="submit" disabled={laeuft}>
          {laeuft ? t.einenMoment : (<><Ikon name="plus" groesse={18} /> {t.neu.gruenden}</>)}
        </button>
        <Meldung ergebnis={ergebnis} />
      </form>
    );
  return (
    <form className="panel stapel" action={aktion} id={id} style={{ gap: 10 }}>
      <h2>{t.neu.titel}</h2>
      <p className="leise klein">{t.neu.text}</p>
      <div className="reihe">
        {feld}
        <button className="knopf" type="submit" disabled={laeuft}>
          {laeuft ? t.einenMoment : t.neu.anlegen}
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </form>
  );
}

/**
 * „Code einlösen“: Code einer Gruppe oder Klasse (oder Zugangscode einer Einladung).
 * `gross`: große Karte „Mit Code beitreten“ neben „Gruppe gründen“ (oben auf /gruppen ohne Gruppe)
 */
export function CodeEinloesen({ code = "", id = "code-einloesen", titel, gross = false }: { code?: string; id?: string; titel?: string; gross?: boolean }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(gruppeBeitretenAktion, null);
  const t = TEXTE[useSprache()];
  const feld = (
    <input
      className="eingabe mono"
      name="code"
      defaultValue={code}
      placeholder="ABCD-EFGH"
      aria-label={t.code.label}
      autoComplete="off"
      autoCapitalize="characters"
      maxLength={30}
      style={gross ? { textTransform: "uppercase" } : { maxWidth: 220, textTransform: "uppercase" }}
      required
    />
  );
  const knopf = (
    <button className="knopf" type="submit" disabled={laeuft}>
      {laeuft ? t.einenMoment : t.code.beitreten}
    </button>
  );
  if (gross)
    return (
      <form className="panel stapel start-karte" action={aktion} id={id} data-test="mit-code-beitreten">
        <span className="ikon-kachel" aria-hidden>
          <Ikon name="einladungen" />
        </span>
        <h2>{t.code.grossTitel}</h2>
        <p className="leise">{t.code.grossText}</p>
        {feld}
        {knopf}
        <Meldung ergebnis={ergebnis} />
      </form>
    );
  return (
    <form className="panel stapel" action={aktion} id={id} style={{ gap: 10 }}>
      <h2>{titel ?? t.code.titel}</h2>
      <p className="leise klein">{t.code.text}</p>
      <div className="reihe">
        {feld}
        {knopf}
      </div>
      <Meldung ergebnis={ergebnis} />
    </form>
  );
}

/** Code und Link der Gruppe zum Weitergeben (mit QR-Code) */
export function Einladen({ klasseId, code, link, qr, neuErlaubt }: { klasseId: number; code: string; link: string; qr: string; neuErlaubt: boolean }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [kopiert, setKopiert] = useState(false);
  const t = TEXTE[useSprache()];
  return (
    <section className="panel stapel" id="einladen" style={{ gap: 10 }}>
      <h2>{t.einladen.titel}</h2>
      <div className="reihe" style={{ alignItems: "flex-start", gap: 16 }}>
        <div className="einladen-qr" dangerouslySetInnerHTML={{ __html: qr }} />
        <div className="stapel" style={{ gap: 6, minWidth: 0 }}>
          <span className="leise klein">{t.einladen.code}</span>
          <b className="mono code-gross" style={{ userSelect: "all" }} data-test="gruppen-code">
            {code}
          </b>
          <span className="leise klein">{t.einladen.link}</span>
          <input className="eingabe mono klein" readOnly value={link} aria-label={t.einladen.linkLabel} onFocus={(e) => e.target.select()} />
          <div className="reihe">
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                navigator.clipboard?.writeText(link).then(
                  () => {
                    setKopiert(true);
                    nutzungEreignis("einladung_geteilt", { weg: "link_kopiert", ort: "gruppe" });
                  },
                  () => setKopiert(false),
                );
              }}
            >
              {kopiert ? t.kopiert : t.linkKopieren}
            </button>
            {neuErlaubt && (
              <button
                type="button"
                className="knopf geist klein"
                disabled={laeuft}
                onClick={() =>
                  ausfuehren(
                    () => gruppenCodeNeuAktion(klasseId),
                    t.einladen.neuFrage,
                  )
                }
              >
                {t.einladen.neuerCode}
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="leise klein">{t.einladen.hinweis}</p>
      <Meldung ergebnis={ergebnis} />
    </section>
  );
}

/** Knöpfe pro Mitglied (nur für den Gruppen-Admin) */
export function MitgliedKnoepfe({ klasseId, userId, name, istAdmin }: { klasseId: number; userId: string; name: string; istAdmin: boolean }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const t = TEXTE[useSprache()].mitglied;
  return (
    <span className="reihe" style={{ gap: 6 }}>
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => ausfuehren(() => gruppenAdminAktion(klasseId, userId, !istAdmin))}>
        {istAdmin ? t.keinAdmin : t.zumAdmin}
      </button>
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        onClick={() => ausfuehren(() => mitgliedEntfernenAktion(klasseId, userId), t.entfernenFrage(name))}
      >
        {t.entfernen}
      </button>
      <Meldung ergebnis={ergebnis} />
    </span>
  );
}

export function Verlassen({ klasseId, name }: { klasseId: number; name: string }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const t = TEXTE[useSprache()].mitglied;
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <button
        type="button"
        className="knopf geist klein"
        style={{ justifySelf: "start" }}
        disabled={laeuft}
        onClick={() => ausfuehren(() => gruppeVerlassenAktion(klasseId), t.verlassenFrage(name))}
      >
        {t.verlassen}
      </button>
      <Meldung ergebnis={ergebnis} />
    </div>
  );
}

/** Gruppe bearbeiten: Name/Schuljahr, Rechte der Mitglieder, Verknüpfung mit einer Klasse, Löschen (mit Bestätigung) */
export function GruppeBearbeiten({
  klasseId,
  name,
  schuljahr,
  rechte,
  verknuepftId,
  klassen,
  mitgliederVerwalten,
  verknuepfen,
  loeschen,
}: {
  klasseId: number;
  name: string;
  schuljahr: string;
  rechte: { einladen: "alle" | "admins"; pruefungen: "alle" | "admins" };
  verknuepftId: number | null;
  klassen: { id: number; name: string; schuljahr: string }[];
  mitgliederVerwalten: boolean;
  verknuepfen: boolean;
  loeschen: boolean;
}) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [n, setN] = useState(name);
  const [sj, setSj] = useState(schuljahr);
  const [r, setR] = useState(rechte);
  const [v, setV] = useState(verknuepftId ? String(verknuepftId) : "");
  const [loeschenOffen, setLoeschenOffen] = useState(false);
  const [bestaetigung, setBestaetigung] = useState("");
  const t = TEXTE[useSprache()].bearbeiten;
  return (
    <section className="panel stapel" id="bearbeiten" style={{ gap: 14 }}>
      <h2>{t.titel}</h2>
      <form
        className="reihe"
        onSubmit={(e) => {
          e.preventDefault();
          ausfuehren(() => gruppeUmbenennenAktion(klasseId, n, sj));
        }}
      >
        <input
          className="eingabe"
          value={n}
          onChange={(e) => setN(e.target.value)}
          aria-label={t.name}
          minLength={2}
          maxLength={60}
          required
          style={{ maxWidth: 260 }}
        />
        <input
          className="eingabe"
          value={sj}
          onChange={(e) => setSj(e.target.value)}
          aria-label={t.schuljahr}
          placeholder="2026/27"
          maxLength={20}
          style={{ maxWidth: 120 }}
        />
        <button className="knopf klein" type="submit" disabled={laeuft}>
          {t.umbenennen}
        </button>
      </form>
      {mitgliederVerwalten && (
        <div className="stapel" style={{ gap: 6 }}>
          <b className="klein">{t.rechte}</b>
          <label className="reihe klein" style={{ gap: 6 }}>
            <input type="checkbox" checked={r.einladen === "alle"} onChange={(e) => setR({ ...r, einladen: e.target.checked ? "alle" : "admins" })} />
            {t.rechtEinladen}
          </label>
          <label className="reihe klein" style={{ gap: 6 }}>
            <input type="checkbox" checked={r.pruefungen === "alle"} onChange={(e) => setR({ ...r, pruefungen: e.target.checked ? "alle" : "admins" })} />
            {t.rechtPruefungen}
          </label>
          <button
            type="button"
            className="knopf geist klein"
            style={{ justifySelf: "start" }}
            disabled={laeuft}
            onClick={() => ausfuehren(() => gruppenRechteAktion(klasseId, r.einladen, r.pruefungen))}
          >
            {t.rechteSpeichern}
          </button>
        </div>
      )}
      {verknuepfen && (
        <div className="stapel" style={{ gap: 6 }}>
          <label className="klein" htmlFor="gruppe-verknuepfen" style={{ fontWeight: 700 }}>
            {t.verknuepfen}
          </label>
          {klassen.length === 0 && !verknuepftId ? (
            <p className="leise klein">{t.keineKlasse}</p>
          ) : (
            <div className="reihe">
              <Auswahl className="eingabe" id="gruppe-verknuepfen" value={v} onChange={(e) => setV(e.target.value)}>
                <option value="">{t.nichtVerknuepft}</option>
                {klassen.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                    {k.schuljahr ? ` (${k.schuljahr})` : ""}
                  </option>
                ))}
              </Auswahl>
              <button
                type="button"
                className="knopf geist klein"
                disabled={laeuft}
                onClick={() => ausfuehren(() => gruppeVerknuepfenAktion(klasseId, v ? Number(v) : null))}
              >
                {t.verknuepfungSpeichern}
              </button>
            </div>
          )}
          <span className="hilfe">{t.verknuepfenHilfe}</span>
        </div>
      )}
      <Meldung ergebnis={ergebnis} />
      {loeschen && (
        <div className="stapel" style={{ gap: 6 }}>
          {!loeschenOffen ? (
            <button type="button" className="knopf warn klein" style={{ justifySelf: "start" }} onClick={() => setLoeschenOffen(true)}>
              {t.loeschen}
            </button>
          ) : (
            <form
              className="stapel meldung fehler"
              style={{ gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                ausfuehren(() => gruppeLoeschenAktion(klasseId, bestaetigung));
              }}
            >
              <span>{t.loeschenFrage(name)}</span>
              <input
                className="eingabe"
                value={bestaetigung}
                onChange={(e) => setBestaetigung(e.target.value)}
                aria-label={t.bestaetigungLabel}
                style={{ maxWidth: 260 }}
              />
              <div className="reihe">
                <button className="knopf warn klein" type="submit" disabled={laeuft || bestaetigung.trim() !== name}>
                  {t.endgueltig}
                </button>
                <button type="button" className="knopf geist klein" onClick={() => setLoeschenOffen(false)}>
                  {t.abbrechen}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}

const ARTEN = ["Schularbeit", "Test", "Stundenwiederholung", "Mündliche Prüfung", "Sonstiges"];

/** Prüfung oder Termin für die Gruppe eintragen */
export function PruefungEintragen({ klasseId, faecher, themen, beta = true }: { klasseId: number; faecher: { slug: string; name: string }[]; themen?: ThemaZurWahl[]; beta?: boolean }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(gruppenPruefungAktion.bind(null, klasseId), null);
  // Prüfungskalender (Schalter): Themen des gewählten Fachs zum Ankreuzen
  const [fach, setFach] = useState("");
  const sprache = useSprache();
  const t = TEXTE[sprache].pruefung;
  // Links auf #pruefung-eintragen (Leerzustand, „Erste Schritte“) klappen das Formular auf
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const auf = () => {
      if (location.hash === "#pruefung-eintragen" && ref.current) ref.current.open = true;
    };
    const klick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a");
      if (a?.getAttribute("href")?.endsWith("#pruefung-eintragen") && ref.current) ref.current.open = true;
    };
    auf();
    window.addEventListener("hashchange", auf);
    document.addEventListener("click", klick);
    return () => {
      window.removeEventListener("hashchange", auf);
      document.removeEventListener("click", klick);
    };
  }, []);
  return (
    <details className="panel" id="pruefung-eintragen" ref={ref}>
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>{t.eintragenTitel}</summary>
      <form action={aktion} className="stapel" style={{ gap: 10, marginTop: 12 }}>
        <div className="formular-raster">
          <div className="feld">
            <label htmlFor="gp-fach">{t.fach}</label>
            <Auswahl className="eingabe" id="gp-fach" name="fach" defaultValue="" onChange={(e) => setFach(e.target.value)}>
              <option value="">{t.fachWaehlen}</option>
              {faecher.map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.name}
                </option>
              ))}
            </Auswahl>
          </div>
          <div className="feld">
            <label htmlFor="gp-art">{t.art}</label>
            <Auswahl className="eingabe" id="gp-art" name="art" defaultValue="Test">
              {ARTEN.map((a) => (
                <option key={a} value={a}>
                  {TEXTE[sprache].art(a)}
                </option>
              ))}
            </Auswahl>
          </div>
          <div className="feld">
            <label htmlFor="gp-titel">{t.titel}</label>
            <input className="eingabe" id="gp-titel" name="titel" maxLength={80} required placeholder={t.titelPlatzhalter} />
          </div>
          <div className="feld">
            <label htmlFor="gp-datum">{t.datum}</label>
            <input className="eingabe" id="gp-datum" name="datum" type="date" required />
          </div>
          <div className="feld">
            <label htmlFor="gp-notiz">{t.notiz}</label>
            <input className="eingabe" id="gp-notiz" name="notiz" maxLength={500} placeholder={t.notizPlatzhalter} />
          </div>
        </div>
        {themen && <PruefungThemenWahl themen={themen} fach={fach} beta={beta} />}
        <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
          {t.eintragen}
        </button>
        <Meldung ergebnis={ergebnis} />
      </form>
    </details>
  );
}

export function PruefungLoeschen({ klasseId, pruefungId, titel }: { klasseId: number; pruefungId: number; titel: string }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const t = TEXTE[useSprache()].pruefung;
  return (
    <>
      <button
        type="button"
        className="knopf geist klein"
        disabled={laeuft}
        aria-label={t.loeschenLabel(titel)}
        onClick={() => ausfuehren(() => gruppenPruefungLoeschenAktion(klasseId, pruefungId), t.loeschenFrage(titel))}
      >
        {t.loeschen}
      </button>
      {ergebnis && !ergebnis.ok && <Meldung ergebnis={ergebnis} />}
    </>
  );
}
