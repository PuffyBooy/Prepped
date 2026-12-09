"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { ZIEL_ARTEN, type ZielArt } from "@/lib/dranbleiben-rechnen";
import type { Lernplan } from "@/lib/dranbleiben";
import { datumKurz } from "@/lib/zeit";
import { HakenFeld } from "@/components/wow/Haken";
import { abhakMoment, feiernWennFertig } from "@/components/wow/feier";
import { lernplanAbhakenAktion, lernplanAktion, lernplanLoeschenAktion, tageszielAktion } from "./aktionen";
import Gespeichert, { useGespeichert } from "@/components/mitdenken/Gespeichert";

/** Tagesziel einstellen: Minuten oder Aufgaben, und wie viele */
export function ZielWahl({ art, menge }: { art: ZielArt; menge: number }) {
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
        aria-label="Wie viele"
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
        aria-label="Tagesziel in"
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
        <option value="minuten">Minuten pro Tag</option>
        <option value="aufgaben">Aufgaben pro Tag</option>
      </Auswahl>
      {meldung && (
        <span className="leise klein" role="status">
          {meldung}
        </span>
      )}
    </div>
  );
}

/** Prüfung wählen → Lernplan anlegen (bzw. neu verteilen) */
export function LernplanAnlegen({ pruefungen }: { pruefungen: { id: string; text: string; hatPlan: boolean }[] }) {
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
      <Auswahl className="eingabe" aria-label="Prüfung für den Lernplan" value={id} onChange={(e) => setId(e.target.value)} style={{ flex: "1 1 260px" }}>
        {pruefungen.map((p) => (
          <option key={p.id} value={p.id}>
            {p.text}
          </option>
        ))}
      </Auswahl>
      <button type="submit" className="knopf klein" disabled={laeuft}>
        {laeuft ? "Wird geplant …" : hatPlan ? "Neu verteilen" : "Lernplan erstellen"}
      </button>
      {meldung && (
        <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {meldung.text}
        </span>
      )}
    </form>
  );
}

/** Ein Lernplan: Tage mit Themen, abhakbar */
export function LernplanAnsicht({ plan, heute }: { plan: Lernplan; heute: string }) {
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
          {plan.fachName} · {datumKurz(plan.datum)} · {fertig}/{plan.tage.length} abgehakt <Gespeichert g={gespeichert} />
        </span>
      </div>
      <ol className="lp-liste">
        {plan.tage.map((t) => {
          const an = erledigt.has(t.datum);
          return (
            <li key={t.datum} className={`lp-tag${t.datum === heute ? " heute" : ""}${an ? " erledigt" : ""}`} data-datum={t.datum}>
              <HakenFeld
                checked={an}
                disabled={laeuft}
                aria-label={`${datumKurz(t.datum)} abhaken`}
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
              <span className="lp-datum">{t.datum === heute ? "Heute" : datumKurz(t.datum)}</span>
              <span className="lp-inhalt">
                {t.punkte.length > 0 ? (
                  t.punkte.map((p) => (
                    <span key={p.id}>
                      <Link href={p.href}>{p.titel}</Link> <span className="leise klein">({p.unter})</span>
                    </span>
                  ))
                ) : (
                  <span>
                    Wiederholen: <Link href="/uebungen/fehlerheft">Fehlerheft</Link> oder <Link href="/uebungen/probeschularbeit">Probeschularbeit</Link>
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
          if (!window.confirm("Diesen Lernplan löschen?")) return;
          starten(async () => {
            await lernplanLoeschenAktion(plan.pruefungRef);
            router.refresh();
          });
        }}
      >
        Lernplan löschen
      </button>
    </section>
  );
}

/** Knopf auf der Prüfungsseite: Lernplan rückwärts anlegen und hinspringen */
export function LernplanKnopf({ pruefungId }: { pruefungId: string }) {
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
        {laeuft ? "Wird geplant …" : "🗓 Lernplan bis dahin"}
      </button>
      {meldung && (
        <span className="meldung fehler klein" role="alert">
          {meldung}
        </span>
      )}
    </>
  );
}
