import type { Metadata } from "next";
import Link from "next/link";
import MaterialHochladen from "../stoff/MaterialHochladen";
import MaterialListe from "../stoff/MaterialListe";
import { faecherLesen } from "@/lib/inhalte";
import { themaInfosLesen } from "@/lib/kurse";
import { MATERIAL_ACCEPT, MATERIAL_TYPEN, MATERIAL_TYPEN_TEXT, maxDateiMb, materialEintrag, maxVideoMb, meinMaterial } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { lehrkraftPflicht } from "@/lib/session";
import { transkriptBereit } from "@/lib/transkript";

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
        <p className="lead">Deine Unterlagen, Videos und Links.</p>
      </header>
      <section className="panel stapel">
        <h2>Hochladen</h2>
        <MaterialHochladen themaId={null} accept={MATERIAL_ACCEPT} typenText={MATERIAL_TYPEN_TEXT} maxDateiMb={await maxDateiMb()} maxVideoMb={await maxVideoMb()} transkriptAn={await transkriptBereit()} />
      </section>
      <section className="panel stapel">
        <h2>Alles ({liste.length})</h2>
        <MaterialListe
          liste={liste.map((m) => materialEintrag(m, ich.rolle === "admin"))}
          themen={themen}
        />
      </section>
    </main>
  );
}
