import Link from "next/link";
import { abhakenErlaubt, meineBlaetter } from "@/lib/abgaben";
import { kurseDesSchuelers } from "@/lib/kurse";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { abstandText, ART_KURZ, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import type { AktuellerNutzer } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";

const WOCHENTAG = new Intl.DateTimeFormat("de-AT", { weekday: "short", timeZone: "Europe/Vienna" });

/** Frist in den nächsten 7 Tagen? (eigene Funktion – Date.now darf nicht direkt im Rendern stehen) */
function bald(d: Date) {
  return d.getTime() - Date.now() < 7 * 86_400_000;
}

function wann(d: Date) {
  const tage = Math.round((d.getTime() - Date.now()) / 86_400_000);
  return tage <= 0 ? "Heute" : tage === 1 ? "Morgen" : WOCHENTAG.format(d);
}

/** Schmale Zeile über dem Tutor: nächste Fristen und Prüfungen, die neueste Mitteilung. Mehr braucht die Startseite nicht. */
export default async function StartLeiste({ ich }: { ich: AktuellerNutzer }) {
  const optionen = await inhaltOptionen(ich);
  const schueler = ich.rolle === "mitglied";
  const [pruefungen, blaetter, kurse] = await Promise.all([
    pruefungenLesen(optionen),
    schueler ? meineBlaetter(ich.id) : Promise.resolve([]),
    schueler ? kurseDesSchuelers(ich.id) : Promise.resolve([]),
  ]);
  const mitteilung = schueler ? (await mitteilungenLesen(kurse.map((k) => k.id), 7))[0] : undefined;
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const fristen = blaetter
    .filter((b) => b.blatt.frist && !b.stand.erfuellt && abhakenErlaubt(b.blatt) && bald(b.blatt.frist))
    .sort((a, b) => a.blatt.frist!.getTime() - b.blatt.frist!.getTime())
    .slice(0, 2);
  const kommend = aufteilen(pruefungen).kommend.slice(0, 3);
  if (!fristen.length && !kommend.length && !mitteilung) return null;

  return (
    <div className="start-leiste" aria-label="Als Nächstes">
      {fristen.map((b) => (
        <Link key={`b${b.blatt.id}`} href={`/abgaben/${b.blatt.id}`} className="start-chip">
          <b>{wann(b.blatt.frist!)}</b> · {b.blatt.titel}
        </Link>
      ))}
      {kommend.map((p, i) => (
        <Link key={p.id} href={`/pruefungen/${p.id}`} className={`start-chip${i === 0 ? " lime" : ""}`}>
          <b>{abstandText(p.datum)}</b> · {p.titel || ART_KURZ[p.art]} {p.fachName}
        </Link>
      ))}
      {mitteilung && (
        <Link href="/postfach?art=mitteilung" className="start-chip mitteilung-chip">
          📣 <b>{kursName.get(mitteilung.kursId) ?? "Kurs"}:</b> {mitteilung.text}
        </Link>
      )}
    </div>
  );
}
