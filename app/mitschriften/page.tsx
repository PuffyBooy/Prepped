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
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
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
    <main className="seite mitschriften-seite">
      <header className="stapel" style={{ gap: 6 }}>
        <span className="kicker">
          {gruppe ? (
            <>
              <Link href={gruppenPfad(gruppe.g)}>← {gruppe.g.name}</Link> · Teilen
            </>
          ) : (
            "Hochladen"
          )}
        </span>
        <h1>
          Mitschrift <span className="mark">hochladen</span>
          {gruppe ? ` · ${gruppe.g.name}` : ""}
        </h1>
        <p className="lead">Gute Mitschrift oder Arbeitsblatt? Lad sie hoch, daraus können Lernseiten werden.</p>
      </header>

      {(!gruppe || gruppe.rechte.beitragen) && (
        <section className="app-kachel" aria-label="Dateien hochladen">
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

      <p className="strich-kachel mitschrift-hinweis">
        {gruppe ? `Die Mitglieder von ${gruppe.g.name} sehen die Datei und können sie laden. Außerdem geht sie ` : "Deine Datei geht "}an die Lehrkraft deines Kurses
        (oder an den Admin){gruppe ? "" : ", die Klasse sieht sie nicht"}. Die Lehrkraft prüft sie und baut daraus vielleicht Lernstoff. Bitte nichts Privates
        hochladen (keine Fotos von Personen, keine Namen oder Adressen).
      </p>

      <section className="stapel">
        <h2>{gruppe ? "Dateien der Gruppe" : "Deine Dateien"}</h2>
        {meine.length === 0 ? (
          <LeerZustand
            ikon="hochladen"
            titel="Noch keine Dateien"
            text={
              gruppe
                ? "Was ihr hier teilt, steht dann in dieser Liste. Sobald eine Lehrkraft daraus Lernstoff macht, bekommt die Datei einen Haken."
                : "Was du oben hochlädst, steht dann hier. Sobald deine Lehrkraft daraus Lernstoff macht, bekommt die Datei einen Haken."
            }
          >
            {(!gruppe || gruppe.rechte.beitragen) && (
              <div className="leer-knoepfe">
                <label htmlFor="ms-datei" className="knopf lime klein" style={{ cursor: "pointer" }}>
                  <Ikon name="hochladen" groesse={16} />
                  Erste Datei wählen
                </label>
              </div>
            )}
          </LeerZustand>
        ) : (
          <ul className="datei-liste">
            {meine.map((m) => (
              <li key={m.id} className={`datei-zeile${m.status === "verarbeitet" ? " erledigt" : ""}`}>
                <span className="ikon-kachel" aria-hidden>
                  <Ikon name="datei" />
                </span>
                <div className="datei-was">
                  {gruppe ? (
                    <a className="datei-name" href={`/api/mitschriften/${m.id}`} download>
                      {m.dateiname}
                    </a>
                  ) : (
                    <b className="datei-name">{m.dateiname}</b>
                  )}
                  <small className="mono">
                    {m.wofuer} · {datumKurz(m.erstelltAm)} · {groesseText(m.groesse)}
                    {gruppe && m.autor ? ` · von ${m.autor}` : ""}
                  </small>
                  {m.notiz && <p>{m.notiz}</p>}
                  {m.antwort && <p className="datei-antwort">Lehrkraft: {m.antwort}</p>}
                </div>
                <div className="datei-status">
                  {m.status === "verarbeitet" ? (
                    <span className="abz neu">
                      <span className="haken-box" aria-hidden />
                      angenommen
                    </span>
                  ) : m.status === "abgelehnt" ? (
                    <span className="abz leise">nicht übernommen</span>
                  ) : (
                    <span className="abz">wird geprüft</span>
                  )}
                  {m.status === "neu" && m.vonMir && <MitschriftKnoepfe id={m.id} admin={false} verarbeitet={false} loeschbar />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
