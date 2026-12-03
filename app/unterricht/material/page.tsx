import type { Metadata } from "next";
import Link from "next/link";
import MaterialHochladen from "../stoff/MaterialHochladen";
import { Doppelte, MediathekListe, PlatzBalken } from "./Mediathek";
import LeerZustand from "@/components/LeerZustand";
import { faecherLesen } from "@/lib/inhalte";
import { themaInfosLesen } from "@/lib/kurse";
import { MATERIAL_ACCEPT, MATERIAL_TYPEN_TEXT, maxDateiMb, materialEintrag, maxVideoMb, meinMaterial } from "@/lib/material";
import { materialVerwendung, mediathekPlatz } from "@/lib/mediathek";
import { lehrkraftPflicht } from "@/lib/session";
import { groesse as gb } from "@/lib/system";
import { transkriptBereit } from "@/lib/transkript";

export const metadata: Metadata = { title: "Mediathek" };

/** Größe für die Kacheln: unter 1 MB in KB (sonst stünde dort „0 MB“) */
const groesse = (b: number) => (b <= 0 ? "0 MB" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : gb(b));

/**
 * Mediathek: alle Unterlagen, Videos und Links an einem Ort – suchen, filtern, in weitere Themen übernehmen, sehen, was
 * wie viel Platz braucht, doppelte Dateien zusammenlegen. Videos und Fotos werden nach dem Hochladen von selbst
 * verkleinert (lib/verkleinern.ts). Lehrkräfte sehen ihr Material, der Admin alles.
 */
export default async function MediathekSeite() {
  const ich = await lehrkraftPflicht();
  const istAdmin = ich.rolle === "admin";
  const [roh, faecher, infos, platz] = await Promise.all([meinMaterial(ich), faecherLesen({ auchUnsichtbare: true }), themaInfosLesen(), mediathekPlatz(ich)]);
  const verwendung = await materialVerwendung(roh.map((m) => m.id));
  const liste = roh.map((m) => ({ ...materialEintrag(m, istAdmin), verwendet: verwendung.get(m.id) ?? 0 }));
  const themen = faecher.flatMap((f) =>
    f.themen.filter((t) => istAdmin || infos.get(t.id)?.besitzerId === ich.id).map((t) => ({ id: t.id, name: `${f.name} · ${t.titel}` })),
  );
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));
  const titel = new Map(roh.map((m) => [m.id, m.titel]));
  const imMaterial = new Set(roh.map((m) => (m.themaId ?? "").split("/")[0]).filter(Boolean));
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/unterricht/stoff" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Mein Stoff
        </Link>
        <h1>Mediathek</h1>
        <p className="lead">{istAdmin ? "Alle Unterlagen, Videos und Links – von allen Lehrkräften." : "Deine Unterlagen, Videos und Links an einem Ort."}</p>
      </header>

      <section className="panel stapel" id="platz">
        <h2>Platz</h2>
        <div className="zahlen">
          <div className="zahl-kachel">
            <b id="platz-belegt">{groesse(platz.bytes)}</b>
            <span>
              belegt · {platz.dateien} {platz.dateien === 1 ? "Datei" : "Dateien"}
            </span>
          </div>
          <div className="zahl-kachel">
            <b id="platz-gespart">{groesse(platz.gespart)}</b>
            <span>
              durch Verkleinern gespart
              {platz.verkleinernWartet ? ` · ${platz.verkleinernWartet} ${platz.verkleinernWartet === 1 ? "wartet" : "warten"} noch` : ""}
            </span>
          </div>
          {platz.doppeltSparen > 0 && (
            <div className="zahl-kachel">
              <b id="platz-doppelt">{groesse(platz.doppeltSparen)}</b>
              <span>
                frei durch <a href="#doppelt">Zusammenlegen</a>
              </span>
            </div>
          )}
        </div>
        {platz.proFach.length > 0 && (
          <>
            <h3>Pro Fach</h3>
            <PlatzBalken gesamt={platz.bytes} zeilen={platz.proFach.map((z) => ({ name: z.fach ? (fachName.get(z.fach) ?? z.fach) : "ohne Thema", bytes: z.bytes, dateien: z.dateien }))} />
          </>
        )}
        {istAdmin && platz.proPerson.length > 1 && (
          <>
            <h3>Pro Person</h3>
            <PlatzBalken gesamt={platz.bytes} zeilen={platz.proPerson} />
          </>
        )}
        <p className="leise klein" style={{ margin: 0 }}>
          Videos und Fotos werden nach dem Hochladen im Hintergrund verkleinert. Dieselbe Datei in mehreren Themen braucht nur einmal Platz – mit ⧉
          übernimmst du Material in ein weiteres Thema.
          {istAdmin && (
            <>
              {" "}
              Alle Dateien verwalten: <Link href="/admin/medien">Admin → Medienablage</Link> · Einstellungen:{" "}
              <Link href="/admin/material#verkleinern">Admin → Medien → Einstellungen</Link>.
            </>
          )}
        </p>
      </section>

      {platz.doppelt.length > 0 && (
        <section className="panel stapel" id="doppelt">
          <h2>Doppelte Dateien</h2>
          <Doppelte
            gruppen={platz.doppelt.slice(0, 30).map((g) => ({ sha256: g.sha256, sparen: g.sparen, titel: g.eintraege.map((e) => titel.get(e.id) ?? e.titel) }))}
          />
        </section>
      )}

      <section className="panel stapel" id="hochladen">
        <h2>Hochladen</h2>
        <MaterialHochladen themaId={null} accept={MATERIAL_ACCEPT} typenText={MATERIAL_TYPEN_TEXT} maxDateiMb={await maxDateiMb(ich.rolle)} maxVideoMb={await maxVideoMb()} transkriptAn={await transkriptBereit()} />
      </section>

      <section className="panel stapel" id="alles">
        <h2>Alles</h2>
        {liste.length === 0 ? (
          <LeerZustand
            ikon="material"
            titel="Noch kein Material"
            text="Arbeitsblätter, Fotos, Videos und Links – lad sie oben hoch, die KI baut daraus Lernseiten."
            knopf={{ href: "#hochladen", text: "Material hochladen" }}
          />
        ) : (
          <MediathekListe liste={liste} themen={themen} faecher={faecher.filter((f) => imMaterial.has(f.slug)).map((f) => ({ id: f.slug, name: f.name }))} />
        )}
      </section>
    </main>
  );
}
