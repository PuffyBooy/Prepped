import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { bloeckeFlach, verwendeteMaterialien } from "@/lib/bloecke";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { themaInfosLesen } from "@/lib/kurse";
import { materialInfos, meinMaterial } from "@/lib/material";
import { lehrkraftPflicht } from "@/lib/session";
import { darfThemaBearbeiten, seiteRohLesen, versionenLesen } from "@/lib/stoff";
import { datumMitZeit } from "@/lib/zeit";
import Baukasten from "./Baukasten";

export const metadata: Metadata = { title: "Baukasten" };

type Props = { params: Promise<{ seite: string }> };

/**
 * Neuer Baukasten (Puck): Seite mit Layout-Blöcken bearbeiten, ganzer Bildschirm.
 * Rechte wie im alten Editor (/unterricht/stoff/seite/<id>): Lehrkraft/Admin, die das Thema bearbeiten dürfen.
 * Lehrkräfte auf allgemeinem Stoff dürfen dort nur Vorschläge schicken – das geht weiter im alten Editor.
 */
export default async function BaukastenSeite({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const id = Number.parseInt((await params).seite, 10);
  const s = Number.isInteger(id) && id > 0 && String(id) === (await params).seite ? await seiteRohLesen(id) : null;
  if (!s) notFound();
  if (!(await darfThemaBearbeiten(ich, s.themaId))) {
    const vorschlag = !(await themaInfosLesen()).get(s.themaId)?.besitzerId;
    if (vorschlag) redirect(`/unterricht/stoff/seite/${s.id}`);
    notFound();
  }
  const [fachSlug, themaSlug] = s.themaId.split("/");
  const [fach, thema, material, versionen, budget] = await Promise.all([
    fachLesen(fachSlug),
    themaLesen(fachSlug, themaSlug, { auchUnsichtbare: true }),
    meinMaterial(ich, s.themaId, true),
    versionenLesen(s.id),
    budgetStand(ich),
  ]);
  // Material, das schon auf der Seite ist, aber nicht in der eigenen Liste (z. B. von einer anderen Lehrkraft)
  const fehlend = verwendeteMaterialien(bloeckeFlach(s.bloecke)).filter((mid) => !material.some((m) => m.id === mid));
  const extra = await materialInfos(fehlend);
  const materialien = Object.fromEntries([
    ...material.map((m) => [m.id, { id: m.id, titel: m.titel, dateiname: m.dateiname, typ: m.typ, art: m.art, groesse: m.groesse, url: m.url ?? undefined }] as const),
    ...Object.values(extra).map((m) => [m.id, m] as const),
  ]);

  return (
    <Baukasten
      seite={{ id: s.id, titel: s.titel, themaId: s.themaId, slug: s.slug, sichtbar: s.sichtbar, fach: fach?.name ?? fachSlug, thema: thema?.titel ?? themaSlug }}
      start={s.bloecke}
      materialien={materialien}
      eigenesMaterial={material.map((m) => ({ id: m.id, titel: m.titel || m.dateiname }))}
      versionen={versionen.map((v) => ({ id: v.id, text: `${datumMitZeit(v.erstelltAm)} – „${v.titel}“${v.grund ? ` (${v.grund})` : ""}` }))}
      ki={{ aktiv: budget.aktiv && !ich.demo, grund: ich.demo ? "In der Demo ist die KI im Baukasten aus." : budget.grund }}
      gespeichertAm={s.aktualisiertAm.toISOString()}
    />
  );
}
