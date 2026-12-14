import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import EinladungFormular from "@/app/admin/einladungen/EinladungFormular";
import KopierKnopf from "@/app/admin/einladungen/KopierKnopf";
import { einladungLehrkraft } from "../kurs-aktionen";
import Widerrufen from "./Widerrufen";
import LeerZustand from "@/components/LeerZustand";
import { db } from "@/lib/db";
import { einladung, klasse } from "@/lib/db/schema";
import { EINLADUNG_ROLLEN, type EinladungRolle, zugangscodeAnzeige, einladungPfad, einladungStatus, STATUS_TEXT } from "@/lib/einladungen";
import { klassenDerLehrkraft } from "@/lib/klassen";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { mailBereit, seitenUrl } from "@/lib/mail";
import { lehrkraftPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";
import { tagText } from "../sprachtexte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta };
}

/** Lehrkräfte laden Schüler in ihre Klassen ein (Lehrkräfte einladen nur der Admin, app/unterricht/kurs-aktionen.ts). */
export default async function LehrkraftEinladungen() {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const [klassen, kurse, mailAn, basis, meine] = await Promise.all([
    klassenDerLehrkraft(ich),
    kurseDerLehrkraft(ich),
    mailBereit(),
    seitenUrl(),
    db
      .select({ e: einladung, klasseName: klasse.name })
      .from(einladung)
      .leftJoin(klasse, eq(klasse.id, einladung.klasseId))
      .where(eq(einladung.erstelltVon, ich.id))
      .orderBy(desc(einladung.erstelltAm)),
  ]);
  // eigene Klassen und Klassen der eigenen Kurse
  const auswahl = new Map<number, string>();
  for (const k of klassen) auswahl.set(k.id, k.name);
  for (const ku of kurse) for (const k of ku.klassen) auswahl.set(k.id, k.name);
  const jetzt = new Date();

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {t.zurueck}
        </Link>
        <h1>{t.titel}</h1>
        <p className="lead">
          {t.lead}
        </p>
      </header>
      <div id="einladen">
        <EinladungFormular klassen={[...auswahl.entries()].map(([id, name]) => ({ id, name }))} mailAn={mailAn} aktion={einladungLehrkraft} nurSchueler={ich.rolle !== "admin"} />
      </div>
      <section className="panel">
        <h2>{t.deine(meine.length)}</h2>
        {meine.length === 0 ? (
          <LeerZustand
            ikon="einladungen"
            titel={t.leerTitel}
            text={auswahl.size ? t.leerMitKlasse : t.leerOhneKlasse}
            knopf={auswahl.size ? { href: "#einladen", text: t.erstellen } : { href: "/unterricht/kurs-neu", text: t.kursAnlegen }}
          />
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.fuer}</th>
                  <th>{t.code}</th>
                  <th>{t.notiz}</th>
                  <th>{t.status}</th>
                  <th className="zahl">{t.genutzt}</th>
                  <th>{t.gueltigBis}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {meine.map(({ e, klasseName }) => {
                  const st = einladungStatus(e, jetzt);
                  return (
                    <tr key={e.id} style={st === "gueltig" ? undefined : { opacity: 0.6 }}>
                      <td>
                        <b>{t.rollen?.[e.rolle] ?? EINLADUNG_ROLLEN[e.rolle as EinladungRolle] ?? e.rolle}</b>
                        {klasseName && <span className="leise klein"> · {klasseName}</span>}
                      </td>
                      <td className="mono" style={{ whiteSpace: "nowrap" }}>
                        {e.code ? (
                          <>
                            <b>{zugangscodeAnzeige(e.code)}</b> {st === "gueltig" && <KopierKnopf text={zugangscodeAnzeige(e.code)} beschriftung={t.kopieren} />}
                          </>
                        ) : (
                          <span className="leise">–</span>
                        )}
                      </td>
                      <td className="klein">{e.notiz || "–"}</td>
                      <td>
                        <span className={`abz ${st === "gueltig" ? "live" : st === "abgelaufen" ? "la-gold" : "leise"}`}>{t.statusText?.[st] ?? STATUS_TEXT[st]}</span>
                      </td>
                      <td className="zahl">
                        {e.nutzungen}/{e.maxNutzungen === 0 ? "∞" : e.maxNutzungen}
                      </td>
                      <td className="klein">{tagText(e.gueltigBis, sprache)}</td>
                      <td>
                        {st === "gueltig" && (
                          <span className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
                            <KopierKnopf text={basis + einladungPfad(e.token)} beschriftung={t.linkKopieren} />
                            <Widerrufen id={e.id} />
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
