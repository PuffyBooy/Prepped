import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { bloeckeFlach, verwendeteMaterialien } from "@/lib/bloecke";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { baukastenKiGrund, baukastenZugang } from "@/lib/baukasten-schueler";
import { themaInfosLesen } from "@/lib/kurse";
import { materialInfos, meinMaterial } from "@/lib/material";
import { webbildInfos } from "@/lib/freie-bilder";
import { gruppenPfadVon } from "@/lib/gruppen-link";
import { istBeta, schalterAn } from "@/lib/schalter";
import { physikSchalter } from "@/lib/physik-schalter";
import { kiZaehler, modusBeimOeffnen, plusPhase } from "@/lib/baukasten-modus";
import { nutzerPflicht } from "@/lib/session";
import { seiteRohLesen, versionenLesen } from "@/lib/stoff";
import { unklarZaehlen } from "@/lib/unklar";
import { datumMitZeit } from "@/lib/zeit";
import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen, startStand } from "@/lib/start";
import { spracheAktuell } from "@/lib/sprache-server";
import Baukasten from "./Baukasten";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

type Props = { params: Promise<{ seite: string }> };

/**
 * Neuer Baukasten (Puck): Seite mit Layout-Blöcken bearbeiten, ganzer Bildschirm.
 * Rechte wie im alten Editor (/unterricht/stoff/seite/<id>): Lehrkraft/Admin, die das Thema bearbeiten dürfen.
 * Lehrkräfte auf allgemeinem Stoff dürfen dort nur Vorschläge schicken – das geht weiter im alten Editor.
 * Etappe 5 (Schalter „baukasten_schueler“): Gruppen-Lernstoff dürfen auch Schüler:innen bearbeiten – wer, steht in
 * lib/baukasten-schueler.ts (baukastenZugang). Dann ohne Veröffentlichen/alten Editor, KI nur mit Plus und Eltern-OK.
 */
