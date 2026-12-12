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
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta };
}

/** Größe für die Kacheln: unter 1 MB in KB (sonst stünde dort „0 MB“) */
const groesse = (b: number) => (b <= 0 ? "0 MB" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : gb(b));

/**
 * Mediathek: alle Unterlagen, Videos und Links an einem Ort – suchen, filtern, in weitere Themen übernehmen, sehen, was
 * wie viel Platz braucht, doppelte Dateien zusammenlegen. Videos und Fotos werden nach dem Hochladen von selbst
 * verkleinert (lib/verkleinern.ts). Lehrkräfte sehen ihr Material, der Admin alles.
 */
export default async function MediathekSeite() {
  const ich = await lehrkraftPflicht();
  const t = TEXTE[await spracheAktuell()];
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
          {t.zurueck}
        </Link>
        <h1>{t.titel}</h1>
        <p className="lead">{istAdmin ? t.leadAdmin : t.lead}</p>
      </header>

      <section className="panel stapel" id="platz">
        <h2>{t.platz}</h2>
        <div className="zahlen">
          <div className="zahl-kachel">
            <b id="platz-belegt">{groesse(platz.bytes)}</b>
            <span>{t.belegt(platz.dateien)}</span>
          </div>
          <div className="zahl-kachel">
            <b id="platz-gespart">{groesse(platz.gespart)}</b>
            <span>
              {t.gespart}
              {platz.verkleinernWartet ? t.wartet(platz.verkleinernWartet) : ""}
            </span>
          </div>
          {platz.doppeltSparen > 0 && (
            <div className="zahl-kachel">
              <b id="platz-doppelt">{groesse(platz.doppeltSparen)}</b>
              <span>
                {t.freiDurch} <a href="#doppelt">{t.zusammenlegenLink}</a>
              </span>
            </div>
          )}
        </div>
        {platz.proFach.length > 0 && (
          <>
            <h3>{t.proFach}</h3>
            <PlatzBalken gesamt={platz.bytes} zeilen={platz.proFach.map((z) => ({ name: z.fach ? (fachName.get(z.fach) ?? z.fach) : t.ohneThema, bytes: z.bytes, dateien: z.dateien }))} />
          </>
        )}
        {istAdmin && platz.proPerson.length > 1 && (
          <>
            <h3>{t.proPerson}</h3>
            <PlatzBalken gesamt={platz.bytes} zeilen={platz.proPerson} />
          </>
        )}
        <p className="leise klein" style={{ margin: 0 }}>
          {t.hinweis}
          {istAdmin && (
            <>
              {" "}
              {t.alleVerwalten} <Link href="/admin/medien">{t.adminMedien}</Link> · {t.einstellungen}{" "}
              <Link href="/admin/material#verkleinern">{t.adminEinstellungen}</Link>.
            </>
          )}
        </p>
      </section>

      {platz.doppelt.length > 0 && (
        <section className="panel stapel" id="doppelt">
          <h2>{t.doppelte}</h2>
          <Doppelte
            gruppen={platz.doppelt.slice(0, 30).map((g) => ({ sha256: g.sha256, sparen: g.sparen, titel: g.eintraege.map((e) => titel.get(e.id) ?? e.titel) }))}
          />
        </section>
      )}

      <section className="panel stapel" id="hochladen">
        <h2>{t.hochladen}</h2>
        <MaterialHochladen themaId={null} accept={MATERIAL_ACCEPT} typenText={MATERIAL_TYPEN_TEXT} maxDateiMb={await maxDateiMb(ich.rolle)} maxVideoMb={await maxVideoMb()} transkriptAn={await transkriptBereit()} />
      </section>

      <section className="panel stapel" id="alles">
        <h2>{t.alles}</h2>
        {liste.length === 0 ? (
          <LeerZustand
            ikon="material"
            titel={t.leerTitel}
            text={t.leerText}
            knopf={{ href: "#hochladen", text: t.leerKnopf }}
          />
        ) : (
          <MediathekListe liste={liste} themen={themen} faecher={faecher.filter((f) => imMaterial.has(f.slug)).map((f) => ({ id: f.slug, name: f.name }))} />
        )}
      </section>
    </main>
  );
}
