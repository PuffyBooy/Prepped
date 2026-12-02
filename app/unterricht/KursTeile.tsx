"use client";
import Auswahl from "@/components/Auswahl";
import { stufeName } from "@/lib/stufen";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

const MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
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

function Meldung({ e }: { e: Ergebnis | null }) {
  if (!e) return null;
  return (
    <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
      {e.text}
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
  return (
    <form className="panel" action={aktion}>
      <h2>Neuer Kurs</h2>
      <p className="leise klein">Ein Kurs ist ein Fach in einer oder mehreren Klassen, z. B. „Mathematik 8a“ oder eine Latein-Gruppe aus 8a und 8b.</p>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="k-fach">Fach</label>
          <Auswahl className="eingabe" id="k-fach" value={fach} onChange={(ev) => setFach(ev.target.value)}>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
            <option value="">anderes Fach …</option>
          </Auswahl>
          {fach === "" && (
            <input className="eingabe" placeholder="z. B. geschichte" value={eigenes} onChange={(ev) => setEigenes(ev.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} aria-label="Neues Fach" />
          )}
          <input type="hidden" name="fach" value={fach || eigenes} />
        </div>
        <div className="feld">
          <label htmlFor="k-name">Eigener Name (optional)</label>
          <input className="eingabe" id="k-name" name="name" placeholder="leer = „Fach Klasse“" maxLength={60} />
        </div>
        {lehrkraefte && (
          <div className="feld">
            <label htmlFor="k-lk">Lehrkraft</label>
            <Auswahl className="eingabe" id="k-lk" name="lehrkraft" defaultValue="">
              <option value="">ich selbst</option>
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
        <legend className="klein">Klassen</legend>
        {klassen.length === 0 && <p className="leise klein">Noch keine Klassen. Leg zuerst eine Klasse an.</p>}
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
          Kurs anlegen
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
              <label key={x.id} className="haken" title={x.erlaubt ? undefined : "Gehört einer anderen Lehrkraft"} style={x.erlaubt ? undefined : { opacity: 0.5 }}>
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
                  {x.titel} <span className="leise klein">{x.besitzer ? `· ${x.besitzer}` : "· noch niemandem zugeordnet"}</span>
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
              onClick={() => window.confirm(`Den Stoff wie in ${k.anzeige} anhaken?`) && los(() => stoffUebernehmenAktion(kursId, k.id))}
            >
              Wie {k.anzeige} übernehmen
            </button>
          ))}
        </div>
      )}
      <ul className="dran-liste">
        {eintraege.map((x) => (
          <li key={x.id} className={x.zugewiesen ? "an" : undefined}>
            <label className="haken" title={x.erlaubt ? undefined : "Gehört einer anderen Lehrkraft"} style={x.erlaubt ? undefined : { opacity: 0.5 }}>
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
                  {x.besitzer ? ` · ${x.besitzer}` : x.stufe ? ` · ${stufeName(x.stufe)}` : " · allgemein"}
                  {x.anderswo.length > 0 && ` · in ${x.anderswo.join(", ")} schon dran`}
                </span>
              </span>
            </label>
            {x.zugewiesen && pruefungen.length > 0 && (
              <Auswahl
                className="eingabe"
                style={{ width: "auto", padding: "5px 8px" }}
                aria-label={`Prüfung für ${x.titel}`}
                value={x.pruefungId ?? ""}
                disabled={laeuft}
                onChange={(ev) => {
                  const v = ev.target.value ? Number(ev.target.value) : null;
                  los(() => stoffPruefungAktion(kursId, x.id, v));
                }}
              >
                <option value="">keine Prüfung</option>
                {pruefungen.map((p) => (
                  <option key={p.id} value={p.id}>
                    für {p.titel} ({p.datum})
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
  return (
    <div className="stapel">
      {pruefungen.length > 0 && (
        <ul className="la-termin-liste">
          {pruefungen.map((p) => (
            <li key={p.id} className="la-termin la-termin-zeile">
              <span className="la-datum" title={p.datum}>
                <b>{Number(p.datum.slice(8, 10))}</b>
                <span>{MONATE[Number(p.datum.slice(5, 7)) - 1]}</span>
              </span>
              <div>
                <h3>{p.titel}</h3>
                <p>
                  {p.art}
                  {p.themen.length > 0 && ` · ${p.themen.length} ${p.themen.length === 1 ? "Thema" : "Themen"}`}
                  {p.klassen.length > 0 && ` · nur ${p.klassen.join(", ")}`}
                </p>
              </div>
              <button
                type="button"
                className="knopf geist klein la-loeschen"
                onClick={() => {
                  if (!window.confirm(`Prüfung „${p.titel}“ löschen?`)) return;
                  starten(async () => {
                    await kursPruefungLoeschen(kursId, p.id);
                    router.refresh();
                  });
                }}
              >
                Löschen
              </button>
            </li>
          ))}
        </ul>
      )}
      <details className="aufklapp">
        <summary className="knopf geist">+ Prüfung eintragen</summary>
        <form className="panel" action={aktion}>
          <input type="hidden" name="kursId" value={kursId} />
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="p-art">Art</label>
              <Auswahl className="eingabe" id="p-art" name="art" defaultValue="Schularbeit">
                {arten.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </Auswahl>
            </div>
            <div className="feld">
              <label htmlFor="p-titel">Titel</label>
              <input className="eingabe" id="p-titel" name="titel" placeholder="z. B. 2. Schularbeit" maxLength={80} required />
            </div>
            <div className="feld">
              <label htmlFor="p-datum">Datum</label>
              <input className="eingabe" id="p-datum" name="datum" type="date" required />
            </div>
          </div>
          {klassen.length > 1 && (
            <fieldset className="haken-liste">
              <legend className="klein">Für welche Klassen? (nichts angehakt = ganzer Kurs)</legend>
              {klassen.map((k) => (
                <label key={k.id} className="haken">
                  <input type="checkbox" name="klassen" value={k.id} /> {k.name}
                </label>
              ))}
            </fieldset>
          )}
          {themen.length > 0 && (
            <fieldset className="haken-liste">
              <legend className="klein">Was kommt dran?</legend>
              {themen.map((t) => (
                <label key={t.slug} className="haken">
                  <input type="checkbox" name="themen" value={t.slug} /> {t.titel}
                </label>
              ))}
            </fieldset>
          )}
          <div className="feld">
            <label htmlFor="p-notiz">Notiz (optional)</label>
            <input className="eingabe" id="p-notiz" name="notiz" maxLength={500} placeholder="z. B. Taschenrechner mitnehmen" />
          </div>
          <Meldung e={e} />
          <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
            Prüfung speichern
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
          <label htmlFor="ke-name">Eigener Name</label>
          <input className="eingabe" style={{ maxWidth: 320 }} id="ke-name" name="name" defaultValue={name} placeholder="leer = „Fach Klasse“" maxLength={60} />
        </div>
        <fieldset className="haken-liste">
          <legend className="klein">Klassen</legend>
          <div className="reihe" style={{ gap: "4px 16px" }}>
            {alleKlassen.map((k) => (
              <label key={k.id} className="haken">
                <input type="checkbox" name="klassen" value={k.id} defaultChecked={klassen.includes(k.id)} /> {k.name}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="leise klein">Änderungen gelten sofort.</p>
      </form>
      <div className="stapel" style={{ gap: 6 }}>
        <b className="klein">Lehrkräfte</b>
        {lehrkraefte.map((l) => (
          <span key={l.id} className="reihe" style={{ gap: 8 }}>
            <span className="mono">{l.name}</span>
            {l.id !== ichId && lehrkraefte.length > 1 && (
              <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => tun(() => kursLehrkraftEntfernenAktion(kursId, l.id), `${l.name} aus dem Kurs nehmen?`)}>
                Entfernen
              </button>
            )}
          </span>
        ))}
        <NutzerSuche
          suchen={nutzerSuchenAktion}
          art="lehrkraft"
          ohne={lehrkraefte.map((l) => l.id)}
          knopf="Dazunehmen"
          gesperrt={laeuft}
          platzhalter="Lehrkraft suchen: Name, E-Mail oder #Nummer"
          onWaehle={(t) => tun(() => kursLehrkraftDazuAktion(kursId, t.benutzername))}
        />
      </div>
      <Meldung e={e} />
      <div className="reihe">
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          onClick={() => tun(() => kursLoeschenAktion(kursId), "Kurs wirklich LÖSCHEN? Seine Aufgabenblätter und Prüfungen sind dann weg. Stoff und Schüler bleiben.")}
        >
          Kurs löschen
        </button>
      </div>
    </div>
  );
}

/** Mitteilungen an alle Schüler des Kurses (stehen im Postfach und auf der Fach-Seite, auf Wunsch auch per Mail) */
export function KursMitteilungen({ kursId, liste }: { kursId: number; liste: { id: number; text: string; von: string; perMail: boolean; zeit: string }[] }) {
  const [erg, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(mitteilungSchicken, null);
  const [loeschen, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 10 }}>
      <form action={aktion} className="stapel" style={{ gap: 8 }}>
        <input type="hidden" name="kursId" value={kursId} />
        <textarea className="eingabe" name="text" rows={2} maxLength={1000} required placeholder="z. B. Morgen bitte Taschenrechner und Formelheft mitnehmen." />
        <label className="haken klein">
          <input type="checkbox" name="perMail" value="ja" /> auch per Mail an alle Schüler des Kurses schicken
        </label>
        {erg && <p className={`meldung ${erg.ok ? "ok" : "fehler"} klein`}>{erg.text}</p>}
        <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
          Mitteilung schicken
        </button>
      </form>
      {liste.length > 0 && (
        <ul className="wunsch-liste">
          {liste.map((m) => (
            <li key={m.id} className="wunsch">
              <div className="wunsch-kopf">
                <span className="leise klein">
                  {m.zeit} · {m.von}
                  {m.perMail ? " · auch per Mail" : ""}
                </span>
              </div>
              <p className="wunsch-text">{m.text}</p>
              <button type="button" className="knopf warn klein" style={{ justifySelf: "start" }} disabled={loeschen} onClick={() => confirm("Mitteilung löschen?") && starten(async () => void (await mitteilungEntfernen(m.id)))}>
                Löschen
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
