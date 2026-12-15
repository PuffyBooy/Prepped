"use client";
import { useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import { HakenFeld } from "@/components/wow/Haken";
import { abhakMoment, feiernWennFertig } from "@/components/wow/feier";
import { useSprache } from "@/components/SprachKontext";
import { nutzungEinmal, nutzungEreignis } from "@/lib/browser/nutzung";
import { TEXTE } from "./texte";

type Props = {
  fach: string;
  kicker: string[];
  titel: string;
  vorspann?: string;
  /** „Schularbeit in 9 Tagen“ o. Ä. */
  frist?: string | null;
  /** localStorage-Schlüssel der Prep-Liste dieser Seite */
  schluessel: string;
  /** Slug des Fachs (nur für die Nutzungsmessung) */
  fachSlug?: string;
};

type Punkt = { nr: number; text: string };

/**
 * Abschnitte = Überschriften der Seite (h2.bk-ueberschrift); sie bekommen ein Kästchen (data-erledigt).
 * Etappe 10: in Spickzettel und Zeitstrahl (components/ansichten/LernAnsichten.tsx) tragen sie data-abschnitt;
 * beim Umschalten kommt das Ereignis „prepped:abschnitte“ und die Liste wird neu eingelesen.
 */
function abschnitte(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(".bk-seite > h2.bk-ueberschrift, [data-abschnitt]")];
}

/**
 * Seitenkopf wie in einem Magazin (Baukasten-Seiten): Fachpunkt, Titel, Vorspann, kleine Infos – und rechts die
 * Prep-Liste dieser Seite zum Abhaken. Abgehakt wird nur auf diesem Gerät (localStorage), wie bei der Prep-Liste
 * der Prüfungen (components/PrepListe.tsx) – am Server wird kein Lernfortschritt gespeichert.
 */
export default function SeitenKopf({ fach, kicker, titel, vorspann, frist, schluessel, fachSlug }: Props) {
  const [punkte, setPunkte] = useState<Punkt[]>([]);
  const [erledigt, setErledigt] = useState<Set<number>>(new Set());
  const [minuten, setMinuten] = useState<number | null>(null);
  const [stand, setStand] = useState(0);
  const t = TEXTE[useSprache()];

  useEffect(() => {
    const neu = () => setStand((n) => n + 1);
    window.addEventListener("prepped:abschnitte", neu);
    return () => window.removeEventListener("prepped:abschnitte", neu);
  }, []);

  useEffect(() => {
    const h = abschnitte();
    const woerter = (document.querySelector(".ansichten, .bk-seite")?.textContent ?? "").split(/\s+/).length;
    let gespeichert: number[] = [];
    try {
      gespeichert = JSON.parse(localStorage.getItem(schluessel) ?? "[]") as number[];
    } catch {
      /* privater Modus: Liste startet leer */
    }
    // Nach dem ersten Rendern aus der Seite lesen (die Überschriften stehen erst dann im DOM)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPunkte(h.map((el, nr) => ({ nr, text: el.textContent ?? "" })));
    setErledigt(new Set(gespeichert));
    setMinuten(Math.max(1, Math.round(woerter / 180)));
  }, [schluessel, stand]);

  useEffect(() => {
    abschnitte().forEach((el, nr) => {
      el.id ||= `abschnitt-${nr + 1}`;
      el.toggleAttribute("data-erledigt", erledigt.has(nr));
    });
  }, [erledigt, punkte]);

  function umschalten(nr: number) {
    setErledigt((alt) => {
      const neu = new Set(alt);
      if (neu.has(nr)) neu.delete(nr);
      else neu.add(nr);
      try {
        localStorage.setItem(schluessel, JSON.stringify([...neu]));
      } catch {
        /* nicht speicherbar: gilt bis zum Neuladen */
      }
      return neu;
    });
  }

  const fertig = punkte.filter((p) => erledigt.has(p.nr)).length;
  const naechster = punkte.findIndex((p) => !erledigt.has(p.nr));
  const handyStart = naechster > 0 ? naechster - 1 : naechster === 0 ? 0 : Math.max(0, punkte.length - 3);
  const [vorTitel, nachTitel] = titel.includes(": ") ? [titel.slice(0, titel.indexOf(": ") + 1), titel.slice(titel.indexOf(": ") + 2)] : [null, titel];

  return (
    <header className={`kopfteil${punkte.length ? "" : " ohne-prep"}`}>
      <div>
        <span className="kicker">
          <span className="fach-punkt" aria-hidden />
          <b>{fach}</b>
          {kicker.map((k) => ` · ${k}`)}
        </span>
        <h1>
          {vorTitel && <>{vorTitel} </>}
          <mark>{nachTitel}</mark>
        </h1>
        {vorspann && <p className="vorspann">{vorspann}</p>}
        <div className="meta">
          {minuten && <span className="chip"><Ikon name="uhr" groesse={15} /> {t.minuten(minuten)}</span>}
          {punkte.length > 0 && <span className="chip chip-abschnitte"><Ikon name="haken" groesse={15} /> {t.abschnitte(punkte.length)}</span>}
          {frist && <span className="chip frist"><Ikon name="kalender" groesse={15} /> {frist}</span>}
        </div>
      </div>
      {punkte.length > 0 && (
        <section className="seiten-prep" aria-label={t.prepListe}>
          <div className="seiten-prep-kopf">
            <span>{t.prepListe}</span>
            <b>
              {fertig} / {punkte.length}
            </b>
          </div>
          <div className="balken" role="progressbar" aria-valuemin={0} aria-valuemax={punkte.length} aria-valuenow={fertig} aria-label={t.abgehakt}>
            <i
              style={{
                width: `${punkte.length ? (fertig / punkte.length) * 100 : 0}%`,
              }}
            />
          </div>
          <ol>
            {punkte.map((p, i) => {
              const ist = erledigt.has(p.nr);
              // am Handy nur 3 Punkte: der zuletzt abgehakte und die nächsten offenen
              const zu = i < handyStart || i > handyStart + 2;
              return (
                <li key={p.nr} className={`${ist ? "fertig" : ""}${i === naechster ? " hier" : ""}${zu ? " zu" : ""}`}>
                  <HakenFeld
                    id={`prep-abschnitt-${p.nr}`}
                    checked={ist}
                    onChange={(e) => {
                      umschalten(p.nr);
                      // Idee 2: Zeile und Kästchen an der Abschnitts-Überschrift bekommen den Moment; Feier nur beim letzten Haken
                      if (!e.currentTarget.checked) return;
                      const zeile = e.currentTarget.closest("li");
                      abhakMoment(zeile);
                      abhakMoment(abschnitte()[p.nr] ?? null);
                      feiernWennFertig(zeile, fertig + 1, punkte.length);
                      // Nutzungsmessung: ganze Seite abgehakt = Lern-Erfolg (je Seite einmal, bis neu geladen wird)
                      if (fertig + 1 === punkte.length && nutzungEinmal(`lern_erfolg:${schluessel}`)) nutzungEreignis("lern_erfolg", { art: "lernseite", fach: fachSlug });
                    }}
                  />
                  <label htmlFor={`prep-abschnitt-${p.nr}`}>{p.text}</label>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </header>
  );
}
