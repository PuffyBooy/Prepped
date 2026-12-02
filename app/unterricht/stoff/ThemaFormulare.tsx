"use client";
import Info from "@/components/Info";
import Auswahl from "@/components/Auswahl";
import Ikon from "@/components/Ikon";
import { useActionState, useState, useTransition } from "react";
import { themaAendernAktion, themaAnlegenAktion, themaLoeschenAktion, type Ergebnis } from "./aktionen";

type ThemaWerte = { themaId: string; titel: string; datum: string; beschreibung: string; sichtbar: boolean; nachschlagen: boolean };

/** Titel, Datum, Beschreibung eines im Browser angelegten Themas ändern oder es löschen */
export function ThemaBearbeiten({ werte }: { werte: ThemaWerte }) {
  const [erg, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(themaAendernAktion, null);
  const [loeschen, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <input type="hidden" name="themaId" value={werte.themaId} />
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="t-titel">Titel</label>
          <input className="eingabe" id="t-titel" name="titel" defaultValue={werte.titel} required maxLength={120} />
        </div>
        <div className="feld">
          <label htmlFor="t-datum">Wann kommt es dran?</label>
          <input className="eingabe" id="t-datum" name="datum" type="date" defaultValue={werte.datum} required />
          <span className="hilfe">Danach werden die Themen im Fach sortiert.</span>
        </div>
      </div>
      <div className="feld">
        <label htmlFor="t-beschreibung">Beschreibung (optional)</label>
        <input className="eingabe" id="t-beschreibung" name="beschreibung" defaultValue={werte.beschreibung} maxLength={400} />
      </div>
      <label className="haken klein">
        <input type="checkbox" name="sichtbar" value="ja" defaultChecked={werte.sichtbar} /> Thema ist sichtbar (sonst Entwurf – auch zugewiesene Kurse
        sehen es nicht)
        <Info>Sichtbar heißt noch nicht, dass alle es sehen: Schüler:innen sehen dein Thema erst, wenn du es ihrem Kurs zuweist (Kurs → Stoff). Einzelne Seiten im Thema gibst du im Editor mit „freigegeben“ frei.</Info>
      </label>
      <label className="haken klein">
        <input type="checkbox" name="nachschlagen" value="ja" defaultChecked={werte.nachschlagen} /> Nachschlage-Seite (z. B. Formelsammlung): steht im
        Fach oben als Knopf
      </label>
      {erg && <p className={`meldung ${erg.ok ? "ok" : "fehler"} klein`}>{erg.text}</p>}
      {fehler && <p className="meldung fehler klein">{fehler}</p>}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          Speichern
        </button>
        <button
          type="button"
          className="knopf warn klein"
          disabled={loeschen}
          onClick={() => {
            if (confirm(`Thema „${werte.titel}“ mit allen Seiten löschen? Das Material bleibt in deiner Bibliothek.`))
              starten(async () => {
                const r = await themaLoeschenAktion(werte.themaId);
                if (r && !r.ok) setFehler(r.text);
              });
          }}
        >
          Thema löschen
        </button>
      </div>
    </form>
  );
}

/** Neues Thema anlegen (eigenes Fach möglich), optional gleich einem Kurs zuweisen */
export function NeuesThema({ faecher, kurse, heute }: { faecher: { slug: string; name: string }[]; kurse: { id: number; name: string; fach: string }[]; heute: string }) {
  const [erg, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(themaAnlegenAktion, null);
  const [fach, setFach] = useState(faecher[0]?.slug ?? "__neu");
  const passendeKurse = kurse.filter((k) => k.fach === fach);
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="nt-fach">Fach</label>
          <Auswahl className="eingabe" id="nt-fach" name="fach" value={fach} onChange={(e) => setFach(e.target.value)}>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
            <option value="__neu">+ neues Fach …</option>
          </Auswahl>
        </div>
        {fach === "__neu" && (
          <div className="feld">
            <label htmlFor="nt-fachname">Name des neuen Fachs</label>
            <input className="eingabe" id="nt-fachname" name="fachName" required maxLength={40} placeholder="z. B. Geschichte" />
          </div>
        )}
        <div className="feld">
          <label htmlFor="nt-titel">Titel des Themas</label>
          <input className="eingabe" id="nt-titel" name="titel" required maxLength={120} placeholder="z. B. Lineare Funktionen" />
        </div>
        <div className="feld">
          <label htmlFor="nt-datum">Wann kommt es dran?</label>
          <input className="eingabe" id="nt-datum" name="datum" type="date" defaultValue={heute} required />
        </div>
      </div>
      <div className="feld">
        <label htmlFor="nt-beschreibung">Beschreibung (optional)</label>
        <input className="eingabe" id="nt-beschreibung" name="beschreibung" maxLength={400} placeholder="Ein Satz für die Übersicht" />
      </div>
      {passendeKurse.length > 0 && (
        <div className="feld">
          <label htmlFor="nt-kurs">Gleich einem Kurs zuweisen (optional)</label>
          <Auswahl className="eingabe" id="nt-kurs" name="kurs" defaultValue={passendeKurse.length === 1 ? String(passendeKurse[0].id) : ""}>
            <option value="">– noch keinem Kurs –</option>
            {passendeKurse.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </Auswahl>
          <span className="hilfe">Schüler sehen dein Thema erst, wenn es einem ihrer Kurse zugewiesen ist.</span>
        </div>
      )}
      {erg && !erg.ok && <p className="meldung fehler klein">{erg.text}</p>}
      <button className="knopf lime" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        <Ikon name="plus" groesse={18} />
        Thema anlegen
      </button>
    </form>
  );
}
