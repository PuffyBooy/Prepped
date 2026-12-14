import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AlterFenster from "@/components/AlterFenster";
import SchalterBeta from "@/components/SchalterBeta";
import StoffBauKarten from "@/components/StoffBauKarten";
import { HochladenFormular } from "@/components/StoffHochladen";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { elternAnzeige, kiSperreStreng } from "@/lib/eltern";
import { gruppeAusLink } from "@/lib/gruppen-link";
import { gruppenPfad } from "@/lib/kurz-id";
import { uploadSperre } from "@/lib/kostenbremse";
import { MATERIAL_TYPEN, maxDateiMb } from "@/lib/material";
import { schuelerUploadAn } from "@/lib/schueler-upload";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { stapelAnzeige, stoffBauListe } from "@/lib/stoff-bau";
import { gruppeStapelChatAktion, gruppeStapelEntscheidenAktion, gruppeStapelStartenAktion, gruppeStapelThemaAktion } from "./aktionen";
import { TEXTE } from "../../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].hochladen.meta };
}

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
    kiSperreStreng(ich),
    schuelerKiEinwilligungGrund(ich),
    uploadSperre(ich),
  ]);
  // Eltern-Zustimmung fehlt (lib/eltern.ts), KI-Einwilligung fehlt (lib/einwilligung.ts – die Dateien gehen an die KI)
  // oder Kostenbremse: gar nicht erst hochladen lassen, den Grund zeigen. Die Upload-Adressen prüfen dasselbe.
  // Stapel pro Monat voll: das Formular zeigt die freundliche Meldung selbst (grenzen).
  // Alter/Eltern (streng: ohne „mindestens 14“ wie unter 14, lib/eltern.ts kiSperreStreng): statt einer roten Meldung
  // gleich zu Beginn das Fenster mit der Frage bzw. dem Eltern-Schritt (components/AlterFenster.tsx). Lehrkräfte: nie.
  const alterStart = eltern && !ich.ansichtVon ? await elternAnzeige(ich.id) : null;
  const gesperrt = (alterStart ? null : (eltern?.text ?? null)) ?? einwilligung ?? sperre;
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].hochladen;

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href={gruppenPfad(g)} className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← {g.name}
        </Link>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="tag">{t.gruppe}</span>
          <SchalterBeta schalter="schueler_upload" />
        </div>
        <h1>{t.titel}</h1>
        <p className="lead">{t.lead}</p>
      </header>

      {/* „Bist du mindestens 14?“ bzw. Eltern-Zustimmung vor allem anderen – erst danach Hinweise und Formular */}
      <AlterFenster start={alterStart}>
        <section className="panel stapel klein" id="hinweis-upload" style={{ gap: 6 }}>
          <b>{t.bevor}</b>
          <ul className="einfach-liste">
            {t.regeln.map((regel) => (
              <li key={regel}>{regel}</li>
            ))}
          </ul>
        </section>

        {gesperrt && (
          <p className="meldung fehler" data-test="upload-gesperrt">
            {meldung(gesperrt, sprache)}
            {gesperrt === einwilligung && (
              <>
                {" "}
                <Link href="/tutor">{t.zumTutor}</Link>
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
      </AlterFenster>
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