export default async function BaukastenSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const id = Number.parseInt((await params).seite, 10);
  const s = Number.isInteger(id) && id > 0 && String(id) === (await params).seite ? await seiteRohLesen(id) : null;
  if (!s) notFound();
  const zugang = await baukastenZugang(ich, s);
  if (!zugang) {
    if (ich.rolle === "mitglied") redirect("/");
    const vorschlag = !(await themaInfosLesen()).get(s.themaId)?.besitzerId;
    if (vorschlag) redirect(`/unterricht/stoff/seite/${s.id}`);
    notFound();
  }
  const [fachSlug, themaSlug] = s.themaId.split("/");
  const [fach, thema, material, versionen, kiGrund] = await Promise.all([
    fachLesen(fachSlug),
    themaLesen(fachSlug, themaSlug, { auchUnsichtbare: true }),
    meinMaterial(ich, s.themaId, true),
    versionenLesen(s.id),
    baukastenKiGrund(ich, zugang),
  ]);
  // Material, das schon auf der Seite ist, aber nicht in der eigenen Liste (z. B. von einer anderen Lehrkraft)
  const fehlend = verwendeteMaterialien(bloeckeFlach(s.bloecke)).filter((mid) => !material.some((m) => m.id === mid));
  const extra = await materialInfos(fehlend);
  // Etappe 12: Mathe-Bausteine nur mit Schalter mathe_interaktiv
  const mathe = await schalterAn("mathe_interaktiv", ich);
  // Etappe 13: Fach-Bausteine nur mit Schalter in der Auswahl
  const faecher = await schalterAn("faecher_bausteine", ich);
  // Schalter lernen_interaktiv: „Erst raten, dann aufdecken“ in der Palette
  const lernen = await schalterAn("lernen_interaktiv", ich);
  // Schalter simulationen: Baustein „Simulation“ in der Palette
  const simulationen = await schalterAn("simulationen", ich);
  // Paket C Physik: Bausteine bewegung, kraefte, welle in der Palette (je eigener Schalter)
  const physik = await physikSchalter(ich);
  // Schalter molekuel / reaktionsgleichung: Chemie-Bausteine in der Palette
  const molekuel = await schalterAn("molekuel", ich);
  const reaktion = await schalterAn("reaktionsgleichung", ich);
  // Schalter code_feld: Baustein „Code ausführen“ (Gruppe „Informatik“) in der Palette
  const code = await schalterAn("code_feld", ich);
  // Schalter sql_uebung: SQL-Übung (Gruppe „Informatik“) in der Palette
  const sql = await schalterAn("sql_uebung", ich);
  // Schalter er_diagramm: Baustein „ER-Diagramm“ (Gruppe „Informatik“) in der Palette
  const er = await schalterAn("er_diagramm", ich);
  // Schalter karte und begriffsnetz (Paket D): Bausteine in der Palette
  const karte = await schalterAn("karte", ich);
  const begriffsnetz = await schalterAn("begriffsnetz", ich);
  // Schalter bild_antippen / bilder_quiz: Gruppe „Bilder“ in der Palette
  const bildAntippen = await schalterAn("bild_antippen", ich);
  const bilderQuiz = await schalterAn("bilder_quiz", ich);
  const beta = zugang.art === "gruppe" ? await istBeta("baukasten_schueler") : false;
  const gruppenLink = zugang.art === "gruppe" && zugang.klasseId ? await gruppenPfadVon(zugang.klasseId) : null;
  // Etappe 15 (Schalter baukasten_modi): Einfach/Profi, KI-Zähler (zählt nur auf dem Gruppen-Weg), Plus-Abzeichen
  const modi = (await schalterAn("baukasten_modi", ich))
    ? { modus: await modusBeimOeffnen(ich, s.id), zaehler: zugang.art === "gruppe" ? await kiZaehler(ich.id) : null, phase: await plusPhase() }
    : null;
  // Schalter freie_bilder: Lizenzzeile zu Bildern aus dem Internet (vom Admin entfernte fehlen)
  const web = await webbildInfos(material.map((m) => m.id));
  // Schüler-Weg: eigene Dateien nicht als Baustein anbieten (Originale bleiben privat, lib/baukasten-schueler.ts
  // originaleGrund) – nur für „KI aus Material“ (eigenesMaterial)
  const materialien = Object.fromEntries([
    ...(zugang.art === "gruppe" ? [] : material)
      .filter((m) => !web.gesperrt.has(m.id))
      .map((m) => [m.id, { id: m.id, titel: m.titel, dateiname: m.dateiname, typ: m.typ, art: m.art, groesse: m.groesse, url: m.url ?? undefined, webbild: web.infos[m.id] }] as const),
    ...Object.values(extra).map((m) => [m.id, m] as const),
  ]);
  const freieBilder = await schalterAn("freie_bilder", ich);
  // Schalter unklar_markieren: „3× unklar“ an Bausteinen (Anzahl verschiedener Personen, ohne Namen – lib/unklar.ts)
  const unklar = (await schalterAn("unklar_markieren", ich)) ? await unklarZaehlen(s.id) : null;

  // Mini-Tour beim ersten Öffnen (neue Lehrkräfte) – erst nach der Einführung auf der Startseite, nie gleichzeitig
  const tour = zugang.art !== "gruppe" && (await hinweisOffen(ich, "baukasten")) && !(await startStand(ich.id)).tourOffen;

  return (
    <>
    <Baukasten
      seite={{ id: s.id, titel: s.titel, themaId: s.themaId, slug: s.slug, sichtbar: s.sichtbar, fach: fach?.name ?? fachSlug, thema: thema?.titel ?? themaSlug, gruppeId: zugang.art === "gruppe" ? zugang.klasseId : null, schueler: zugang.art === "gruppe", gruppenLink, beta }}
      start={s.bloecke}
      materialien={materialien}
      eigenesMaterial={material.map((m) => ({ id: m.id, titel: m.titel || m.dateiname }))}
      versionen={versionen.map((v) => ({ id: v.id, text: `${datumMitZeit(v.erstelltAm)} – „${v.titel}“${v.grund ? ` (${v.grund})` : ""}` }))}
      ki={{ aktiv: !kiGrund, grund: kiGrund ?? "" }}
      gespeichertAm={s.aktualisiertAm.toISOString()}
      mathe={mathe}
      faecher={faecher}
      lernen={lernen}
      simulationen={simulationen}
      physik={physik}
      molekuel={molekuel}
      reaktion={reaktion}
      code={code}
      sql={sql}
      er={er}
      karte={karte}
      begriffsnetz={begriffsnetz}
      bildAntippen={bildAntippen}
      bilderQuiz={bilderQuiz}
      freieBilder={freieBilder}
      modi={modi}
      unklar={unklar}
    />
    {tour && <SeitenTour id="baukasten" />}
    </>
  );
}
