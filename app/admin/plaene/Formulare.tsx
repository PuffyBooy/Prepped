"use client";
import Auswahl from "@/components/Auswahl";
import NutzerSuche from "@/components/NutzerSuche";
import type { NutzerTreffer } from "@/lib/nutzer-suche";
import { useActionState, useState, useTransition } from "react";
import KopierKnopf from "../einladungen/KopierKnopf";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { codeAktivAktion, codesAktion, personSuchenAktion, planAktion, startphaseAktion, zuweisenAktion, zuweisungBeendenAktion, type PlanErgebnis } from "./aktionen";

type Aktion = (v: PlanErgebnis | null, f: FormData) => Promise<PlanErgebnis>;

function Meldung({ e }: { e: PlanErgebnis | null }) {
  const m = useMeldung();
  if (!e) return null;
  return (
    <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
      {m(e.text)}
    </p>
  );
}

/* ---------- Startphase ---------- */

type Startphase = { an: boolean; bis: string; vorlaufTage: number; gruenderMonate: number };

export function StartphaseFormular({ w }: { w: Startphase }) {
  const [e, aktion, laeuft] = useActionState<PlanErgebnis | null, FormData>(startphaseAktion, null);
  const t = TEXTE[useSprache()];
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }} id="startphase-formular">
      <label className="haken">
        <input type="checkbox" name="an" id="sp-an" defaultChecked={w.an} /> {t.spAn}
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="sp-bis">{t.spBis}</label>
          <input className="eingabe" id="sp-bis" name="bis" type="date" required defaultValue={w.bis} />
        </div>
        <div className="feld">
          <label htmlFor="sp-vorlauf">{t.spVorlauf}</label>
          <input className="eingabe" id="sp-vorlauf" name="vorlaufTage" type="number" min={0} max={365} defaultValue={w.vorlaufTage} />
          <span className="hilfe">{t.spVorlaufHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="sp-gruender">{t.spGruender}</label>
          <input className="eingabe" id="sp-gruender" name="gruenderMonate" type="number" min={0} max={36} defaultValue={w.gruenderMonate} />
          <span className="hilfe">{t.spGruenderHilfe}</span>
        </div>
      </div>
      <Meldung e={e} />
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.speichern}
        </button>
      </div>
    </form>
  );
}

/* ---------- Pläne ---------- */

type Plan = {
  id: number;
  schluessel: string;
  name: string;
  beschreibung: string;
  aktiv: boolean;
  flags: Record<string, boolean>;
  limits: Record<string, number>;
  modelle: Record<string, string>;
};
type Katalog = {
  funktionen: { id: string; name: string; text: string }[];
  grenzen: { id: string; name: string; einheit: string }[];
  aufgaben: { id: string; name: string }[];
  modelle: { id: string; name: string }[];
};

export function PlanFormular({ p, k }: { p: Plan; k: Katalog }) {
  const [e, aktion, laeuft] = useActionState<PlanErgebnis | null, FormData>(planAktion.bind(null, p.id) as Aktion, null);
  const id = (x: string) => `pl-${p.schluessel}-${x}`;
  const t = TEXTE[useSprache()];
  return (
    <form action={aktion} className="stapel" style={{ gap: 12 }} data-plan={p.schluessel}>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor={id("name")}>{t.name}</label>
          <input className="eingabe" id={id("name")} name="name" defaultValue={p.name} required minLength={2} maxLength={60} />
        </div>
        <div className="feld" style={{ gridColumn: "span 2" }}>
          <label htmlFor={id("beschreibung")}>{t.beschreibung}</label>
          <input className="eingabe" id={id("beschreibung")} name="beschreibung" defaultValue={p.beschreibung} maxLength={500} />
        </div>
      </div>
      <label className="haken">
        <input type="checkbox" name="aktiv" defaultChecked={p.aktiv} /> {t.aktiv}
      </label>
      <fieldset className="stapel" style={{ gap: 2, border: 0, padding: 0, margin: 0 }}>
        <legend className="klein" style={{ fontWeight: 600, marginBottom: 4 }}>
          {t.funktionenTitel}
        </legend>
        {k.funktionen.map((f) => (
          <label key={f.id} className="haken" title={f.text}>
            <input type="checkbox" name={`flag_${f.id}`} defaultChecked={p.flags[f.id] === true} /> {f.name}
          </label>
        ))}
      </fieldset>
      <div className="formular-raster">
        {k.grenzen.map((g) => (
          <div className="feld" key={g.id}>
            <label htmlFor={id(g.id)}>{g.name}</label>
            <input className="eingabe" id={id(g.id)} name={`limit_${g.id}`} type="number" min={0} max={100000} required defaultValue={p.limits[g.id] ?? 0} />
          </div>
        ))}
      </div>
      <div className="formular-raster">
        {k.aufgaben.map((a) => {
          const wert = p.modelle[a.id] ?? "";
          return (
            <div className="feld" key={a.id}>
              <label htmlFor={id("modell-" + a.id)}>{t.modell(a.name)}</label>
              <Auswahl className="eingabe" id={id("modell-" + a.id)} name={`modell_${a.id}`} defaultValue={wert}>
                <option value="">{t.vorgabeKi}</option>
                {k.modelle.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
                {wert && !k.modelle.some((m) => m.id === wert) && <option value={wert}>{wert}</option>}
              </Auswahl>
            </div>
          );
        })}
      </div>
      <Meldung e={e} />
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.planSpeichern(p.name)}
        </button>
      </div>
    </form>
  );
}

