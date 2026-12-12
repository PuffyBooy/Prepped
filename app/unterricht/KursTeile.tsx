"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { nutzerSuchenAktion } from "./aktionen";
import NutzerSuche from "@/components/NutzerSuche";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import {
  kursAendernAktion,
  kursAnlegenAktion,
  kursLehrkraftDazuAktion,
  kursLehrkraftEntfernenAktion,
  kursLoeschenAktion,
  kursPruefungLoeschen,
  kursPruefungSpeichern,
  mitteilungEntfernen,
  mitteilungSchicken,
  stoffPruefungAktion,
  stoffUebernehmenAktion,
  stoffZuweisenAktion,
  type Ergebnis,
} from "./kurs-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { artName, TEXTE } from "./sprachtexte";

const useTexte = () => TEXTE[useSprache()].kursTeile;

function Meldung({ e }: { e: Ergebnis | null }) {
  const m = useMeldung();
  if (!e) return null;
  return (
    <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
      {m(e.text)}
    </p>
  );
}

type Fach = { slug: string; name: string };
type Klasse = { id: number; name: string };

/** Neuen Kurs anlegen: Fach + Klasse(n), optional eigener Name; der Admin wählt die Lehrkraft. */
export function KursAnlegen({ faecher, klassen, vorauswahl, lehrkraefte }: { faecher: Fach[]; klassen: Klasse[]; vorauswahl?: number; lehrkraefte?: { id: string; name: string }[] }) {
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(kursAnlegenAktion, null);
  const [fach, setFach] = useState(faecher[0]?.slug ?? "");
  const [eigenes, setEigenes] = useState("");
  const t = useTexte();
  return (
    <form className="panel" action={aktion}>
      <h2>{t.neuerKurs}</h2>
      <p className="leise klein">{t.neuerKursText}</p>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="k-fach">{t.fach}</label>
          <Auswahl className="eingabe" id="k-fach" value={fach} onChange={(ev) => setFach(ev.target.value)}>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
            <option value="">{t.anderesFach}</option>
          </Auswahl>
          {fach === "" && (
            <input className="eingabe" placeholder={t.fachPlatzhalter} value={eigenes} onChange={(ev) => setEigenes(ev.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} aria-label={t.neuesFach} />
          )}
          <input type="hidden" name="fach" value={fach || eigenes} />
        </div>
        <div className="feld">
          <label htmlFor="k-name">{t.eigenerNameOptional}</label>
          <input className="eingabe" id="k-name" name="name" placeholder={t.namePlatzhalter} maxLength={60} />
        </div>
        {lehrkraefte && (
          <div className="feld">
            <label htmlFor="k-lk">{t.lehrkraft}</label>
            <Auswahl className="eingabe" id="k-lk" name="lehrkraft" defaultValue="">
              <option value="">{t.ichSelbst}</option>
              {lehrkraefte.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Auswahl>
          </div>
        )}
      </div>
      <fieldset className="haken-liste">
        <legend className="klein">{t.klassen}</legend>
        {klassen.length === 0 && <p className="leise klein">{t.keineKlassen}</p>}
        <div className="reihe" style={{ gap: "4px 16px" }}>
          {klassen.map((k) => (
            <label key={k.id} className="haken">
              <input type="checkbox" name="klassen" value={k.id} defaultChecked={k.id === vorauswahl} /> {k.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Meldung e={e} />
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft || klassen.length === 0}>
          {t.kursAnlegen}
        </button>
      </div>
    </form>
  );
}

export type StoffEintrag = { id: string; titel: string; fachName: string; besitzer: string | null; erlaubt: boolean; zugewiesen: boolean; datum: string };

/** Stoff (Themen) dem Kurs zuweisen: Häkchen = Schüler des Kurses sehen das Thema. */
export function StoffZuweisen({ kursId, eintraege }: { kursId: number; eintraege: StoffEintrag[] }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [an, setAn] = useState(() => new Set(eintraege.filter((x) => x.zugewiesen).map((x) => x.id)));
  const [e, setE] = useState<Ergebnis | null>(null);
  const gruppen = [...new Set(eintraege.map((x) => x.fachName))];
  const t = useTexte();
  return (
    <div className="stapel" style={{ gap: 10 }}>
      {gruppen.map((g) => (
        <fieldset key={g} className="haken-liste stoff-gruppe">
          <legend>
            <b>{g}</b>
          </legend>
          {eintraege
            .filter((x) => x.fachName === g)
            .map((x) => (
              <label key={x.id} className="haken" title={x.erlaubt ? undefined : t.andereLehrkraft} style={x.erlaubt ? undefined : { opacity: 0.5 }}>
                <input
                  type="checkbox"
                  checked={an.has(x.id)}
                  disabled={!x.erlaubt || laeuft}
                  onChange={(ev) => {
                    const wert = ev.target.checked;
                    setAn((s) => {
                      const n = new Set(s);
                      if (wert) n.add(x.id);
                      else n.delete(x.id);
                      return n;
                    });
                    starten(async () => {
                      const r = await stoffZuweisenAktion(kursId, x.id, wert);
                      if (!r.ok) setE(r);
                      router.refresh();
                    });
                  }}
                />
                <span>
                  {x.titel} <span className="leise klein">{x.besitzer ? `· ${x.besitzer}` : t.niemandem}</span>
                </span>
              </label>
            ))}
        </fieldset>
      ))}
      <Meldung e={e} />
    </div>
  );
}

export type DranEintrag = StoffEintrag & { stufe: number | null; pruefungId: number | null; anderswo: string[] };

/**
 * „Was ist gerade dran?“ – der Stoff im Fach des Kurses. Häkchen = steht bei den Schülern oben unter „Im Unterricht“
 * (allgemeiner Stoff ist für die Stufe ohnehin sichtbar; eigener Stoff nur so). Optional einer Prüfung zuordnen.
 */
export function StoffDran({
  kursId,
  eintraege,
  pruefungen,
  andereKurse,
}: {
  kursId: number;
  eintraege: DranEintrag[];
  pruefungen: { id: number; titel: string; datum: string }[];
  andereKurse: { id: number; anzeige: string }[];
}) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [e, setE] = useState<Ergebnis | null>(null);
  const t = useTexte();
  const los = (f: () => Promise<Ergebnis>) =>
    starten(async () => {
      const r = await f();
      setE(r.ok ? null : r);
      router.refresh();
    });
  return (
    <div className="stapel" style={{ gap: 6 }}>
      {andereKurse.length > 0 && (
        <div className="reihe" style={{ gap: 8 }}>
          {andereKurse.map((k) => (
            <button
              key={k.id}
              type="button"
              className="knopf geist klein"
              disabled={laeuft}
              onClick={() => window.confirm(t.wieFrage(k.anzeige)) && los(() => stoffUebernehmenAktion(kursId, k.id))}
            >
              {t.wieUebernehmen(k.anzeige)}
            </button>
          ))}
        </div>
      )}
      <ul className="dran-liste">
        {eintraege.map((x) => (
          <li key={x.id} className={x.zugewiesen ? "an" : undefined}>
            <label className="haken" title={x.erlaubt ? undefined : t.andereLehrkraft} style={x.erlaubt ? undefined : { opacity: 0.5 }}>
              <input
                type="checkbox"
                checked={x.zugewiesen}
                disabled={!x.erlaubt || laeuft}
                onChange={(ev) => {
                  const wert = ev.target.checked;
                  los(() => stoffZuweisenAktion(kursId, x.id, wert));
                }}
              />
              <span>
                <b>{x.titel}</b>
                <span className="leise klein">
                  {x.besitzer ? ` · ${x.besitzer}` : x.stufe ? ` · ${t.stufe(x.stufe)}` : t.allgemein}
                  {x.anderswo.length > 0 && t.anderswo(x.anderswo.join(", "))}
                </span>
              </span>
            </label>
            {x.zugewiesen && pruefungen.length > 0 && (
              <Auswahl
                className="eingabe"
                style={{ width: "auto", padding: "5px 8px" }}
                aria-label={t.pruefungFuer(x.titel)}
                value={x.pruefungId ?? ""}
                disabled={laeuft}
                onChange={(ev) => {
                  const v = ev.target.value ? Number(ev.target.value) : null;
                  los(() => stoffPruefungAktion(kursId, x.id, v));
                }}
              >
                <option value="">{t.keinePruefung}</option>
                {pruefungen.map((p) => (
                  <option key={p.id} value={p.id}>
                    {t.fuerPruefung(p.titel, p.datum)}
                  </option>
                ))}
              </Auswahl>
            )}
          </li>
        ))}
      </ul>
      <Meldung e={e} />
    </div>
  );
}

type PruefungZeile = { id: number; art: string; titel: string; datum: string; notiz: string; themen: string[]; klassen: string[] };

export function KursPruefungen({
  kursId,
  arten,
  themen,
  klassen,
  pruefungen,
}: {
  kursId: number;
  arten: readonly string[];
  themen: { slug: string; titel: string }[];
  /** Klassen des Kurses – bei mehr als einer kann die Prüfung auf einzelne beschränkt werden */
  klassen: Klasse[];
  pruefungen: PruefungZeile[];
}) {
  const router = useRouter();
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(async (v: Ergebnis | null, f: FormData) => {
    const r = await kursPruefungSpeichern(v, f);
    router.refresh();
    return r;
  }, null);
  const [, starten] = useTransition();
  const sprache = useSprache();
  const t = TEXTE[sprache].kursTeile;
  return (
    <div className="stapel">
      {pruefungen.length > 0 && (
        <ul className="la-termin-liste">
          {pruefungen.map((p) => (
            <li key={p.id} className="la-termin la-termin-zeile">
              <span className="la-datum" title={p.datum}>
                <b>{Number(p.datum.slice(8, 10))}</b>
                <span>{t.monate[Number(p.datum.slice(5, 7)) - 1]}</span>
              </span>
              <div>
                <h3>{p.titel}</h3>
                <p>
                  {artName(p.art, sprache)}
                  {p.themen.length > 0 && t.themen(p.themen.length)}
                  {p.klassen.length > 0 && t.nur(p.klassen.join(", "))}
                </p>
              </div>
              <button
                type="button"
                className="knopf geist klein la-loeschen"
                onClick={() => {
                  if (!window.confirm(t.pruefungLoeschenFrage(p.titel))) return;
                  starten(async () => {
                    await kursPruefungLoeschen(kursId, p.id);
                    router.refresh();
                  });
                }}
              >
                {t.loeschen}
              </button>
            </li>
          ))}
        </ul>
      )}
      <details className="aufklapp">
        <summary className="knopf geist">{t.eintragen}</summary>
        <form className="panel" action={aktion}>
          <input type="hidden" name="kursId" value={kursId} />
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="p-art">{t.art}</label>
              <Auswahl className="eingabe" id="p-art" name="art" defaultValue="Schularbeit">
                {arten.map((a) => (
                  // gespeichert wird der deutsche Name (value), angezeigt in der Sprache der Seite
                  <option key={a} value={sprache === "de" ? undefined : a}>
                    {artName(a, sprache)}
                  </option>
                ))}
              </Auswahl>
            </div>
            <div className="feld">
              <label htmlFor="p-titel">{t.titel}</label>
              <input className="eingabe" id="p-titel" name="titel" placeholder={t.titelPlatzhalter} maxLength={80} required />
            </div>
            <div className="feld">
              <label htmlFor="p-datum">{t.datum}</label>
              <input className="eingabe" id="p-datum" name="datum" type="date" required />
            </div>
          </div>
          {klassen.length > 1 && (
            <fieldset className="haken-liste">
              <legend className="klein">{t.welcheKlassen}</legend>
              {klassen.map((k) => (
                <label key={k.id} className="haken">
                  <input type="checkbox" name="klassen" value={k.id} /> {k.name}
                </label>
              ))}
            </fieldset>
          )}
          {themen.length > 0 && (
            <fieldset className="haken-liste">
              <legend className="klein">{t.wasDran}</legend>
              {themen.map((th) => (
                <label key={th.slug} className="haken">
                  <input type="checkbox" name="themen" value={th.slug} /> {th.titel}
                </label>
              ))}
            </fieldset>
          )}
          <div className="feld">
            <label htmlFor="p-notiz">{t.notiz}</label>
            <input className="eingabe" id="p-notiz" name="notiz" maxLength={500} placeholder={t.notizPlatzhalter} />
          </div>
          <Meldung e={e} />
          <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
            {t.pruefungSpeichern}
          </button>
        </form>
      </details>
    </div>
  );
}

export function KursEinstellungen({
  kursId,
  name,
  klassen,
  alleKlassen,
  lehrkraefte,
  ichId,
}: {
  kursId: number;
  name: string;
  klassen: number[];
  alleKlassen: Klasse[];
  lehrkraefte: { id: string; name: string }[];
  ichId: string;
}) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [e, setE] = useState<Ergebnis | null>(null);
  const t = useTexte();
  const tun = (f: () => Promise<Ergebnis>, frage?: string) => {
    if (frage && !window.confirm(frage)) return;
    starten(async () => {
      setE(await f());
      router.refresh();
    });
  };
  return (
    <div className="stapel">
      <form
        className="stapel"
        {...AUTO_SPEICHERN}
        onSubmit={(ev) => {
          ev.preventDefault();
          const d = new FormData(ev.currentTarget);
          tun(() => kursAendernAktion(kursId, String(d.get("name") ?? ""), d.getAll("klassen").map(Number)));
        }}
      >
        <div className="feld">
          <label htmlFor="ke-name">{t.eigenerName}</label>
          <input className="eingabe" style={{ maxWidth: 320 }} id="ke-name" name="name" defaultValue={name} placeholder={t.namePlatzhalter} maxLength={60} />
        </div>
        <fieldset className="haken-liste">
          <legend className="klein">{t.klassen}</legend>
          <div className="reihe" style={{ gap: "4px 16px" }}>
            {alleKlassen.map((k) => (
              <label key={k.id} className="haken">
                <input type="checkbox" name="klassen" value={k.id} defaultChecked={klassen.includes(k.id)} /> {k.name}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="leise klein">{t.sofort}</p>
      </form>
      <div className="stapel" style={{ gap: 6 }}>
        <b className="klein">{t.lehrkraefte}</b>
        {lehrkraefte.map((l) => (
          <span key={l.id} className="reihe" style={{ gap: 8 }}>
            <span className="mono">{l.name}</span>
            {l.id !== ichId && lehrkraefte.length > 1 && (
              <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => tun(() => kursLehrkraftEntfernenAktion(kursId, l.id), t.lehrkraftEntfernenFrage(l.name))}>
                {t.entfernen}
              </button>
            )}
          </span>
        ))}
        <NutzerSuche
          suchen={nutzerSuchenAktion}
          art="lehrkraft"
          ohne={lehrkraefte.map((l) => l.id)}
          knopf={t.dazunehmen}
          gesperrt={laeuft}
          platzhalter={t.sucheLehrkraft}
          onWaehle={(t) => tun(() => kursLehrkraftDazuAktion(kursId, t.benutzername))}
        />
      </div>
      <Meldung e={e} />
      <div className="reihe">
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          onClick={() => tun(() => kursLoeschenAktion(kursId), t.kursLoeschenFrage)}
        >
          {t.kursLoeschen}
        </button>
      </div>
    </div>
  );
}

/** Mitteilungen an alle Schüler des Kurses (stehen im Postfach und auf der Fach-Seite, auf Wunsch auch per Mail) */
export function KursMitteilungen({ kursId, liste }: { kursId: number; liste: { id: number; text: string; von: string; perMail: boolean; zeit: string }[] }) {
  const [erg, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(mitteilungSchicken, null);
  const [loeschen, starten] = useTransition();
  const t = useTexte();
  const m = useMeldung();
  return (
    <div className="stapel" style={{ gap: 10 }}>
      <form action={aktion} className="stapel" style={{ gap: 8 }}>
        <input type="hidden" name="kursId" value={kursId} />
        <textarea className="eingabe" name="text" rows={2} maxLength={1000} required placeholder={t.mitteilungPlatzhalter} />
        <label className="haken klein">
          <input type="checkbox" name="perMail" value="ja" /> {t.perMail}
        </label>
        {erg && <p className={`meldung ${erg.ok ? "ok" : "fehler"} klein`}>{m(erg.text)}</p>}
        <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
          {t.schicken}
        </button>
      </form>
      {liste.length > 0 && (
        <ul className="wunsch-liste">
          {liste.map((m) => (
            <li key={m.id} className="wunsch">
              <div className="wunsch-kopf">
                <span className="leise klein">
                  {m.zeit} · {m.von}
                  {m.perMail ? t.auchPerMail : ""}
                </span>
              </div>
              <p className="wunsch-text">{m.text}</p>
              <button type="button" className="knopf warn klein" style={{ justifySelf: "start" }} disabled={loeschen} onClick={() => confirm(t.mitteilungLoeschenFrage) && starten(async () => void (await mitteilungEntfernen(m.id)))}>
                {t.loeschen}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
