import type { Metadata } from "next";
import Link from "next/link";
import { meineGruppen, ROLLEN_TEXT } from "@/lib/gruppen";
import { gruppenPfad } from "@/lib/kurz-id";
import { meineAnfragen } from "@/lib/gruppen-anfrage";
import { schalterAn } from "@/lib/schalter";
import { datumKurz } from "@/lib/zeit";
import { AnfrageKnoepfe } from "./NameEinladen";
import { istLehrkraft, nutzerPflicht } from "@/lib/session";
import Ikon, { type IkonName } from "@/components/Ikon";
import Info from "@/components/Info";
import SeitenHinweis from "@/components/SeitenHinweis";
import { CodeEinloesen, NeueGruppe } from "./Teile";

export const metadata: Metadata = { title: "Gruppen" };

/** „Was ist was?“ unter den beiden Karten (nur ohne Gruppe) */
const BEGRIFFE: { ikon: IkonName; titel: string; text: string }[] = [
  { ikon: "personen", titel: "Gruppe", text: "Ihr lernt zusammen – Freund:innen, Lerngruppe, Projekt. Gründen kann jede:r." },
  { ikon: "schule", titel: "Klasse", text: "Deine echte Schulklasse. Die Lehrkraft legt sie an, du kommst per Code rein." },
  { ikon: "kurse", titel: "Kurs", text: "Ein Fach deiner Klasse, z. B. Mathe 5B – mit Stoff und Abgaben von der Lehrkraft." },
];

/**
 * Meine Gruppen und Klassen, dazu „Neue Gruppe“ und „Code einlösen“.
 * Ohne Gruppe stehen „Gruppe gründen“ und „Mit Code beitreten“ als große Karten ganz oben, darunter „Was ist was?“;
 * mit Gruppen kommt zuerst die Liste, die beiden Wege stehen klein daneben und unten als Formulare.
 */
export default async function GruppenSeite() {
  const ich = await nutzerPflicht();
  const alle = await meineGruppen(ich.id);
  const gruppen = alle.filter((g) => g.art === "gruppe");
  const klassen = alle.filter((g) => g.art === "klasse");
  const leer = gruppen.length === 0;
  // Etappe 8: Einladungen per Benutzername an mich (Schalter „gruppe_einladen_name“, lib/gruppen-anfrage.ts)
  const anfragen = (await schalterAn("gruppe_einladen_name", ich)) ? await meineAnfragen(ich) : [];

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Gruppen</h1>
        <p className="lead">Gemeinsam lernen: Prüfungstermine, Stoff und Dateien an einem Ort.</p>
      </header>

      <SeitenHinweis id="gruppen">In einer Gruppe seht ihr gemeinsam eure Prüfungstermine, teilt Mitschriften und macht Lernstoff daraus.</SeitenHinweis>

      {anfragen.length > 0 && (
        <section className="stapel" id="anfragen" data-test="anfragen">
          <h2>Einladungen</h2>
          <ul className="stapel" style={{ gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
            {anfragen.map((a) => (
              <li key={a.id} className="panel reihe" style={{ justifyContent: "space-between" }} data-anfrage={a.id}>
                <span>
                  <b>{a.gruppe}</b>
                  <span className="leise klein">
                    {" "}
                    · {a.von ? `@${a.von} hat dich eingeladen` : "Einladung"} · {datumKurz(a.erstelltAm)}
                  </span>
                </span>
                <AnfrageKnoepfe id={a.id} gruppe={a.gruppe} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {leer ? (
        <div className="gruppen-start" data-test="gruppen-start">
          <NeueGruppe gross />
          <CodeEinloesen gross />
        </div>
      ) : (
        <section className="stapel">
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h2>Meine Gruppen</h2>
            <div className="reihe" style={{ gap: 6 }}>
              <Link href="/gruppen/neu" className="knopf klein">
                + Gruppe gründen
              </Link>
              <Link href="/gruppen/beitreten" className="knopf geist klein">
                Mit Code beitreten
              </Link>
            </div>
          </div>
          <ul className="klassen-liste" data-test="gruppen-liste">
            {gruppen.map((g) => (
              <li key={g.id}>
                <Link href={gruppenPfad(g)} className="panel klassen-karte">
                  <b>{g.name}</b>
                  <span className="leise klein">
                    {g.mitglieder} {g.mitglieder === 1 ? "Mitglied" : "Mitglieder"} · {ROLLEN_TEXT[g.rolle] ?? g.rolle}
                    {g.schuljahr ? ` · ${g.schuljahr}` : ""}
                  </span>
                  {g.verknuepftMit && <span className="leise klein">verknüpft mit {g.verknuepftMit}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {klassen.length > 0 && (
        <section className="stapel" id="klassen">
          <h2>
            Meine Klassen
            <Info titel="Was ist eine Klasse?">Deine echte Schulklasse. Die legt deine Lehrkraft an – Kurse wie „Mathe 9a“ hängen daran.</Info>
          </h2>
          <ul className="klassen-liste" data-test="klassen-liste">
            {klassen.map((k) => (
              <li key={k.id}>
                <Link href={gruppenPfad(k)} className="panel klassen-karte">
                  <b>{k.name}</b>
                  <span className="leise klein">
                    Klasse{k.schuljahr ? ` · ${k.schuljahr}` : ""}
                    {k.rolle === "lehrkraft" ? " · du unterrichtest" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {istLehrkraft(ich) && (
            <p className="leise klein">
              Klassen verwaltest du wie gewohnt unter <Link href="/unterricht">Unterricht</Link>.
            </p>
          )}
        </section>
      )}

      {leer ? (
        <section className="stapel" id="was-ist-was" aria-labelledby="was-ist-was-titel">
          <h2 id="was-ist-was-titel">Gruppe, Klasse, Kurs – was ist was?</h2>
          <ul className="begriff-raster">
            {BEGRIFFE.map((b) => (
              <li key={b.titel} className="panel begriff">
                <span className="ikon-kachel" aria-hidden>
                  <Ikon name={b.ikon} />
                </span>
                <span>
                  <b>{b.titel}</b>
                  <span className="leise klein">{b.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="formular-raster">
          <NeueGruppe />
          <CodeEinloesen />
        </div>
      )}
    </main>
  );
}
