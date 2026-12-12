"use client";

/**
 * Knopf „In den Kalender“: erzeugt im Browser eine .ics-Datei (iCalendar, RFC 5545) mit ganztägigen Terminen und lädt
 * sie herunter – ohne Server. Uhrzeiten gibt es keine, weil die amtlichen Quellen nur das Datum nennen.
 */
export type KalenderEintrag = { datum: string; titel: string; text: string };

/** Text für iCalendar maskieren (\ ; , und Zeilenumbrüche) */
const maske = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

/** Zeilen über 75 Bytes falten (RFC 5545 3.1): Fortsetzung beginnt mit einem Leerzeichen */
function falten(zeile: string) {
  const teile: string[] = [];
  let rest = zeile;
  let max = 75;
  const enc = new TextEncoder();
  while (enc.encode(rest).length > max) {
    let n = Math.min(rest.length, max);
    while (enc.encode(rest.slice(0, n)).length > max) n--;
    teile.push(rest.slice(0, n));
    rest = rest.slice(n);
    max = 74;
  }
  teile.push(rest);
  return teile.join("\r\n ");
}

const ohneStriche = (iso: string) => iso.replace(/-/g, "");
function folgetag(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function icsText(eintraege: KalenderEintrag[], jetzt = new Date()) {
  const stempel = jetzt
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
  const zeilen = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Prepped//Matura 2027//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const e of eintraege) {
    const uid = `matura-${ohneStriche(e.datum)}-${e.titel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}@prepped.at`;
    zeilen.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${stempel}`,
      `DTSTART;VALUE=DATE:${ohneStriche(e.datum)}`,
      `DTEND;VALUE=DATE:${ohneStriche(folgetag(e.datum))}`,
      `SUMMARY:${maske(e.titel)}`,
      `DESCRIPTION:${maske(e.text)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  zeilen.push("END:VCALENDAR");
  return zeilen.map(falten).join("\r\n") + "\r\n";
}

export default function KalenderKnopf({
  eintraege,
  datei,
  text,
  klein,
  beschriftung,
}: {
  eintraege: KalenderEintrag[];
  /** Dateiname ohne .ics */
  datei: string;
  text: string;
  /** nur Symbol (in der Tabelle); text ist dann die Beschriftung für Screenreader */
  klein?: boolean;
  beschriftung?: string;
}) {
  function laden() {
    const blob = new Blob([icsText(eintraege)], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${datei}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const symbol = (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5" />
    </svg>
  );
  if (klein) {
    return (
      <button
        type="button"
        className="o-mc-ics-klein"
        onClick={laden}
        aria-label={beschriftung ?? text}
        title={beschriftung ?? text}
      >
        {symbol}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="o-knopf o-klein o-hell o-mc-ics"
      onClick={laden}
    >
      {symbol}
      {text}
    </button>
  );
}
