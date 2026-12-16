import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { elternAnzeige } from "@/lib/eltern";
import { entwurfDateienPruefen, ersteSeiteElternSperre, ersteSeiteMoeglich, ersteSeiteStand, seitenHref } from "@/lib/erste-seite";
import { fachNamen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { uploadSperre } from "@/lib/kostenbremse";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { MATERIAL_ACCEPT, MATERIAL_TYPEN, maxDateiMb } from "@/lib/material";
import { hochladenZiele, PRUEFUNG_ARTEN } from "@/lib/selbst-bauen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { stapelStartGrund, stoffBauListe, type StoffBauEintrag } from "@/lib/stoff-bau";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import Assistent, { type BauStand } from "./Assistent";
import ElternHinweis from "./ElternHinweis";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta, robots: { index: false } };
}

/** Schüler:innen: wie bei „Lernseiten bauen“ alles außer Videos */
const ACCEPT_SCHUELER = Object.entries(MATERIAL_TYPEN)
  .filter(([, t]) => t.art !== "video")
  .map(([e]) => "." + e)
  .join(",");

/** Für die Seite nur, was sie vom Stapel braucht: Stufe, Seitenzahl, erste fertige Seite */
function bauStand(b: StoffBauEintrag): BauStand {
  const themen = b.plan?.themen ?? [];
  const seiten = themen.flatMap((t) => t.seiten.filter((s) => s.status !== "verworfen").map((s) => ({ s, t })));
  const fertig = seiten.filter(({ s }) => s.seiteId && s.status !== "wartet" && s.status !== "laeuft" && s.status !== "fehler");
  const erste = fertig.find(({ t }) => t.status !== "verworfen");
  return {
    id: b.id,
    status: b.status,
    fehler: b.fehler,
    geplant: Boolean(b.plan && themen.length),
    seitenAlle: seiten.length,
    seitenFertig: fertig.length,
    ersteSeite: erste
      ? { id: erste.s.seiteId!, titel: erste.t.titel || erste.s.titel, themaId: erste.t.themaId, themaStatus: erste.t.status ?? "entwurf", kursId: erste.t.kursId ?? null }
      : null,
  };
}

/**
 * Mitmach-Tutorial „Deine erste Seite“ (Schalter „erste_seite“, lib/erste-seite.ts): mit der Person ihre erste Lernseite
 * bauen. Der Start kommt vom Fenster auf Heute (components/ErsteSeiteStart.tsx) oder von der Karte „Weitermachen“.
 */
export default async function ErsteSeite() {
  const ich = await nutzerPflicht();
  if (!(await ersteSeiteMoeglich(ich))) {
    // unter 14 ohne Eltern-OK bzw. Alter offen: kein 404, sondern ehrlich sagen warum – und der Weg über Alter und Eltern
    // (Kinderschutz bleibt: gebaut wird erst, wenn lib/eltern.ts kiSperreStreng frei gibt)
    const eltern = await ersteSeiteElternSperre(ich);
    if (!eltern) notFound();
    return (
      <main className="seite es-seite">
        <ElternHinweis text={eltern.text} stand={await elternAnzeige(ich.id)} />
      </main>
    );
  }
  const lehrkraft = ich.rolle === "lehrkraft";
  const [stand, maxMb, sperre, einwilligung] = await Promise.all([ersteSeiteStand(ich), maxDateiMb(ich.rolle), uploadSperre(ich), schuelerKiEinwilligungGrund(ich)]);

  let faecher: { slug: string; name: string }[];
  let kurse: { id: number; name: string; fach: string }[] = [];
  if (lehrkraft) {
    const namen = await fachNamen();
    kurse = (await kurseDerLehrkraft(ich, namen)).map((k) => ({ id: k.id, name: k.anzeige, fach: k.fach }));
    // Fächer der eigenen Kurse zuerst, dann alle anderen
    const eigene = new Set(kurse.map((k) => k.fach));
    faecher = [...namen]
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => Number(eigene.has(b.slug)) - Number(eigene.has(a.slug)) || a.name.localeCompare(b.name, "de"));
  } else {
    faecher = (await hochladenZiele(ich)).faecher;
  }

  // der im Tutorial gestartete Stapel (falls es ihn noch gibt)
  const liste = stand.bauId ? await stoffBauListe(ich.id, lehrkraft ? {} : { selbst: true }) : [];
  const b = stand.bauId ? liste.find((x) => x.id === stand.bauId) : undefined;

  // Warum gerade nicht gebaut werden kann (nur wenn noch nichts läuft): Kostenbremse, Limit, KI nicht eingerichtet
  let gesperrt: string | null = null;
  if (!b) {
    const budget = lehrkraft ? await budgetStand(ich) : null;
    gesperrt =
      sperre ??
      (budget && !budget.aktiv ? budget.grund : null) ??
      (await stapelStartGrund(ich)) ??
      (!lehrkraft && !(await tutorEinstellungenLesen()).apiKeyVorhanden ? "Die KI ist gerade nicht eingerichtet. Bitte später nochmal versuchen." : null);
  }

  // Schüler:innen: „Lernseite öffnen“ führt auf die echte Seite, sobald sie sichtbar ist (sonst die Vorschau)
  const bauAnzeige = b ? bauStand(b) : null;
  if (bauAnzeige?.ersteSeite && !lehrkraft) bauAnzeige.ersteSeite.href = await seitenHref(bauAnzeige.ersteSeite.id);

  return (
    <main className="seite es-seite">
      <Assistent
        lehrkraft={lehrkraft}
        faecher={faecher}
        kurse={kurse}
        arten={PRUEFUNG_ARTEN}
        accept={lehrkraft ? MATERIAL_ACCEPT : ACCEPT_SCHUELER}
        maxMb={maxMb}
        einwilligungFehlt={Boolean(einwilligung)}
        gesperrt={gesperrt}
        bau={bauAnzeige}
        entwurf={!b && stand.entwurf ? await entwurfDateienPruefen(ich.id, stand.entwurf) : null}
        seitenLink={lehrkraft ? "/unterricht/stoff/seite/" : "/hochladen/vorschau/"}
      />
    </main>
  );
}
