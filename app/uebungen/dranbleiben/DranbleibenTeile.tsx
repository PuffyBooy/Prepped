"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { ZIEL_ARTEN, type ZielArt } from "@/lib/dranbleiben-rechnen";
import type { Lernplan } from "@/lib/dranbleiben";
import { HakenFeld } from "@/components/wow/Haken";
import { abhakMoment, feiernWennFertig } from "@/components/wow/feier";
import { lernplanAbhakenAktion, lernplanAktion, lernplanLoeschenAktion, tageszielAktion } from "./aktionen";
import Gespeichert, { useGespeichert } from "@/components/mitdenken/Gespeichert";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { datumKurzIn } from "../texte";
import { TEXTE } from "./texte";
import { tageListe } from "@/lib/dranbleiben-rechnen";
import { HEUTE_INTERAKTIV } from "../../heute-interaktiv-texte";

/** Tagesziel einstellen: Minuten oder Aufgaben, und wie viele */
export function ZielWahl({ art, menge }: { art: ZielArt; menge: number }) {
  const t = TEXTE[useSprache()];
  const ms = useMeldung();
  const router = useRouter();
  const [a, setA] = useState<ZielArt>(art);
  const [m, setM] = useState(menge);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const speichern = (na: ZielArt, nm: number) =>
    starten(async () => {
      const r = await tageszielAktion(na, nm);
      setMeldung(r.text);
      if (r.ok) router.refresh();
    });
  return (
    <div className="reihe" style={{ gap: 8 }}>
      <Auswahl
        className="eingabe schmal"
        aria-label={t.wieViele}
        value={m}
        disabled={laeuft}
        onChange={(e) => {
          setM(Number(e.target.value));
          speichern(a, Number(e.target.value));
        }}
      >
        {ZIEL_ARTEN[a].stufen.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </Auswahl>
      <Auswahl
        className="eingabe schmal"
        aria-label={t.zielIn}
        value={a}
        disabled={laeuft}
        onChange={(e) => {
          const na = e.target.value as ZielArt;
          const nm = ZIEL_ARTEN[na].vorgabe;
          setA(na);
          setM(nm);
          speichern(na, nm);
        }}
      >
        <option value="minuten">{t.minutenProTag}</option>
        <option value="aufgaben">{t.aufgabenProTag}</option>
      </Auswahl>
      {meldung && (
        <span className="leise klein" role="status">
          {ms(meldung)}
        </span>
      )}
    </div>
  );
}

/** Prüfung wählen → Lernplan anlegen (bzw. neu verteilen) */
export function LernplanAnlegen({ pruefungen }: { pruefungen: { id: string; text: string; hatPlan: boolean }[] }) {
  const t = TEXTE[useSprache()];
  const ms = useMeldung();
  const router = useRouter();
  const [id, setId] = useState(pruefungen.find((p) => !p.hatPlan)?.id ?? pruefungen[0].id);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const hatPlan = pruefungen.find((p) => p.id === id)?.hatPlan;
  return (
    <form
      className="reihe panel"
      style={{ gap: 10 }}
      onSubmit={(e) => {
        e.preventDefault();
        starten(async () => {
          const r = await lernplanAktion(id);
          setMeldung(r);
          if (r.ok) router.refresh();
        });
      }}
    >
      <Auswahl className="eingabe" aria-label={t.pruefungFuerPlan} value={id} onChange={(e) => setId(e.target.value)} style={{ flex: "1 1 260px" }}>
        {pruefungen.map((p) => (
          <option key={p.id} value={p.id}>
            {p.text}
          </option>
        ))}
      </Auswahl>
      <button type="submit" className="knopf klein" disabled={laeuft}>
        {laeuft ? t.plant : hatPlan ? t.neuVerteilen : t.erstellen}
      </button>
      {meldung && (
        <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {ms(meldung.text)}
        </span>
      )}
    </form>
  );
}

/** Ein Lernplan: Tage mit Themen, abhakbar */
export function LernplanAnsicht({ plan, heute, anpassen = false }: { plan: Lernplan; heute: string; anpassen?: boolean }) {
  const sprache = useSprache();
  const tx = TEXTE[sprache];
  // Schalter „plan_anpassen“: ausgelassene Tage zeigen, wohin ihre Themen gewandert sind; neue Themen kurz einfliegen lassen
  const pa = HEUTE_INTERAKTIV[sprache].plan;
  const frisch = anpassen && plan.anpassung && !plan.anpassung.gesehen;
  const datumKurz = (d: string) => datumKurzIn(d, sprache);
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [erledigt, setErledigt] = useState(() => new Set(plan.tage.filter((t) => t.erledigt).map((t) => t.datum)));
  const fertig = erledigt.size;
  // Schalter „mitdenken“: „Gespeichert ✓“ nach dem Abhaken eines Lerntags
  const gespeichert = useGespeichert();
  return (
    <section className="app-kachel" data-test="lernplan-rueckwaerts" data-pruefung={plan.pruefungRef}>
      <div className="app-kachel-kopf">
        <h2 style={{ fontSize: 19 }}>{plan.titel}</h2>
        <span className="leise klein">
          {plan.fachName} · {datumKurz(plan.datum)} · {tx.abgehakt(fertig, plan.tage.length)} <Gespeichert g={gespeichert} />
        </span>
      </div>
      <ol className="lp-liste">
        {plan.tage.map((t) => {
          const an = erledigt.has(t.datum);
          return (
            <li key={t.datum} className={`lp-tag${t.datum === heute ? " heute" : ""}${an ? " erledigt" : ""}${anpassen && t.verschobenNach?.length ? " pa-verschoben" : ""}`} data-datum={t.datum}>
              <HakenFeld
                checked={an}
                disabled={laeuft}
                aria-label={tx.abhaken(datumKurz(t.datum))}
                onChange={(e) => {
                  const neu = e.target.checked;
                  // Idee 2: kleiner Moment bei jedem Lerntag; Feier, wenn damit der ganze Plan abgehakt ist
                  if (neu) {
                    const zeile = e.currentTarget.closest("li");
                    abhakMoment(zeile);
                    feiernWennFertig(zeile, fertig + 1, plan.tage.length);
                  }
                  setErledigt((x) => {
                    const s = new Set(x);
                    if (neu) s.add(t.datum);
                    else s.delete(t.datum);
                    return s;
                  });
                  starten(async () => {
                    await gespeichert.merken(() => lernplanAbhakenAktion(plan.pruefungRef, t.datum, neu));
                  });
                }}
              />
              <span className="lp-datum">{t.datum === heute ? tx.heute : datumKurz(t.datum)}</span>
              <span className="lp-inhalt">
                {anpassen && t.verschobenNach?.length ? (
                  <span data-test="plan-verschoben">{pa.verschoben(tageListe(t.verschobenNach, heute, pa.liste))}</span>
                ) : t.punkte.length > 0 ? (
                  t.punkte.map((p) => {
                    const dazu = anpassen && t.dazu?.includes(p.id);
                    return (
                      <span key={p.id} className={dazu && frisch ? "pa-neu" : undefined} data-dazu={dazu ? "" : undefined}>
                        <Link href={p.href}>{p.titel}</Link> <span className="leise klein">({p.unter})</span>
                        {dazu && <span className="pa-dazu">{pa.dazu}</span>}
                      </span>
                    );
                  })
                ) : (
                  <span>
                    {tx.wiederholen}<Link href="/uebungen/fehlerheft">{tx.fehlerheft}</Link>{tx.oder}<Link href="/uebungen/probeschularbeit">{tx.probe}</Link>
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className="knopf geist klein warn-text"
        style={{ justifySelf: "start" }}
        disabled={laeuft}
        onClick={() => {
          if (!window.confirm(tx.loeschenFrage)) return;
          starten(async () => {
            await lernplanLoeschenAktion(plan.pruefungRef);
            router.refresh();
          });
        }}
      >
        {tx.loeschen}
      </button>
    </section>
  );
}

/** Knopf auf der Prüfungsseite: Lernplan rückwärts anlegen und hinspringen */
export function LernplanKnopf({ pruefungId }: { pruefungId: string }) {
  const t = TEXTE[useSprache()];
  const ms = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        className="knopf geist"
        disabled={laeuft}
        data-test="lernplan-knopf"
        onClick={() =>
          starten(async () => {
            const r = await lernplanAktion(pruefungId);
            if (r.ok) router.push("/uebungen/dranbleiben");
            else setMeldung(r.text);
          })
        }
      >
        {laeuft ? t.plant : t.bisDahin}
      </button>
      {meldung && (
        <span className="meldung fehler klein" role="alert">
          {ms(meldung)}
        </span>
      )}
    </>
  );
}
