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

export const metadata = { title: "KI" };

/** Admin → System → KI: Schlüssel, Modelle, Budgets, Grenzen pro Tag */
export default async function KiSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [limit, chatTage, ki, werte, stimme, transkript] = await Promise.all([tageslimitLesen(), chatAufbewahrungLesen(), kiAnbieterLesen(), tutorEinstellungenLesen(), stimmEinstellungenLesen(), transkriptKostenMonat()]);
  return (
    <div className="stapel">
      <p className={`status-punkt ${werte.apiKeyVorhanden ? "ok" : "fehlt"}`}>
        <span aria-hidden>{werte.apiKeyVorhanden ? "✓" : "!"}</span> {werte.apiKeyVorhanden ? "KI ist an" : "KI ist aus: es fehlt der API-Key"}
      </p>
      <section className="panel stapel">
        <KiFormular werte={werte} modelle={KI_MODELLE.map((m) => ({ ...m }))} />
        <p className="leise klein">Verarbeitung: {ki.name}.</p>
      </section>
      <section className="panel stapel" id="podcasts">
        <StimmeFormular werte={stimme} modelle={STIMM_MODELLE.map((m) => ({ id: m.id, name: m.name }))} ausdruecke={Object.entries(AUSDRUCK).map(([id, x]) => ({ id, name: x.name }))} />
      </section>
      <section className="panel stapel">
        <TageslimitFormular limit={limit} standardLimit={STANDARD_TAGESLIMIT} />
        <ChatFristFormular chatTage={chatTage} />
      </section>
      <section className="panel stapel" id="transkription" aria-label="Transkription">
        <h2>Videos transkribieren</h2>
        <p style={{ margin: 0 }}>
          Diesen Monat: <b>{dollar(transkript.kosten)}</b> für {transkript.videos} {transkript.videos === 1 ? "Video" : "Videos"} ({transkript.minuten} Minuten Ton). Läuft über
          ElevenLabs mit dem Key oben.
        </p>
        <p className="klein" style={{ margin: 0 }}>
          <Link href="/admin/material">Ein/aus, Sprache und Video-Grenze: Material & Videos →</Link>
        </p>
      </section>
      <p className="klein">
        <Link href="/admin/system#ki-kosten">Was die KI bisher gekostet hat →</Link>
      </p>
    </div>
  );
}
