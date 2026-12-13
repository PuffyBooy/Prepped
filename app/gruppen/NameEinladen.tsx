"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Avatar from "@/components/Avatar";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { personBild } from "@/lib/avatar";
import type { OffeneAnfrage } from "@/lib/gruppen-anfrage";
import { anfrageBeantwortenAktion, anfrageZurueckziehenAktion, einladenSendenAktion, einladenVorschauAktion, type AnfrageErgebnis } from "./anfrage-aktionen";
import { nutzungEreignis } from "@/lib/browser/nutzung";
import { TEXTE } from "./texte";

function Meldung({ e }: { e: AnfrageErgebnis | null }) {
  const m = useMeldung();
  if (!e?.text) return null;
  return (
    <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
      {m(e.text)}
    </p>
  );
}

/**
 * Etappe 8 · „Per Benutzername einladen“ in der Gruppe (Schalter „gruppe_einladen_name“): genauen Namen eintippen →
 * Vorschau-Karte (Avatar, Name, @name) → „Einladen“. Keine Liste, keine Vorschläge. Darunter die offenen Einladungen.
 */
export function NameEinladen({ klasseId, offen, avatarAn, beta }: { klasseId: number; offen: OffeneAnfrage[]; avatarAn: boolean; beta: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [ergebnis, setErgebnis] = useState<AnfrageErgebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const vorschau = ergebnis?.vorschau ?? null;
  const t = TEXTE[useSprache()];

  function suchen(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    starten(async () => setErgebnis(await einladenVorschauAktion(klasseId, n)));
  }

  function einladen() {
    if (!vorschau) return;
    starten(async () => {
      const r = await einladenSendenAktion(klasseId, vorschau.benutzername);
      setErgebnis(r);
      if (r.ok) {
        nutzungEreignis("einladung_geteilt", { weg: "benutzername", ort: "gruppe" });
        setName("");
        router.refresh();
      }
    });
  }

  return (
    <section className="panel stapel" id="name-einladen" style={{ gap: 10 }}>
      <h2>
        {t.name.titel} {beta && <BetaAbzeichen titel={t.name.beta} />}
      </h2>
      <p className="leise klein">{t.name.text}</p>
      <form className="reihe" onSubmit={suchen}>
        <input
          className="eingabe mono"
          id="einladen-name"
          name="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (ergebnis) setErgebnis(null);
          }}
          placeholder={t.name.platzhalter}
          aria-label={t.name.label}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={60}
          required
          style={{ maxWidth: 260 }}
        />
        <button className="knopf geist" type="submit" disabled={laeuft}>
          {laeuft && !vorschau ? t.einenMoment : t.name.suchen}
        </button>
      </form>
      {vorschau && (
        <div className="einladen-vorschau" data-test="einladen-vorschau">
          <Avatar bild={vorschau.bild} groesse={48} />
          <div>
            <b>{vorschau.anzeige}</b>
            <span className="mono leise klein">@{vorschau.benutzername}</span>
          </div>
          <button type="button" className="knopf" id="einladen-senden" onClick={einladen} disabled={laeuft}>
            {t.name.einladen}
          </button>
        </div>
      )}
      <Meldung e={vorschau ? null : ergebnis} />
      {offen.length > 0 && (
        <div className="stapel" style={{ gap: 6 }} data-test="offene-einladungen">
          <span className="leise klein">{t.name.offen}</span>
          <ul className="stapel" style={{ gap: 6, listStyle: "none", margin: 0, padding: 0 }}>
            {offen.map((a) => (
              <OffeneZeile key={a.id} a={a} avatarAn={avatarAn} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function OffeneZeile({ a, avatarAn }: { a: OffeneAnfrage; avatarAn: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [e, setE] = useState<AnfrageErgebnis | null>(null);
  const t = TEXTE[useSprache()].name;
  return (
    <li className="reihe" style={{ justifyContent: "space-between" }} data-einladung={a.benutzername}>
      <span className="person-zeile">
        {avatarAn && <Avatar bild={personBild({ ...a.bild, benutzername: a.benutzername })} groesse={26} />}
        <span>
          {a.anzeige} <span className="mono leise klein">@{a.benutzername}</span>
        </span>
      </span>
      <span className="reihe" style={{ gap: 6 }}>
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft}
          onClick={() =>
            starten(async () => {
              const r = await anfrageZurueckziehenAktion(a.id);
              setE(r);
              if (r.ok) router.refresh();
            })
          }
        >
          {t.zurueckziehen}
        </button>
        <Meldung e={e?.ok ? null : e} />
      </span>
    </li>
  );
}

/** Auf /gruppen: Einladungen an mich – annehmen oder ablehnen */
export function AnfrageKnoepfe({ id, gruppe }: { id: number; gruppe: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [e, setE] = useState<AnfrageErgebnis | null>(null);
  const t = TEXTE[useSprache()].name;
  const m = useMeldung();
  const antworten = (annehmen: boolean) =>
    starten(async () => {
      const r = await anfrageBeantwortenAktion(id, annehmen);
      setE(r);
      // abgelehnt: aus der Liste nehmen; angenommen: Meldung mit Link stehen lassen (die Liste oben kommt beim nächsten Laden)
      if (r.ok && !annehmen) router.refresh();
    });
  if (e?.ok)
    return (
      <p className="meldung ok klein" role="status">
        {m(e.text)}
        {e.ziel && (
          <>
            {" "}
            <a href={e.ziel}>{t.zurGruppe}</a>
          </>
        )}
      </p>
    );
  return (
    <span className="reihe" style={{ gap: 6 }}>
      <button type="button" className="knopf klein" disabled={laeuft} onClick={() => antworten(true)} aria-label={t.annehmenLabel(gruppe)}>
        {t.annehmen}
      </button>
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => antworten(false)} aria-label={t.ablehnenLabel(gruppe)}>
        {t.ablehnen}
      </button>
      <Meldung e={e} />
    </span>
  );
}
