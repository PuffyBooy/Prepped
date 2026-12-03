import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SchalterBeta from "@/components/SchalterBeta";
import StoffBauKarten from "@/components/StoffBauKarten";
import { HochladenFormular } from "@/components/StoffHochladen";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { kiSperrGrund } from "@/lib/eltern";
import { gruppeAusLink } from "@/lib/gruppen-link";
import { gruppenPfad } from "@/lib/kurz-id";
import { uploadSperre } from "@/lib/kostenbremse";
import { MATERIAL_TYPEN, maxDateiMb } from "@/lib/material";
import { schuelerUploadAn } from "@/lib/schueler-upload";
import { nutzerPflicht } from "@/lib/session";
import { stapelAnzeige, stoffBauListe } from "@/lib/stoff-bau";
import { gruppeStapelChatAktion, gruppeStapelEntscheidenAktion, gruppeStapelStartenAktion, gruppeStapelThemaAktion } from "./aktionen";

export const metadata: Metadata = { title: "Unterlagen hochladen" };

/** In Gruppen: alles wie beim Material, aber keine Videos */
const ACCEPT = Object.entries(MATERIAL_TYPEN)
  .filter(([, t]) => t.art !== "video")
  .map(([e]) => "." + e)
  .join(",");

type Props = { params: Promise<{ id: string }> };

/**
 * Etappe 4: Schüler-Upload in einer Gruppe (Schalter „schueler_upload“, Recht „beitragen“). Derselbe Ablauf wie bei
 * Lehrkräften (components/StoffHochladen, components/StoffBauKarten): hochladen → Vorprüfung → Klär-Chat mit der KI →
 * „Jetzt bauen“ → Entwurf ansehen → „Für die Gruppe freigeben“. Ohne Fach, Stufe und Kurs; die Themen gehören der Gruppe.
 * Grenzen laut Plan der Person, die hochlädt (lib/stoff-bau.ts stapelGrenzen). Unten nur die eigenen Stapel dieser Gruppe.
 */
export default async function GruppeHochladenSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const z = await gruppeAusLink(ich, (await params).id, "/hochladen");
  if (z.g.art !== "gruppe" || !z.rechte.beitragen || !(await schuelerUploadAn(ich))) notFound();
  const { g } = z;
  const [liste, grenzen, maxMb, eltern, einwilligung, sperre] = await Promise.all([
    stoffBauListe(ich.id, { klasseId: g.id }),
    stapelAnzeige(ich),
    maxDateiMb(ich.rolle),
    kiSperrGrund(ich),
    schuelerKiEinwilligungGrund(ich),
    uploadSperre(ich),
  ]);
  // Eltern-Zustimmung fehlt (lib/eltern.ts), KI-Einwilligung fehlt (lib/einwilligung.ts – die Dateien gehen an die KI)
  // oder Kostenbremse: gar nicht erst hochladen lassen, den Grund zeigen. Die Upload-Adressen prüfen dasselbe.
  // Stapel pro Monat voll: das Formular zeigt die freundliche Meldung selbst (grenzen).
  const gesperrt = eltern ?? einwilligung ?? sperre;

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href={gruppenPfad(g)} className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← {g.name}
        </Link>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="tag">Gruppe</span>
          <SchalterBeta schalter="schueler_upload" />
        </div>
        <h1>Unterlagen hochladen</h1>
        <p className="lead">
          Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch. Die KI macht daraus Lernseite, Lernkarten und – mit Plus – Übungen und Probetest für eure Gruppe.
          Vorher sagt sie dir, was sie sieht, und fragt nach. Erst wenn du ein Thema freigibst, sehen es die anderen in der Gruppe.
        </p>
      </header>

      <section className="panel stapel klein" id="hinweis-upload" style={{ gap: 6 }}>
        <b>Bevor du hochlädst</b>
        <ul className="einfach-liste">
          <li>Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).</li>
          <li>Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.</li>
          <li>Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird der Stapel nicht gebaut.</li>
          <li>Die Lernseiten erstellt eine KI. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen.</li>
        </ul>
      </section>

      {gesperrt && (
        <p className="meldung fehler" data-test="upload-gesperrt">
          {gesperrt}
          {!eltern && einwilligung && (
            <>
              {" "}
              <Link href="/tutor">Zum Tutor</Link>
            </>
          )}
        </p>
      )}

      <HochladenFormular
        faecher={[]}
        pruefungen={[]}
        accept={ACCEPT}
        maxMb={maxMb}
        aus={Boolean(gesperrt)}
        starten={gruppeStapelStartenAktion.bind(null, g.id)}
        grenzen={grenzen}
        gruppeId={g.id}
      />
      <StoffBauKarten
        gruppe
        seitenLink={`${gruppenPfad(g)}/hochladen/vorschau/`}
        nochmalPlus={{ frei: grenzen.nochmal, titel: grenzen.plus.nochmal ? grenzen.plusTitel : null }}
        liste={liste}
        themaAktion={gruppeStapelThemaAktion.bind(null, g.id)}
        entscheiden={gruppeStapelEntscheidenAktion.bind(null, g.id)}
        chatAktion={gruppeStapelChatAktion.bind(null, g.id)}
      />
    </main>
  );
}