/* ---------- Zuweisungen ---------- */

type Wahl = { id: string; name: string };

export function ZuweisenFormular({ plaene, klassen, schulen, vorwahl }: { plaene: Wahl[]; klassen: Wahl[]; schulen: Wahl[]; vorwahl: { art: string; id: string } | null }) {
  const [e, aktion, laeuft] = useActionState<PlanErgebnis | null, FormData>(zuweisenAktion, null);
  const [art, setArt] = useState(vorwahl?.art ?? "person");
  const [person, setPerson] = useState<NutzerTreffer | null>(null);
  const t = TEXTE[useSprache()];
  const plusId = plaene.find((p) => p.name === "Plus")?.id ?? plaene[0]?.id ?? "";
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }} id="zuweisen-formular">
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="zw-plan">{t.plan}</label>
          <Auswahl className="eingabe" id="zw-plan" name="planId" defaultValue={vorwahl?.art === "schule" ? (plaene.find((p) => p.name === "Schul-Plan")?.id ?? plusId) : plusId}>
            {plaene.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="zw-art">{t.an}</label>
          <Auswahl className="eingabe" id="zw-art" name="zielArt" value={art} onChange={(ev) => setArt(ev.target.value)}>
            <option value="person">{t.person}</option>
            <option value="klasse">{t.klasse}</option>
            <option value="schule">{t.schule}</option>
          </Auswahl>
        </div>
      </div>
      {art === "person" && (
        <div className="feld">
          <label>{t.person}</label>
          {person ? (
            <div className="reihe" style={{ gap: 8 }} id="zw-person-gewaehlt">
              <span>
                <b>{person.name}</b> <span className="mono leise">#{person.nummer}</span>
              </span>
              <button type="button" className="knopf geist klein" onClick={() => setPerson(null)}>
                {t.aendern}
              </button>
            </div>
          ) : (
            <NutzerSuche suchen={personSuchenAktion} art="schueler" knopf={t.waehlen} platzhalter={t.suchePlatz} onWaehle={setPerson} />
          )}
          <input type="hidden" name="ziel_person" value={person?.id ?? ""} />
        </div>
      )}
      {art === "klasse" && (
        <div className="feld">
          <label htmlFor="zw-klasse">{t.klasse}</label>
          <Auswahl className="eingabe" id="zw-klasse" name="ziel_klasse" defaultValue={vorwahl?.art === "klasse" ? vorwahl.id : ""}>
            <option value="">{t.klasseWaehlen}</option>
            {klassen.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Auswahl>
        </div>
      )}
      {art === "schule" && (
        <div className="feld">
          <label htmlFor="zw-schule">{t.schule}</label>
          <Auswahl className="eingabe" id="zw-schule" name="ziel_schule" defaultValue={vorwahl?.art === "schule" ? vorwahl.id : ""}>
            <option value="">{t.schuleWaehlen}</option>
            {schulen.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Auswahl>
        </div>
      )}
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="zw-bis">{t.giltBis}</label>
          <input className="eingabe" id="zw-bis" name="bis" type="date" />
          <span className="hilfe">{t.leerOhneEnde}</span>
        </div>
        <div className="feld">
          <label htmlFor="zw-notiz">{t.notiz}</label>
          <input className="eingabe" id="zw-notiz" name="notiz" maxLength={300} placeholder={t.notizPlatz} />
        </div>
      </div>
      <Meldung e={e} />
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.planGeben}
        </button>
      </div>
    </form>
  );
}

