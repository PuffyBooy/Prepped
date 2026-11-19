import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Editor from "./Editor";
import { verwendeteMaterialien } from "@/lib/bloecke";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { budgetStand, offeneAuftraege } from "@/lib/ki-bau";
import { MATERIAL_TYPEN, materialInfos, meinMaterial } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { lehrkraftPflicht } from "@/lib/session";
import { darfThemaBearbeiten, seiteLesen, seitenDesThemas, versionenLesen } from "@/lib/stoff";
import { themaInfosLesen } from "@/lib/kurse";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Seite bearbeiten" };

type Props = { params: Promise<{ id: string }> };

/** Baukasten-Editor für eine Seite */
export default async function SeiteBearbeiten({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const id = Number.parseInt((await params).id, 10);
  const s = Number.isInteger(id) && id > 0 ? await seiteLesen(id) : null;
  if (!s) notFound();
  // Allgemeiner Stoff (gehört niemandem): Lehrkräfte dürfen ihn nicht direkt ändern, nur einen Vorschlag schicken
  const darf = await darfThemaBearbeiten(ich, s.themaId);
  const vorschlag = !darf && !(await themaInfosLesen()).get(s.themaId)?.besitzerId;
  if (!darf && !vorschlag) notFound();
  const [fachSlug, themaSlug] = s.themaId.split("/");
  const [fach, thema] = await Promise.all([fachLesen(fachSlug), themaLesen(fachSlug, themaSlug, { auchUnsichtbare: true })]);

  const [material, versionen, seiten, budget, auftraege] = await Promise.all([
    meinMaterial(ich, s.themaId, true),
    versionenLesen(s.id),
    seitenDesThemas(s.themaId),
    budgetStand(ich),
    offeneAuftraege(ich.id, { seiteId: s.id }),
  ]);
  // Material, das schon auf der Seite ist, aber (z. B. von einer anderen Lehrkraft) nicht in der Liste steht
  const fehlend = verwendeteMaterialien(s.bloecke).filter((mid) => !material.some((m) => m.id === mid));
  const extra = Object.values(await materialInfos(fehlend));
  const laufend = auftraege.find((a) => a.art === "aendern" && ["wartet", "laeuft", "fertig"].includes(a.status));

  return (
    <main className="seite seite-breit">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href={vorschlag ? `/${s.themaId}/${s.slug}` : `/unterricht/stoff/thema/${s.themaId}`} className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← {thema?.titel ?? s.themaId}
        </Link>
        <span className="tag">{fach?.name ?? fachSlug} · {vorschlag ? "Vorschlag" : "Baukasten"}</span>
        <h1>{s.titel}</h1>
      </header>
      <Editor
        seiteId={s.id}
        themaId={s.themaId}
        slug={s.slug}
        start={{ titel: s.titel, beschreibung: s.beschreibung, ordner: s.ordner, sichtbar: s.sichtbar, bloecke: s.bloecke }}
        material={[
          ...material.map((m) => ({
            id: m.id,
            titel: m.titel,
            dateiname: m.dateiname,
            typ: m.typ,
            art: m.art,
            groesse: m.groesse,
            url: m.url,
            kiLesbar: Boolean(m.hatText) || Boolean(MATERIAL_TYPEN[endung(m.dateiname)]?.ki),
          })),
          ...extra.map((m) => ({ ...m, url: "", kiLesbar: false })),
        ]}
        versionen={versionen.map((v) => ({ id: v.id, text: `${datumMitZeit(v.erstelltAm)} – „${v.titel}“${v.grund ? ` (vor der ${v.grund})` : ""}` }))}
        ordnerVorschlaege={[...new Set(seiten.map((x) => x.ordner).filter(Boolean))]}
        ki={{ aktiv: budget.aktiv, grund: budget.grund }}
        laufenderAuftrag={laufend?.id ?? null}
        vorschlag={vorschlag}
      />
      {(await hinweisOffen(ich, "editor")) && <SeitenTour id="editor" />}
    </main>
  );
}
