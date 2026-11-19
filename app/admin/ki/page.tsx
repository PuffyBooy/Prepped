import Link from "next/link";
import { ChatFristFormular, TageslimitFormular } from "../einstellungen/EinstellungenFormulare";
import KiFormular from "../einstellungen/KiFormular";
import StimmeFormular from "./StimmeFormular";
import { AUSDRUCK, STIMM_MODELLE, stimmEinstellungenLesen } from "@/lib/stimme";
import { chatAufbewahrungLesen, STANDARD_TAGESLIMIT, tageslimitLesen } from "@/lib/einstellungen";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { KI_MODELLE, tutorEinstellungenLesen } from "@/lib/tutor";
import { adminPflicht } from "@/lib/session";

export const metadata = { title: "KI" };

/** Admin → System → KI: Schlüssel, Modelle, Budgets, Grenzen pro Tag */
export default async function KiSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [limit, chatTage, ki, werte, stimme] = await Promise.all([tageslimitLesen(), chatAufbewahrungLesen(), kiAnbieterLesen(), tutorEinstellungenLesen(), stimmEinstellungenLesen()]);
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
      <p className="klein">
        <Link href="/admin/system#ki-kosten">Was die KI bisher gekostet hat →</Link>
      </p>
    </div>
  );
}
