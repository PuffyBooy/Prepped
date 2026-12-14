import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AlterFenster from "@/components/AlterFenster";
import SchalterBeta from "@/components/SchalterBeta";
import StoffBauKarten from "@/components/StoffBauKarten";
import { HochladenFormular } from "@/components/StoffHochladen";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { elternAnzeige, kiSperreStreng } from "@/lib/eltern";
import { uploadSperre } from "@/lib/kostenbremse";
import { MATERIAL_TYPEN, maxDateiMb } from "@/lib/material";
import { schalterAn } from "@/lib/schalter";
import { hochladenZiele, PRUEFUNG_ARTEN, selbstBauenAn } from "@/lib/selbst-bauen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { stapelAnzeige, stoffBauListe } from "@/lib/stoff-bau";
import { meldung } from "@/lib/texte/meldungen";
import { selbstChatAktion, selbstEntscheidenAktion, selbstStartenAktion, selbstThemaAktion } from "./aktionen";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta, robots: { index: false } };
}

/** Alles wie beim Material, aber keine Videos (wie in Gruppen) */
const ACCEPT = Object.entries(MATERIAL_TYPEN)
  .filter(([, t]) => t.art !== "video")
  .map(([e]) => "." + e)
  .join(",");

/**
 * Selbst bauen (Schalter „selbst_bauen“, Knopf „+ Hochladen“): Schüler:innen laden eigene Unterlagen hoch, wählen ein
 * Fach (nur für mich) oder eine eigene Lerngruppe, optional „Wofür?“ und eine eigene Prüfung – die KI baut gleich
 * Lernseiten, ohne Freigabe (lib/selbst-bauen.ts, lib/stoff-bau.ts). Derselbe Ablauf wie beim Gruppen-Upload
 * (components/StoffHochladen, components/StoffBauKarten). Unten die eigenen Stapel von hier und aus Lerngruppen.
 * ?fach=… wählt das Fach vor (z. B. vom Knopf auf einer Fachseite).
 */
export default async function SelbstHochladenSeite({ searchParams }: { searchParams: Promise<{ fach?: string }> }) {
  const ich = await nutzerPflicht();
  if (!(await selbstBauenAn(ich))) notFound();
  const { fach: startFach } = await searchParams;
  const [ziele, liste, grenzen, maxMb, eltern, einwilligung, sperre, mitschriften] = await Promise.all([
    hochladenZiele(ich),
    stoffBauListe(ich.id, { selbst: true }),
    stapelAnzeige(ich),
    maxDateiMb(ich.rolle),
    kiSperreStreng(ich),
    schuelerKiEinwilligungGrund(ich),
    uploadSperre(ich),
    schalterAn("mitschriften", ich),
  ]);
  // Eltern-Zustimmung, KI-Einwilligung oder Kostenbremse: gar nicht erst hochladen lassen, den Grund zeigen (die
  // Upload-Adressen und Server-Funktionen prüfen dasselbe). Stapel pro Monat voll: das Formular zeigt es selbst.
  // Alter/Eltern (streng: ohne „mindestens 14“ wie unter 14, lib/eltern.ts kiSperreStreng): statt einer roten Meldung
  // gleich zu Beginn das Fenster mit der Frage bzw. dem Eltern-Schritt (components/AlterFenster.tsx). „Als Nutzer ansehen“: nur die Meldung.
  const alterStart = eltern && !ich.ansichtVon ? await elternAnzeige(ich.id) : null;
  const gesperrt = ansichtSperre(ich.ansichtVon) ?? (alterStart ? null : (eltern?.text ?? null)) ?? einwilligung ?? sperre;
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="tag">{t.kicker}</span>
          <SchalterBeta schalter="selbst_bauen" />
        </div>
        <h1>{t.titel}</h1>
        <p className="lead">{t.lead}</p>
        <p className="reihe klein" style={{ gap: 12 }}>
          <Link href="/hochladen/meins" className="knopf geist klein" data-test="mein-stoff">
            {t.meinStoff}
          </Link>
          {mitschriften && (
            <span className="leise">
              {t.mitschriftTeilen} <Link href="/mitschriften">{t.mitschriftLink}</Link>
            </span>
          )}
        </p>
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
          faecher={ziele.faecher}
          pruefungen={[]}
          accept={ACCEPT}
          maxMb={maxMb}
          aus={Boolean(gesperrt)}
          startFach={startFach}
          starten={selbstStartenAktion}
          grenzen={grenzen}
          selbst={{ gruppen: ziele.gruppen, arten: PRUEFUNG_ARTEN }}
        />
      </AlterFenster>
      <StoffBauKarten
        selbst
        seitenLink="/hochladen/vorschau/"
        nochmalPlus={{ frei: grenzen.nochmal, titel: grenzen.plus.nochmal ? grenzen.plusTitel : null }}
        liste={liste}
        themaAktion={selbstThemaAktion}
        entscheiden={selbstEntscheidenAktion}
        chatAktion={selbstChatAktion}
      />
    </main>
  );
}

/** „Als Nutzer ansehen“: nur schauen */
function ansichtSperre(ansichtVon: unknown) {
  return ansichtVon ? "Nur ansehen: Ändern geht hier nicht." : null;
}
