import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import KiAuftraege from "../../../KiAuftraege";
import MaterialHochladen from "../../../MaterialHochladen";
import MaterialListe from "../../../MaterialListe";
import NeueSeite from "../../../NeueSeite";
import SeitenListe from "../../../SeitenListe";
import { ThemaBearbeiten } from "../../../ThemaFormulare";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { budgetStand, dollar, offeneAuftraege, VORLAGEN, type KiErgebnis } from "@/lib/ki-bau";
import { kurseDerLehrkraft, themenZuweisungen } from "@/lib/kurse";
import { MATERIAL_ACCEPT, MATERIAL_TYPEN_TEXT, maxDateiMb, materialEintrag, maxVideoMb, meinMaterial } from "@/lib/material";
import { lehrkraftPflicht } from "@/lib/session";
import { transkriptBereit } from "@/lib/transkript";
import { podcastsBereit } from "@/lib/stimme";
import { darfThemaBearbeiten, dbThemaLesen, seitenDesThemas } from "@/lib/stoff";
import { datumKurz, datumMitZeit } from "@/lib/zeit";
import SeitenTour from "@/components/SeitenTour";
import SprungReiter from "@/components/SprungReiter";
import FreigebenKnopf from "@/components/FreigebenKnopf";
import { fachStil } from "@/lib/stile/faecher";
import { hinweisOffen } from "@/lib/start";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import FachTypWahl from "@/components/FachTypWahl";
import { darfFachTypAendern, fachTypLesen } from "@/lib/fach-typ-speicher";
import { schalterAn } from "@/lib/schalter";

export const metadata: Metadata = { title: "Thema bearbeiten" };

type Props = { params: Promise<{ fach: string; thema: string }> };

