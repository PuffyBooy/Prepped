"use client";

import { useSyncExternalStore } from "react";

/**
 * Großer Countdown auf /ratgeber/matura-countdown. Der Server rendert schon die richtige Tageszahl (heute = Datum in Wien
 * beim Abruf), damit Suchmaschinen sie im HTML sehen. Im Browser rechnet der Baustein jede Minute neu – bleibt die Seite
 * über Mitternacht offen, springt die Zahl weiter. Ohne JavaScript bleibt einfach die Zahl vom Server stehen.
 *
 * reihe: alle Prüfungen des Jahrgangs nach Datum (Haupttermin, Kompensation, Herbst), siehe lib/ratgeber/matura-termine.ts
 */
export type CountdownPunkt = {
  datum: string;
  fach: string;
  termin: string;
  datumText: string;
};

function heuteWien() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });
}

function abonnieren(neu: () => void) {
  const t = setInterval(neu, 60_000);
  document.addEventListener("visibilitychange", neu);
  return () => {
    clearInterval(t);
    document.removeEventListener("visibilitychange", neu);
  };
}

const tageBis = (datum: string, heute: string) =>
  Math.round(
    (Date.parse(`${datum}T00:00:00Z`) - Date.parse(`${heute}T00:00:00Z`)) /
      86_400_000,
  );

export default function Countdown({
  reihe,
  serverHeute,
}: {
  reihe: CountdownPunkt[];
  serverHeute: string;
}) {
  const heute = useSyncExternalStore(abonnieren, heuteWien, () => serverHeute);
  const i = reihe.findIndex((p) => tageBis(p.datum, heute) >= 0);

  if (i < 0) {
    return (
      <div className="o-mc-countdown o-mc-vorbei" role="status">
        <span className="o-mc-gross">Matura 2027 vorbei</span>
        <p>
          Alle amtlichen Termine 2027 sind vorbei. Die Termine für 2028 stehen
          auf matura.gv.at.
        </p>
      </div>
    );
  }

  const ziel = reihe[i];
  const tage = tageBis(ziel.datum, heute);
  const was =
    i === 0
      ? "bis zur ersten Klausur"
      : ziel.fach.startsWith("Mündliche")
        ? "bis zur Kompensationsprüfung"
        : "bis zur nächsten Klausur";
  return (
    <div
      className="o-mc-countdown"
      role="timer"
      aria-live="off"
      data-ziel={ziel.datum}
      data-tage={tage}
    >
      {tage === 0 ? (
        <span className="o-mc-gross">Heute</span>
      ) : (
        <span className="o-mc-gross">
          <span className="o-mc-zahl">{tage}</span>{" "}
          {tage === 1 ? "Tag" : "Tage"}
        </span>
      )}
      <p>
        {tage === 0 ? "ist " : `${was}: `}
        <strong>{ziel.fach}</strong> am {ziel.datumText}{" "}
        <span className="o-mc-leise">({ziel.termin})</span>
      </p>
    </div>
  );
}
