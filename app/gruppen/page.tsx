import type { Metadata } from "next";
import Link from "next/link";
import { meineGruppen } from "@/lib/gruppen";
import { gruppenPfad } from "@/lib/kurz-id";
import { meineAnfragen } from "@/lib/gruppen-anfrage";
import { schalterAn } from "@/lib/schalter";
import { spracheAktuell } from "@/lib/sprache-server";
import { AnfrageKnoepfe } from "./NameEinladen";
import { Blockieren, Melden } from "@/components/MeldenBlockieren";
import { istLehrkraft, nutzerPflicht } from "@/lib/session";
import Ikon, { type IkonName } from "@/components/Ikon";
import Info from "@/components/Info";
import SeitenHinweis from "@/components/SeitenHinweis";
import { CodeEinloesen, NeueGruppe } from "./Teile";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].liste.meta };
}

/**
 * Meine Gruppen und Klassen, dazu „Neue Gruppe“ und „Code einlösen“.
 * Ohne Gruppe stehen „Gruppe gründen“ und „Mit Code beitreten“ als große Karten ganz oben, darunter „Was ist was?“;
 * mit Gruppen kommt zuerst die Liste, die beiden Wege stehen klein daneben und unten als Formulare.
 */
export default async function GruppenSeite() {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  const l = t.liste;
  /** „Was ist was?“ unter den beiden Karten (nur ohne Gruppe) */
  const BEGRIFFE: { ikon: IkonName; titel: string; text: string }[] = l.begriffe;
  const alle = await meineGruppen(ich.id);
  const gruppen = alle.filter((g) => g.art === "gruppe");
  const klassen = alle.filter((g) => g.art === "klasse");
  const leer = gruppen.length === 0;
  // Etappe 8: Einladungen per Benutzername an mich (Schalter „gruppe_einladen_name“, lib/gruppen-anfrage.ts)
  const anfragen = (await schalterAn("gruppe_einladen_name", ich)) ? await meineAnfragen(ich) : [];
  // Kinderschutz (Schalter „melden“): Einladungen melden
  const meldenAn = anfragen.length > 0 && !ich.demo && !ich.ansichtVon && (await schalterAn("melden", ich));

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>{l.titel}</h1>
        <p className="lead">{l.lead}</p>
      </header>

      <SeitenHinweis id="gruppen">{l.hinweis}</SeitenHinweis>

      {anfragen.length > 0 && (
        <section className="stapel" id="anfragen" data-test="anfragen">
          <h2>{l.einladungen}</h2>
          <ul className="stapel" style={{ gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
            {anfragen.map((a) => (
              <li key={a.id} className="panel reihe" style={{ justifyContent: "space-between" }} data-anfrage={a.id}>
                <span>
                  <b>{a.gruppe}</b>
                  <span className="leise klein">
                    {" "}
                    · {a.von ? l.eingeladenVon(a.von) : l.einladung} · {t.datum(a.erstelltAm)}
                  </span>
                </span>
                <span className="reihe" style={{ gap: 6 }}>
                  <AnfrageKnoepfe id={a.id} gruppe={a.gruppe} />
                  {meldenAn && <Melden art="einladung" ziel={a.id} />}
                  {meldenAn && a.vonId && <Blockieren userId={a.vonId} name={a.von ? `@${a.von}` : "?"} blockiert={false} />}
                </span>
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
            <h2>{l.meineGruppen}</h2>
            <div className="reihe" style={{ gap: 6 }}>
              <Link href="/gruppen/neu" className="knopf klein">
                {l.gruenden}
              </Link>
              <Link href="/gruppen/beitreten" className="knopf geist klein">
                {l.mitCode}
              </Link>
            </div>
          </div>
          <ul className="klassen-liste" data-test="gruppen-liste">
            {gruppen.map((g) => (
              <li key={g.id}>
                <Link href={gruppenPfad(g)} className="panel klassen-karte">
                  <b>{g.name}</b>
                  <span className="leise klein">
                    {l.mitglieder(g.mitglieder)} · {t.rolle(g.rolle)}
                    {g.schuljahr ? ` · ${g.schuljahr}` : ""}
                  </span>
                  {g.verknuepftMit && <span className="leise klein">{l.verknuepftMit(g.verknuepftMit)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {klassen.length > 0 && (
        <section className="stapel" id="klassen">
          <h2>
            {l.meineKlassen}
            <Info titel={l.klasseInfoTitel}>{l.klasseInfo}</Info>
          </h2>
          <ul className="klassen-liste" data-test="klassen-liste">
            {klassen.map((k) => (
              <li key={k.id}>
                <Link href={gruppenPfad(k)} className="panel klassen-karte">
                  <b>{k.name}</b>
                  <span className="leise klein">
                    {l.klasse}
                    {k.schuljahr ? ` · ${k.schuljahr}` : ""}
                    {k.rolle === "lehrkraft" ? l.duUnterrichtest : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {istLehrkraft(ich) && (
            <p className="leise klein">
              {l.verwalten[0]}
              <Link href="/unterricht">{l.verwalten[1]}</Link>
              {l.verwalten[2]}
            </p>
          )}
        </section>
      )}

      {leer ? (
        <section className="stapel" id="was-ist-was" aria-labelledby="was-ist-was-titel">
          <h2 id="was-ist-was-titel">{l.wasIstWas}</h2>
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