/** Kleiner Knopf für eine Zeile (Beenden, Deaktivieren …) mit Rückfrage */
function ZeilenKnopf({ text, frage, aktion }: { text: string; frage: string; aktion: () => Promise<PlanErgebnis> }) {
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState("");
  const m = useMeldung();
  return (
    <>
      <button
        type="button"
        className="knopf geist klein"
        disabled={laeuft}
        onClick={() => {
          if (!window.confirm(frage)) return;
          starten(async () => {
            const r = await aktion();
            setFehler(r.ok ? "" : r.text);
          });
        }}
      >
        {laeuft ? "…" : text}
      </button>
      {fehler && <span className="meldung fehler klein">{m(fehler)}</span>}
    </>
  );
}

export function BeendenKnopf({ id, name }: { id: number; name: string }) {
  const t = TEXTE[useSprache()];
  return <ZeilenKnopf text={t.beenden} frage={t.beendenFrage(name)} aktion={() => zuweisungBeendenAktion(id)} />;
}

/* ---------- Einlösecodes ---------- */

export function CodesFormular({ plaene }: { plaene: Wahl[] }) {
  const [e, aktion, laeuft] = useActionState<PlanErgebnis | null, FormData>(codesAktion, null);
  const t = TEXTE[useSprache()];
  const plusId = plaene.find((p) => p.name === "Plus")?.id ?? plaene[0]?.id ?? "";
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }} id="codes-formular">
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="cd-plan">{t.plan}</label>
          <Auswahl className="eingabe" id="cd-plan" name="planId" defaultValue={plusId}>
            {plaene.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="cd-laufzeit">{t.laufzeit}</label>
          <input className="eingabe" id="cd-laufzeit" name="laufzeitTage" type="number" min={1} max={3650} required defaultValue={30} />
          <span className="hilfe">{t.laufzeitHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="cd-max">{t.maxEinloesungen}</label>
          <input className="eingabe" id="cd-max" name="maxEinloesungen" type="number" min={1} max={100000} required defaultValue={1} />
        </div>
        <div className="feld">
          <label htmlFor="cd-bis">{t.einloesbarBis}</label>
          <input className="eingabe" id="cd-bis" name="gueltigBis" type="date" />
          <span className="hilfe">{t.leerOhneEnde}</span>
        </div>
        <div className="feld">
          <label htmlFor="cd-anzahl">{t.anzahl}</label>
          <input className="eingabe" id="cd-anzahl" name="anzahl" type="number" min={1} max={500} required defaultValue={1} />
        </div>
        <div className="feld">
          <label htmlFor="cd-vorsilbe">{t.vorsilbe}</label>
          <input className="eingabe mono" id="cd-vorsilbe" name="vorsilbe" maxLength={8} pattern="[A-Za-z0-9\-]{0,8}" placeholder={t.vorsilbePlatz} autoComplete="off" />
        </div>
        <div className="feld">
          <label htmlFor="cd-notiz">{t.notiz}</label>
          <input className="eingabe" id="cd-notiz" name="notiz" maxLength={300} placeholder={t.codeNotizPlatz} />
        </div>
      </div>
      <Meldung e={e} />
      {e?.ok && e.codes && e.codes.length > 0 && (
        <div className="stapel" style={{ gap: 8 }} id="neue-codes">
          <textarea className="eingabe mono" readOnly rows={Math.min(12, e.codes.length + 1)} value={e.codes.join("\n")} aria-label={t.neueCodes} onFocus={(ev) => ev.currentTarget.select()} />
          <div className="reihe" style={{ gap: 8 }}>
            <KopierKnopf text={e.codes.join("\n")} klein={false} beschriftung={e.codes.length === 1 ? t.codeKopieren : t.alleKopieren} />
          </div>
        </div>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {laeuft ? t.wirdErzeugt : t.codesErzeugen}
        </button>
      </div>
    </form>
  );
}

export function CodeAktivKnopf({ id, code, aktiv }: { id: number; code: string; aktiv: boolean }) {
  const t = TEXTE[useSprache()];
  return aktiv ? (
    <ZeilenKnopf text={t.deaktivieren} frage={t.deaktivierenFrage(code)} aktion={() => codeAktivAktion(id, false)} />
  ) : (
    <ZeilenKnopf text={t.aktivieren} frage={t.aktivierenFrage(code)} aktion={() => codeAktivAktion(id, true)} />
  );
}
