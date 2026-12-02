import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { idAusText } from "@/lib/eingaben";
import { gruppeMitRechten } from "@/lib/gruppen";
import { fachNamen } from "@/lib/inhalte";
import { kurseDerLehrkraft, kurseDesSchuelers } from "@/lib/kurse";
import { ERLAUBT, ERLAUBT_TEXT, groesseText, mitschriftenLesen } from "@/lib/mitschriften";
import { maxDateiMb } from "@/lib/material-einstellungen";
import { nutzerPflicht } from "@/lib/session";
import { wunschZiele } from "@/lib/wuensche";
import { datumKurz } from "@/lib/zeit";
import Hochladen from "./Hochladen";
import MitschriftKnoepfe from "./MitschriftKnoepfe";
import { gruppenPfad } from "@/lib/kurz-id";

export const metadata: Metadata = { title: "Mitschrift hochladen" };

type Props = { searchParams: Promise<{ gruppe?: string }> };

/**
 * Mitschriften hochladen. Man sieht nur die eigenen Dateien; der Admin sieht alle unter Admin → Mitschriften.
 * Mit ?gruppe=<id>: in einer Gruppe/Klasse teilen – deren Mitglieder sehen und laden die Dateien (lib/gruppen.ts).
 */
export default async function MitschriftenSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const gruppeRoh = (await searchParams).gruppe;
  const gruppe = gruppeRoh ? await gruppeMitRechten(ich, idAusText(gruppeRoh) ?? 0) : null;
  if (gruppeRoh && !gruppe) notFound();
  const namen = await fachNamen();
  const [ziele, meine, kurse] = await Promise.all([
    wunschZiele(ich.rolle === "admin"),
    gruppe ? mitschriftenLesen(ich.id, { klasseId: gruppe.g.id }) : mitschriftenLesen(ich.id, { nurVon: ich.id }),
    ich.rolle === "mitglied" ? kurseDesSchuelers(ich.id, namen) : kurseDerLehrkraft(ich, namen),
  ]);
  const accept = Object.keys(ERLAUBT)
    .map((e) => "." + e)
    .join(",");

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        {gruppe && (
          <Link href={gruppenPfad(gruppe.g)} className="knopf geist klein" style={{ justifySelf: "start" }}>
            ← {gruppe.g.name}
          </Link>
        )}
        <h1>Mitschrift hochladen{gruppe ? ` · ${gruppe.g.name}` : ""}</h1>
        <p className="lead">Gute Mitschrift oder Arbeitsblatt? Lad sie hoch – daraus können Lernseiten werden.</p>
        <p className="hinweis">
          {gruppe ? `Die Mitglieder von ${gruppe.g.name} sehen die Datei und können sie laden. Außerdem geht sie ` : "Deine Datei geht "}an die Lehrkraft deines
          Kurses (oder an den Admin){gruppe ? "" : ", die Klasse sieht sie nicht"}. Die Lehrkraft prüft sie und baut daraus vielleicht Lernstoff. Bitte nichts
          Privates hochladen (keine Fotos von Personen, keine Namen oder Adressen).
        </p>
      </header>

      {(!gruppe || gruppe.rechte.beitragen) && (
        <section className="panel">
          <Hochladen
            gruppe={gruppe?.g.id}
            ziele={ziele}
            kurse={kurse.map((k) => ({ id: k.id, name: k.anzeige }))}
            accept={accept}
            maxMb={await maxDateiMb(ich.rolle)}
            erlaubtText={ERLAUBT_TEXT}
          />
        </section>
      )}

      <section className="stapel">
        <h2>{gruppe ? "Dateien der Gruppe" : "Deine Dateien"}</h2>
        {meine.length === 0 ? (
          <p className="leise">Noch nichts hochgeladen.</p>
        ) : (
          <ul className="wunsch-liste">
            {meine.map((m) => (
              <li key={m.id} className={`wunsch${m.status === "verarbeitet" ? " erledigt" : ""}`}>
                <div className="wunsch-kopf">
                  {m.status === "verarbeitet" ? (
                    <span className="abzeichen gruen">✓ angenommen</span>
                  ) : m.status === "abgelehnt" ? (
                    <span className="abzeichen grau">nicht übernommen</span>
                  ) : (
                    <span className="abzeichen">wird geprüft</span>
                  )}
                  <span className="abzeichen grau">{m.wofuer}</span>
                  <span className="leise klein mono">
                    {datumKurz(m.erstelltAm)} · {groesseText(m.groesse)}
                  </span>
                </div>
                {gruppe ? (
                  <a className="wunsch-text mono" href={`/api/mitschriften/${m.id}`} download>
                    {m.dateiname}
                  </a>
                ) : (
                  <p className="wunsch-text mono">{m.dateiname}</p>
                )}
                {gruppe && m.autor && <p className="leise klein">von {m.autor}</p>}
                {m.notiz && <p className="wunsch-antwort">{m.notiz}</p>}
                {m.antwort && <p className="wunsch-antwort">💬 Lehrkraft: {m.antwort}</p>}
                {m.status === "neu" && m.vonMir && <MitschriftKnoepfe id={m.id} admin={false} verarbeitet={false} loeschbar />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
