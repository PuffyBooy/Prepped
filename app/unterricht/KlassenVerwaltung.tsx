"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  codeErneuernAktion,
  klasseAendernAktion,
  klasseLoeschenAktion,
  lehrkraftHinzufuegenAktion,
  mitgliedEntfernenAktion,
  passwortNeuAktion,
  nutzerSuchenAktion,
  schuelerAnlegenAktion,
  schuelerNeuAktion,
  type Ergebnis,
} from "./aktionen";
import NutzerSuche from "@/components/NutzerSuche";
import KopierKnopf from "@/app/admin/einladungen/KopierKnopf";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./sprachtexte";

const useTexte = () => TEXTE[useSprache()].verwaltung;

/** Kleiner Helfer: Server-Funktion ausführen, Ergebnis merken, Seite neu laden. */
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
  return { laeuft, ergebnis, setErgebnis, ausfuehren };
}

export function Meldung({ ergebnis }: { ergebnis: Ergebnis | null }) {
  const m = useMeldung();
  if (!ergebnis) return null;
  return (
    <div className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status" style={{ whiteSpace: "pre-line" }}>
      {/* mehrzeilig (Schüler anlegen): jede Zeile für sich übersetzen */}
      {ergebnis.text
        .split("\n")
        .map((z) => m(z))
        .join("\n")}
      {ergebnis.passwoerter && ergebnis.passwoerter.length > 0 && (
        <table className="passwort-liste">
          <tbody>
            {ergebnis.passwoerter.map((p) => (
              <tr key={p.name + p.passwort}>
                {p.name && <td className="mono">{p.name}</td>}
                <td>
                  <b className="mono" style={{ userSelect: "all" }}>
                    {p.passwort}
                  </b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Klassen-Code groß zum Abschreiben, mit „Neuer Code“. */
export function CodeKarte({ klasseId, code }: { klasseId: number; code: string }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const t = useTexte();
  return (
    <section className="sticker gerade code-karte la-code">
      <span className="la-kicker">{t.codeKicker}</span>
      <b className="mono code-gross la-code-wert" style={{ userSelect: "all" }}>
        {code}
      </b>
      <p className="klein leise">
        {t.codeText}
      </p>
      <div className="reihe">
        <KopierKnopf text={code} klein beschriftung={t.codeKopieren} />
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft}
          onClick={() => ausfuehren(() => codeErneuernAktion(klasseId), t.neuerCodeFrage)}
        >
          {t.neuerCode}
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </section>
  );
}

/** Schüler dazunehmen: vorhandene suchen und aufnehmen, oder neu anlegen (Vorname, Nachname, E-Mail). */
export function SchuelerAnlegen({ klasseId, ohne }: { klasseId: number; ohne: string[] }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [neu, setNeu] = useState({ vorname: "", nachname: "", email: "" });
  const [viele, setViele] = useState("");
  const t = useTexte();
  return (
    <div className="stapel" style={{ gap: 14 }}>
      <div className="feld">
        <label>{t.aufnehmenLabel}</label>
        <NutzerSuche
          suchen={nutzerSuchenAktion}
          art="schueler"
          ohne={ohne}
          knopf={t.aufnehmen}
          gesperrt={laeuft}
          platzhalter={t.sucheSchueler}
          onWaehle={(t) => ausfuehren(() => schuelerAnlegenAktion(klasseId, t.benutzername))}
        />
        <span className="hilfe">{t.aufnehmenHilfe}</span>
      </div>
      <form
        className="stapel"
        style={{ gap: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          ausfuehren(async () => {
            const r = await schuelerNeuAktion(klasseId, neu);
            if (r.ok) setNeu({ vorname: "", nachname: "", email: "" });
            return r;
          });
        }}
      >
        <label className="klein" style={{ fontWeight: 700 }}>
          {t.keinAccount}
        </label>
        <div className="reihe" style={{ gap: 8 }}>
          <input className="eingabe" style={{ maxWidth: 160 }} placeholder={t.vorname} aria-label={t.vorname} value={neu.vorname} onChange={(e) => setNeu({ ...neu, vorname: e.target.value })} required maxLength={60} />
          <input className="eingabe" style={{ maxWidth: 180 }} placeholder={t.nachname} aria-label={t.nachname} value={neu.nachname} onChange={(e) => setNeu({ ...neu, nachname: e.target.value })} required maxLength={60} />
          <input className="eingabe" style={{ maxWidth: 240 }} type="email" placeholder={t.email} aria-label={t.email} value={neu.email} onChange={(e) => setNeu({ ...neu, email: e.target.value })} required maxLength={200} />
          <button className="knopf klein" type="submit" disabled={laeuft}>
            {t.anlegen}
          </button>
        </div>
      </form>
      <details>
        <summary className="klein">{t.mehrere}</summary>
        <form
          className="stapel"
          style={{ gap: 8, marginTop: 8 }}
          onSubmit={(e) => {
            e.preventDefault();
            ausfuehren(async () => {
              const r = await schuelerAnlegenAktion(klasseId, viele);
              if (r.ok) setViele("");
              return r;
            });
          }}
        >
          <textarea
            className="eingabe mono"
            rows={4}
            aria-label={t.mehrereLabel}
            value={viele}
            onChange={(e) => setViele(e.target.value)}
            placeholder={t.mehrerePlatzhalter}
          />
          <span className="hilfe">{t.mehrereHilfe}</span>
          <button className="knopf klein" type="submit" disabled={laeuft || !viele.trim()} style={{ justifySelf: "start" }}>
            {t.alleAnlegen}
          </button>
        </form>
      </details>
      <Meldung ergebnis={ergebnis} />
    </div>
  );
}

/** Knöpfe in der Schülerliste */
export function MitgliedAktionen({ klasseId, userId, name, passwortErlaubt }: { klasseId: number; userId: string; name: string; passwortErlaubt: boolean }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const t = useTexte();
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <div className="reihe" style={{ gap: 6 }}>
        {passwortErlaubt && (
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            onClick={() => ausfuehren(() => passwortNeuAktion(klasseId, userId), t.passwortFrage(name))}
          >
            {t.neuesPasswort}
          </button>
        )}
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          onClick={() =>
            ausfuehren(
              () => mitgliedEntfernenAktion(klasseId, userId),
              t.entfernenFrage(name),
            )
          }
        >
          {t.entfernen}
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </div>
  );
}

export function LehrkraftDazu({ klasseId, ohne }: { klasseId: number; ohne: string[] }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const t = useTexte();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <NutzerSuche
        suchen={nutzerSuchenAktion}
        art="lehrkraft"
        ohne={ohne}
        knopf={t.dazunehmen}
        gesperrt={laeuft}
        platzhalter={t.sucheLehrkraft}
        onWaehle={(t) => ausfuehren(() => lehrkraftHinzufuegenAktion(klasseId, t.benutzername))}
      />
      <Meldung ergebnis={ergebnis} />
    </div>
  );
}

/** Name ändern und Klasse löschen */
export function KlassenEinstellungen({ klasseId, name, schuljahr }: { klasseId: number; name: string; schuljahr: string }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [n, setN] = useState(name);
  const [s, setS] = useState(schuljahr);
  const t = useTexte();
  return (
    <form
      className="stapel"
      onSubmit={(e) => {
        e.preventDefault();
        ausfuehren(() => klasseAendernAktion(klasseId, n, s));
      }}
    >
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="k-name">{t.name}</label>
          <input className="eingabe" id="k-name" value={n} onChange={(e) => setN(e.target.value)} maxLength={40} required />
        </div>
        <div className="feld">
          <label htmlFor="k-jahr">{t.schuljahr}</label>
          <input className="eingabe" id="k-jahr" value={s} onChange={(e) => setS(e.target.value)} maxLength={20} />
        </div>
      </div>
      <div className="reihe">
        <button className="knopf klein" type="submit" disabled={laeuft}>
          {t.speichern}
        </button>
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          onClick={() =>
            ausfuehren(
              () => klasseLoeschenAktion(klasseId),
              t.klasseLoeschenFrage(name),
            )
          }
        >
          {t.klasseLoeschen}
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </form>
  );
}
