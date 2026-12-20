import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SchalterBeta from "@/components/SchalterBeta";
import StoffBauKarten from "@/components/StoffBauKarten";
import { KiZustimmenHier } from "@/components/KiZustimmen";
import { HochladenFormular } from "@/components/StoffHochladen";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import { uploadSperre } from "@/lib/kostenbremse";
import { MATERIAL_TYPEN, maxDateiMb } from "@/lib/material";
import { schalterAn } from "@/lib/schalter";
import { hochladenZiele, PRUEFUNG_ARTEN, selbstBauenAn } from "@/lib/selbst-bauen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { stapelAnzeige, stoffBauListe } from "@/lib/stoff-bau";
import { meldung } from "@/lib/texte/meldungen";
import { selbstChatAktion, selbstEntscheidenAktion, selbstStartenAktion, selbstThemaAktion } from "./aktionen";
import DemoHochladen from "./DemoHochladen";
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
  // Demo: „+ Hochladen“ steht in der Leiste, Hochladen ist aber aus – kurze Erklärung statt 404
  if (ich.demo) return <DemoHochladen />;
  if (!(await selbstBauenAn(ich))) notFound();
  const { fach: startFach } = await searchParams;
  const [ziele, liste, grenzen, maxMb, eltern, einwilligung, sperre, mitschriften] = await Promise.all([
    hochladenZiele(ich),
    stoffBauListe(ich.id, { selbst: true }),
    stapelAnzeige(ich),
    maxDateiMb(ich.rolle),
    // Kinderschutz streng (wie die Upload-Adressen, lib/selbst-bauen.ts / lib/schueler-upload.ts): ohne „mindestens 14“ wie unter 14
    kiSperreStreng(ich).then((s) => s?.text ?? null),
    schuelerKiEinwilligungGrund(ich),
    uploadSperre(ich),
    schalterAn("mitschriften", ich),
  ]);
  // Eltern-Zustimmung, KI-Einwilligung oder Kostenbremse: gar nicht erst hochladen lassen, den Grund zeigen (die
  // Upload-Adressen und Server-Funktionen prüfen dasselbe). Stapel pro Monat voll: das Formular zeigt es selbst.
  const gesperrt = ansichtSperre(ich.ansichtVon) ?? eltern ?? einwilligung ?? sperre;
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

      {/* Kurz sichtbar, der Rest aufklappbar: niemand liest einen Regel-Kasten, bevor er den Knopf sieht */}
      <details className="klein" id="hinweis-upload">
        <summary>
          {t.kurzRegeln} <span className="leise">{t.mehrDazu}</span>
        </summary>
        <div className="stapel" style={{ gap: 6, marginTop: 8 }}>
          <b>{t.bevor}</b>
          <ul className="einfach-liste">
            {t.regeln.map((regel) => (
              <li key={regel}>{regel}</li>
            ))}
          </ul>
          <p>{t.sichtbar}</p>
        </div>
      </details>

      {/* Nur die KI-Einwilligung fehlt: gleich hier zustimmen (dieselbe Einwilligung wie im Tutor), statt nur einer Meldung */}
      {gesperrt && gesperrt === einwilligung && !eltern ? (
        <KiZustimmenHier />
      ) : gesperrt && (
        <p className="meldung fehler" data-test="upload-gesperrt">
          {meldung(gesperrt, sprache)}
          {eltern && gesperrt === eltern && (
            <>
              {" "}
              <Link href="/konto/daten#eltern">{t.zumKonto}</Link>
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
