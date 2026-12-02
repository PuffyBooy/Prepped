import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { bloeckeFlach, verwendeteMaterialien } from "@/lib/bloecke";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { baukastenKiGrund, baukastenZugang } from "@/lib/baukasten-schueler";
import { themaInfosLesen } from "@/lib/kurse";
import { materialInfos, meinMaterial } from "@/lib/material";
import { gruppenPfadVon } from "@/lib/gruppen-link";
import { istBeta } from "@/lib/schalter";
import { nutzerPflicht } from "@/lib/session";
import { seiteRohLesen, versionenLesen } from "@/lib/stoff";
import { datumMitZeit } from "@/lib/zeit";
import Baukasten from "./Baukasten";

export const metadata: Metadata = { title: "Baukasten" };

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
  const beta = zugang.art === "gruppe" ? await istBeta("baukasten_schueler") : false;
  const gruppenLink = zugang.art === "gruppe" ? await gruppenPfadVon(zugang.klasseId) : null;
  const materialien = Object.fromEntries([
    ...material.map((m) => [m.id, { id: m.id, titel: m.titel, dateiname: m.dateiname, typ: m.typ, art: m.art, groesse: m.groesse, url: m.url ?? undefined }] as const),
    ...Object.values(extra).map((m) => [m.id, m] as const),
  ]);

  return (
    <Baukasten
      seite={{ id: s.id, titel: s.titel, themaId: s.themaId, slug: s.slug, sichtbar: s.sichtbar, fach: fach?.name ?? fachSlug, thema: thema?.titel ?? themaSlug, gruppeId: zugang.art === "gruppe" ? zugang.klasseId : null, gruppenLink, beta }}
      start={s.bloecke}
      materialien={materialien}
      eigenesMaterial={material.map((m) => ({ id: m.id, titel: m.titel || m.dateiname }))}
      versionen={versionen.map((v) => ({ id: v.id, text: `${datumMitZeit(v.erstelltAm)} – „${v.titel}“${v.grund ? ` (${v.grund})` : ""}` }))}
      ki={{ aktiv: !kiGrund, grund: kiGrund ?? "" }}
      gespeichertAm={s.aktualisiertAm.toISOString()}
    />
  );
}
