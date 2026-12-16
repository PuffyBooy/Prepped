import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Editor from "./Editor";
import { FaecherBausteineAn } from "@/components/bloecke/faecher-kontext";
import { schalterAn } from "@/lib/schalter";
import PodcastPlayer from "@/components/PodcastPlayer";
import PlusSperre from "@/components/PlusSperre";
import { plusAnzeige } from "@/lib/plaene";
import { podcastLesen } from "@/lib/podcast";
import { podcastsBereit } from "@/lib/stimme";
import { istLayout, verwendeteMaterialien } from "@/lib/bloecke";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { budgetStand, offeneAuftraege } from "@/lib/ki-bau";
import { MATERIAL_TYPEN, materialInfos, meinMaterial } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { lehrkraftPflicht } from "@/lib/session";
import { darfThemaBearbeiten, seiteLesen, seiteRohLesen, seitenDesThemas, versionenLesen } from "@/lib/stoff";
import { themaInfosLesen } from "@/lib/kurse";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { datumZeitIn } from "../../texte";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].seite.meta };
}

type Props = { params: Promise<{ id: string }> };

/** Baukasten-Editor für eine Seite */
export default async function SeiteBearbeiten({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const t = tx.seite;
  // Etappe 3: Hörfassung ist Plus (lib/plaene.ts)
  const plus = await plusAnzeige(ich);
  const id = Number.parseInt((await params).id, 10);
  const s = Number.isInteger(id) && id > 0 ? await seiteLesen(id) : null;
  if (!s) notFound();
  // Allgemeiner Stoff (gehört niemandem): Lehrkräfte dürfen ihn nicht direkt ändern, nur einen Vorschlag schicken
  const darf = await darfThemaBearbeiten(ich, s.themaId);
  const vorschlag = !darf && !(await themaInfosLesen()).get(s.themaId)?.besitzerId;
  if (!darf && !vorschlag) notFound();
  const [fachSlug, themaSlug] = s.themaId.split("/");
  const [fach, thema] = await Promise.all([fachLesen(fachSlug), themaLesen(fachSlug, themaSlug, { auchUnsichtbare: true })]);

  // Layout-Blöcke (aus dem neuen Baukasten) kennt dieser Editor nicht: er zeigt die Inhalte der Reihe nach
  const hatLayout = (await seiteRohLesen(s.id))?.bloecke.some(istLayout) ?? false;
  const [material, versionen, seiten, budget, auftraege, hoer, stimme] = await Promise.all([
    meinMaterial(ich, s.themaId, true),
    versionenLesen(s.id),
    seitenDesThemas(s.themaId),
    budgetStand(ich),
    offeneAuftraege(ich.id, { seiteId: s.id }),
    podcastLesen(s.themaId, s.id),
    podcastsBereit(),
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
        <span className="tag">{fach?.name ?? fachSlug} · {vorschlag ? t.vorschlag : t.baukasten}</span>
        <h1>{s.titel}</h1>
        {!vorschlag && (
          <Link href={`/baukasten/${s.id}`} className="knopf klein" style={{ justifySelf: "start" }}>
            {t.oeffnen}
          </Link>
        )}
        {hatLayout && (
          <p className="meldung fehler" role="note">
            {t.layout}
          </p>
        )}
      </header>
      {/* Hörfassung: schon vor der Freigabe anhören (Schüler:innen hören sie erst, wenn die Seite sichtbar ist) */}
      {!vorschlag && (stimme || hoer) && (
        <PlusSperre funktion="podcast" erlaubt={plus.frei.podcast} titel={plus.titel} abzeichen={plus.plus.podcast}>
        <PodcastPlayer
          themaId={s.themaId}
          themaTitel={s.titel}
          seiteId={s.id}
          podcast={hoer ? { id: hoer.id, status: hoer.status, titel: hoer.titel, dauerSek: hoer.dauerSek, skript: hoer.skript, fehler: hoer.fehler, datei: Boolean(hoer.datei), version: hoer.aktualisiertAm.getTime() } : null}
          bereit={stimme && !ich.demo}
          verwalten={!ich.demo}
          stimmen={t.stimmen}
        />
        </PlusSperre>
      )}
      {/* Etappe 13: Fach-Bausteine in Auswahl und Vorschau nur mit Schalter faecher_bausteine */}
      <FaecherBausteineAn an={await schalterAn("faecher_bausteine", ich)}>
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
        versionen={versionen.map((v) => ({ id: v.id, text: t.version(datumZeitIn(v.erstelltAm, sprache), v.titel, v.grund ? (tx.gruende[v.grund] ?? v.grund) : "") }))}
        ordnerVorschlaege={[...new Set(seiten.map((x) => x.ordner).filter(Boolean))]}
        ki={{ aktiv: budget.aktiv, grund: meldung(budget.grund, sprache) }}
        laufenderAuftrag={laufend?.id ?? null}
        vorschlag={vorschlag}
        code={await schalterAn("code_feld", ich)}
        sql={await schalterAn("sql_uebung", ich)}
        er={await schalterAn("er_diagramm", ich)}
      />
      </FaecherBausteineAn>
      {(await hinweisOffen(ich, "editor")) && <SeitenTour id="editor" />}
    </main>
  );
}
