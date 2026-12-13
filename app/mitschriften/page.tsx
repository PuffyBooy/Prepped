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
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import Hochladen from "./Hochladen";
import MitschriftKnoepfe from "./MitschriftKnoepfe";
import { gruppenPfad } from "@/lib/kurz-id";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumIn } from "@/app/[fach]/texte";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { searchParams: Promise<{ gruppe?: string }> };

/**
 * Mitschriften hochladen. Man sieht nur die eigenen Dateien; der Admin sieht alle unter Admin → Mitschriften.
 * Mit ?gruppe=<id>: in einer Gruppe/Klasse teilen – deren Mitglieder sehen und laden die Dateien (lib/gruppen.ts).
 */
export default async function MitschriftenSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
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
              <Link href={gruppenPfad(gruppe.g)}>← {gruppe.g.name}</Link> · {t.teilen}
            </>
          ) : (
            t.hochladenKicker
          )}
        </span>
        <h1>
          {t.mitschrift} <span className="mark">{t.hochladen}</span>
          {gruppe ? ` · ${gruppe.g.name}` : ""}
        </h1>
        <p className="lead">{t.lead}</p>
      </header>

      {(!gruppe || gruppe.rechte.beitragen) && (
        <section className="app-kachel" aria-label={t.dateienHochladen}>
          <Hochladen
            gruppe={gruppe?.g.id}
            eigenPflicht={Boolean(gruppe) && ich.rolle === "mitglied"}
            ziele={ziele}
            kurse={kurse.map((k) => ({ id: k.id, name: k.anzeige }))}
            accept={accept}
            maxMb={await maxDateiMb(ich.rolle)}
            erlaubtText={t.erlaubt ?? ERLAUBT_TEXT}
          />
        </section>
      )}

      <p className="strich-kachel mitschrift-hinweis">
        {gruppe ? t.hinweisGruppe(gruppe.g.name) : t.hinweisDeine}
        {t.hinweisLehrkraft}
        {gruppe ? "" : t.hinweisKlasse}
        {t.hinweisRest}
      </p>

      <section className="stapel">
        <h2>{gruppe ? t.dateienGruppe : t.deineDateien}</h2>
        {meine.length === 0 ? (
          <LeerZustand
            ikon="hochladen"
            titel={t.keineDateien}
            text={
              gruppe
                ? t.leerGruppe
                : t.leerDu
            }
          >
            {(!gruppe || gruppe.rechte.beitragen) && (
              <div className="leer-knoepfe">
                <label htmlFor="ms-datei" className="knopf lime klein" style={{ cursor: "pointer" }}>
                  <Ikon name="hochladen" groesse={16} />
                  {t.ersteDatei}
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
                    {m.wofuer} · {datumIn(sprache, m.erstelltAm)} · {groesseText(m.groesse)}
                    {gruppe && m.autor ? t.vonAutor(m.autor) : ""}
                  </small>
                  {m.notiz && <p>{m.notiz}</p>}
                  {m.antwort && <p className="datei-antwort">{t.lehrkraft} {m.antwort}</p>}
                </div>
                <div className="datei-status">
                  {m.status === "verarbeitet" ? (
                    <span className="abz neu">
                      <span className="haken-box" aria-hidden />
                      {t.angenommen}
                    </span>
                  ) : m.status === "abgelehnt" ? (
                    <span className="abz leise">{t.nichtUebernommen}</span>
                  ) : (
                    <span className="abz">{t.wirdGeprueft}</span>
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
