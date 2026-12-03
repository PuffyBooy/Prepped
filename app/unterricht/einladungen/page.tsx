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
import { datumKurz } from "@/lib/zeit";

export const metadata: Metadata = { title: "Einladungen" };

/** Lehrkräfte laden Schüler in ihre Klassen und andere Lehrkräfte ein. */
export default async function LehrkraftEinladungen() {
  const ich = await lehrkraftPflicht();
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
          ← Unterricht
        </Link>
        <h1>Einladungen</h1>
        <p className="lead">
          Schüler in deine Klassen, Lehrkräfte zu Prepped. Wer den Link öffnet, legt einen Account an und ist gleich dabei.
        </p>
      </header>
      <div id="einladen">
        <EinladungFormular klassen={[...auswahl.entries()].map(([id, name]) => ({ id, name }))} mailAn={mailAn} aktion={einladungLehrkraft} />
      </div>
      <section className="panel">
        <h2>Deine Einladungen ({meine.length})</h2>
        {meine.length === 0 ? (
          <LeerZustand
            ikon="einladungen"
            titel="Noch keine Einladung"
            text={auswahl.size ? "Erstell oben einen Link oder Code – wer ihn öffnet, ist gleich in der Klasse." : "Schüler:innen lädst du in einen Kurs ein. Leg dafür zuerst einen Kurs an."}
            knopf={auswahl.size ? { href: "#einladen", text: "Einladung erstellen" } : { href: "/unterricht/kurs-neu", text: "Kurs anlegen" }}
          />
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Für</th>
                  <th>Code</th>
                  <th>Notiz</th>
                  <th>Status</th>
                  <th className="zahl">Genutzt</th>
                  <th>Gültig bis</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {meine.map(({ e, klasseName }) => {
                  const st = einladungStatus(e, jetzt);
                  return (
                    <tr key={e.id} style={st === "gueltig" ? undefined : { opacity: 0.6 }}>
                      <td>
                        <b>{EINLADUNG_ROLLEN[e.rolle as EinladungRolle] ?? e.rolle}</b>
                        {klasseName && <span className="leise klein"> · {klasseName}</span>}
                      </td>
                      <td className="mono" style={{ whiteSpace: "nowrap" }}>
                        {e.code ? (
                          <>
                            <b>{zugangscodeAnzeige(e.code)}</b> {st === "gueltig" && <KopierKnopf text={zugangscodeAnzeige(e.code)} beschriftung="kopieren" />}
                          </>
                        ) : (
                          <span className="leise">–</span>
                        )}
                      </td>
                      <td className="klein">{e.notiz || "–"}</td>
                      <td>
                        <span className={`abz ${st === "gueltig" ? "live" : st === "abgelaufen" ? "la-gold" : "leise"}`}>{STATUS_TEXT[st]}</span>
                      </td>
                      <td className="zahl">
                        {e.nutzungen}/{e.maxNutzungen === 0 ? "∞" : e.maxNutzungen}
                      </td>
                      <td className="klein">{datumKurz(e.gueltigBis)}</td>
                      <td>
                        {st === "gueltig" && (
                          <span className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
                            <KopierKnopf text={basis + einladungPfad(e.token)} beschriftung="Link kopieren" />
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
