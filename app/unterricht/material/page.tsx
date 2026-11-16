import type { Metadata } from "next";
import Link from "next/link";
import MaterialHochladen from "../stoff/MaterialHochladen";
import MaterialListe from "../stoff/MaterialListe";
import { faecherLesen } from "@/lib/inhalte";
import { themaInfosLesen } from "@/lib/kurse";
import { MATERIAL_ACCEPT, MATERIAL_TYPEN, MATERIAL_TYPEN_TEXT, MAX_DATEI_MB, MAX_VIDEO_MB, meinMaterial } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { lehrkraftPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Material" };

/** Alle Unterlagen der Lehrkraft: hochladen, Themen zuordnen, umbenennen, löschen. */
export default async function MaterialSeite() {
  const ich = await lehrkraftPflicht();
  const [liste, faecher, infos] = await Promise.all([meinMaterial(ich), faecherLesen({ auchUnsichtbare: true }), themaInfosLesen()]);
  const themen = faecher.flatMap((f) =>
    f.themen.filter((t) => ich.rolle === "admin" || infos.get(t.id)?.besitzerId === ich.id).map((t) => ({ id: t.id, name: `${f.name} · ${t.titel}` })),
  );
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/unterricht/stoff" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Mein Stoff
        </Link>
        <h1>Material-Bibliothek</h1>
        <p className="lead">Alle deine Unterlagen: PDFs, Fotos, Word, PowerPoint, GoodNotes, Videos und Video-Links. Ordne sie Themen zu, dann kannst du sie dort verwenden.</p>
      </header>
      <section className="panel stapel">
        <h2>Hochladen</h2>
        <MaterialHochladen themaId={null} accept={MATERIAL_ACCEPT} typenText={MATERIAL_TYPEN_TEXT} maxDateiMb={MAX_DATEI_MB} maxVideoMb={MAX_VIDEO_MB} />
      </section>
      <section className="panel stapel">
        <h2>Alles ({liste.length})</h2>
        <MaterialListe
          liste={liste.map((m) => ({ ...m, kiLesbar: Boolean(m.hatText) || Boolean(MATERIAL_TYPEN[endung(m.dateiname)]?.ki), besitzer: ich.rolle === "admin" ? m.besitzer : null }))}
          themen={themen}
        />
      </section>
    </main>
  );
}
