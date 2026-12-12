import type { Metadata } from "next";
import Link from "next/link";
import { ChatFristFormular, TageslimitFormular } from "../einstellungen/EinstellungenFormulare";
import KiFormular from "../einstellungen/KiFormular";
import StimmeFormular from "./StimmeFormular";
import { AUSDRUCK, STIMM_MODELLE, stimmEinstellungenLesen } from "@/lib/stimme";
import { chatAufbewahrungLesen, STANDARD_TAGESLIMIT, tageslimitLesen } from "@/lib/einstellungen";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { KI_MODELLE, tutorEinstellungenLesen } from "@/lib/tutor";
import { adminPflicht } from "@/lib/session";
import { transkriptKostenMonat } from "@/lib/transkript";
import { dollar } from "@/lib/ki-bau";
import { kiPruefungLesen } from "@/lib/ki-pruefung";
import { datumMitZeit } from "@/lib/zeit";
import Prueflauf from "./Prueflauf";
import Bedeutung from "./Bedeutung";
import { bedeutungStandLesen } from "@/lib/bedeutung";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/** Admin → System → KI: Schlüssel, Modelle, Budgets, Grenzen pro Tag */
export default async function KiSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const [limit, chatTage, ki, werte, stimme, transkript, pruefung, bedeutung] = await Promise.all([
    tageslimitLesen(),
    chatAufbewahrungLesen(),
    kiAnbieterLesen(),
    tutorEinstellungenLesen(),
    stimmEinstellungenLesen(),
    transkriptKostenMonat(),
    kiPruefungLesen(),
    bedeutungStandLesen(),
  ]);
  return (
    <div className="stapel">
      {!werte.apiKeyVorhanden && <p className="leise">{t.keinKey}</p>}
      <section className="panel stapel">
        <KiFormular werte={werte} modelle={KI_MODELLE.map((m) => ({ ...m }))} elevenKey={stimme.keyVorhanden} />
        <p className="leise klein">{t.verarbeitung(ki.name)}</p>
      </section>
      <section className="panel stapel" id="bedeutung">
        <h2>{t.bedeutungTitel}</h2>
        <p className="leise klein">{t.bedeutungHinweis}</p>
        <p className="klein" id="bedeutung-stand">
          {bedeutung.an ? <b>{t.eingeschaltet}</b> : <b>{t.ausgeschaltet}</b>}{" "}
          {bedeutung.zeit ? t.bedeutungStand(bedeutung.abschnitte ?? 0, datumMitZeit(bedeutung.zeit)) : bedeutung.an ? t.wirdAufgebaut : ""}
        </p>
        {bedeutung.fehler && (
          <p className="meldung fehler klein">
            {t.aufbauFehler} {bedeutung.fehler}
          </p>
        )}
        <Bedeutung an={bedeutung.an} />
      </section>
      <section className="panel stapel" id="prueflauf">
        <h2>{t.prueflaufTitel}</h2>
        <p className="leise klein">{t.prueflaufHinweis}</p>
        {pruefung && (
          <div className="tabelle-wrap">
            <table>
              <caption className="leise klein" style={{ textAlign: "left" }}>
                {t.letzterLauf(datumMitZeit(pruefung.zeit))}
              </caption>
              <thead>
                <tr>
                  <th>{t.spalten.pruefung}</th>
                  <th>{t.spalten.modell}</th>
                  <th>{t.spalten.ergebnis}</th>
                  <th>{t.spalten.dauer}</th>
                  <th>{t.spalten.kosten}</th>
                </tr>
              </thead>
              <tbody>
                {pruefung.faelle.map((f) => (
                  <tr key={f.name}>
                    <td>
                      {f.ok ? "✓" : "✗"} {f.name}
                    </td>
                    <td className="mono klein">{f.modell}</td>
                    <td className="klein">{f.text}</td>
                    <td className="mono">{t.sekunden(f.ms / 1000)}</td>
                    <td className="mono">{dollar(f.kostenMikro)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Prueflauf bereit={werte.apiKeyVorhanden} />
      </section>
      <section className="panel stapel" id="podcasts">
        <StimmeFormular werte={stimme} modelle={STIMM_MODELLE.map((m) => ({ id: m.id, name: t.modellNamen[m.id] ?? m.name }))} ausdruecke={Object.entries(AUSDRUCK).map(([id, x]) => ({ id, name: t.ausdruckNamen[id] ?? x.name }))} />
      </section>
      <section className="panel stapel">
        <TageslimitFormular limit={limit} standardLimit={STANDARD_TAGESLIMIT} />
        <ChatFristFormular chatTage={chatTage} />
      </section>
      <section className="panel stapel" id="transkription" aria-label={t.transkriptionLabel}>
        <h2>{t.transkriptionTitel}</h2>
        <p style={{ margin: 0 }}>
          {t.diesenMonat} <b>{dollar(transkript.kosten)}</b>
          {t.transkriptionStand(transkript.videos, transkript.minuten)}
        </p>
        <p className="klein" style={{ margin: 0 }}>
          <Link href="/admin/material">{t.transkriptionLink}</Link>
        </p>
      </section>
      <p className="klein">
        <Link href="/admin/system#ki-kosten">{t.kostenLink}</Link>
      </p>
    </div>
  );
}