/** Ein Thema verwalten: Seiten (Baukasten), neue Seite mit KI, Material, Einstellungen. */
export default async function ThemaVerwalten({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const { fach: fachSlug, thema: themaSlug } = await params;
  const themaId = `${fachSlug}/${themaSlug}`;
  const fach = await fachLesen(fachSlug);
  const thema = fach ? await themaLesen(fach.slug, themaSlug, { auchUnsichtbare: true }) : null;
  if (!fach || !thema || !(await darfThemaBearbeiten(ich, themaId))) notFound();

  const [dbThema, seiten, material, auftraege, budget, zuweisungen, kurse] = await Promise.all([
    dbThemaLesen(fach.slug, thema.slug),
    seitenDesThemas(themaId),
    meinMaterial(ich, themaId),
    offeneAuftraege(ich.id, { themaId }),
    budgetStand(ich),
    themenZuweisungen(),
    kurseDerLehrkraft(ich),
  ]);
  // Etappe 10: Fach-Typ (Schalter lernseiten_ansichten; Admin und Lehrkräfte mit eigenem Thema im Fach)
  const fachTyp = (await schalterAn("lernseiten_ansichten", ich)) && (await darfFachTypAendern(ich, fach.slug)) ? await fachTypLesen(fach) : null;
  const dateiSeiten = thema.bereiche.filter((b) => b.quelle === "datei");
  const ordner = [...new Set(seiten.map((s) => s.ordner).filter(Boolean))];
  const meineKurse = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const kursIds = zuweisungen.get(themaId) ?? [];

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/unterricht/stoff" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Baukasten
        </Link>
        <span className="reihe" style={{ gap: 12 }}>
          <span className="abz la-fach fach-farbe" style={fachStil(fach.slug)}>
            {fach.name}
          </span>
          {fachTyp && <FachTypWahl slug={fach.slug} wert={fachTyp.gesetzt ? fachTyp.typ : null} abgeleitet={fachTyp.abgeleitet} />}
        </span>
        <div className="reihe" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <h1>{thema.titel}</h1>
          <Link href={`/${themaId}`} className="knopf geist klein">
            So sehen es Schüler →
          </Link>
        </div>
        <p className="reihe" style={{ gap: 6 }}>
          <span className="leise klein mono">{datumKurz(thema.datum)}</span>
          {dbThema && <span className="leise klein mono">{kurzIdAnzeigen("T", dbThema.kurzId)}</span>}
          {!thema.sichtbar && <span className="abz leise">Entwurf</span>}
          {kursIds.map((k) => (
            <span key={k} className="abz leise">
              {meineKurse.get(k) ?? `Kurs ${k}`}
            </span>
          ))}
          {kursIds.length === 0 && (
            <>
              <span className="frei-zeile">Deine Schüler:innen sehen das noch nicht.</span>
              <FreigebenKnopf themaId={themaId} kurse={kurse.map((k) => ({ id: k.id, anzeige: k.anzeige }))} />
            </>
          )}
        </p>
      </header>

      <SprungReiter
        label="Bereiche"
        reiter={[
          { id: "seiten", text: "Seiten", zahl: seiten.length },
          { id: "neu", text: "Neue Seite" },
          { id: "material", text: "Material", zahl: material.length },
          ...(dbThema ? [{ id: "einstellungen", text: "Einstellungen" }] : []),
        ]}
      />

      <section id="seiten" className="panel einstellung-bereich">
        <header>
          <h2>Seiten</h2>
        </header>
        <KiAuftraege
          thema={(await schalterAn("wow_momente", ich)) ? thema.titel : null}
          liste={auftraege
            .filter((a) => a.art === "neu")
            .map((a) => ({
              id: a.id,
              status: a.status,
              fehler: a.fehler,
              seiteId: a.seiteId,
              titel: (a.ergebnis as KiErgebnis | null)?.titel ?? VORLAGEN[a.vorlage as keyof typeof VORLAGEN]?.name ?? "Seite",
              hinweis: (a.ergebnis as KiErgebnis | null)?.hinweis ?? "",
              zeit: datumMitZeit(a.erstelltAm),
              vorlage: a.vorlage,
            }))}
        />
        <SeitenListe
          themaId={themaId}
          seiten={seiten.map((s) => ({ id: s.id, titel: s.titel, ordner: s.ordner, sichtbar: s.sichtbar, slug: s.slug, geaendert: datumMitZeit(s.aktualisiertAm), kurzId: s.kurzId }))}
        />
        {dateiSeiten.length > 0 && (
          <details>
            <summary className="leise klein">{dateiSeiten.length} Seiten aus Dateien (nur im Code änderbar)</summary>
            <ul className="klein">
              {dateiSeiten.map((b) => (
                <li key={b.id}>
                  <Link href={`/${b.id}`}>{b.titel}</Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section id="neu" className="panel einstellung-bereich">
        <header>
          <h2>Neue Seite</h2>
        </header>
        <NeueSeite
          themaId={themaId}
          vorlagen={Object.entries(VORLAGEN).map(([id, v]) => ({ id, name: v.name }))}
          material={material.map((m) => materialEintrag(m, false)).map((e) => ({ id: e.id, titel: e.titel, art: e.art, kiLesbar: e.kiLesbar, video: Boolean(e.video), mitschrift: e.mitschrift }))}
          ordner={ordner}
          stimme={await podcastsBereit()}
          ki={{
            aktiv: budget.aktiv,
            grund: budget.grund,
            stand: budget.budget === null ? `Diesen Monat: ${dollar(budget.verbraucht)}` : `Budget: ${dollar(budget.verbraucht)} von ${dollar(budget.budget)}`,
          }}
        />
      </section>

      <section id="material" className="panel einstellung-bereich">
        <header>
          <h2>Material</h2>
        </header>
        <p className="leise klein">
          Deine Unterlagen zu diesem Thema: daraus baut die KI Seiten, und du kannst sie als Bild, Video oder Download auf Seiten einbauen. Schüler sehen
          eine Datei nur, wenn sie auf einer freigegebenen Seite vorkommt. Alles Material:{" "}
          <Link href="/unterricht/material">Mediathek</Link>.
        </p>
        <MaterialHochladen themaId={themaId} accept={MATERIAL_ACCEPT} typenText={MATERIAL_TYPEN_TEXT} maxDateiMb={await maxDateiMb(ich.rolle)} maxVideoMb={await maxVideoMb()} transkriptAn={await transkriptBereit()} />
        <MaterialListe
          liste={material.map((m) => materialEintrag(m, ich.rolle === "admin"))}
        />
      </section>

      {dbThema && (
        <section id="einstellungen" className="panel einstellung-bereich">
          <header>
            <h2>Einstellungen</h2>
          </header>
          <ThemaBearbeiten
            werte={{ themaId, titel: dbThema.titel, datum: dbThema.datum, beschreibung: dbThema.beschreibung, sichtbar: dbThema.sichtbar, nachschlagen: dbThema.nachschlagen }}
          />
        </section>
      )}
      {(await hinweisOffen(ich, "stoffthema")) && <SeitenTour id="stoffthema" />}
    </main>
  );
}
