import Ikon from "@/components/Ikon";
import VorschlagKnopf from "./VorschlagKnopf";
import { themaInfosLesen } from "@/lib/kurse";
import type { Metadata } from "next";
import { kiMeta } from "@/lib/ki-kennzeichnung";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import OfflineMerken from "@/components/OfflineMerken";
import MerkStern from "@/components/MerkStern";
import PodcastPlayer from "@/components/PodcastPlayer";
import Vorlesen from "@/components/Vorlesen";
import { podcastLesen } from "@/lib/podcast";
import { podcastsBereit } from "@/lib/stimme";
import { bereichTextLesen } from "@/lib/inhalt-text";
import ThemenRahmen from "@/components/ThemenRahmen";
import TutorSeitenchat from "@/components/TutorSeitenchat";
import { FunktionGenutzt } from "@/components/NutzungPunkt";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import ErgebnisSammler from "@/components/bloecke/ErgebnisSammler";
import { bloeckeFlach, verwendeteMaterialien, type SeitenBlock } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { seitenaufruf } from "@/lib/db/schema";
import { bereichLesen, fachLesen } from "@/lib/inhalte";
import { materialInfos } from "@/lib/material";
import { seiteRohLesen } from "@/lib/stoff";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";
import { plusAnzeige } from "@/lib/plaene";
import PlusSperre from "@/components/PlusSperre";
import { seitenInfo } from "@/lib/stile/seite";
import { fachStil } from "@/lib/stile/faecher";
import SeitenLeiste from "@/components/seite/SeitenLeiste";
import SeitenKopf from "@/components/seite/SeitenKopf";
import GleichUeben from "@/components/seite/GleichUeben";
import RatgeberKarten from "@/components/seite/RatgeberKarten";
import FehlerMelden, { KiHinweis } from "@/components/FehlerMelden";
import { themaKiInfo } from "@/lib/meldungen";
import { istBeta, schalterAn } from "@/lib/schalter";
import ChallengeProbetest from "@/components/challenge/ChallengeProbetest";
import { challengeFuerSeite } from "@/lib/challenges";
import Link from "next/link";
import FunktionsTipp from "@/components/FunktionsTipp";
import SchalterBeta from "@/components/SchalterBeta";
import { darfGruppenSeiteBearbeiten } from "@/lib/baukasten-schueler";
import LernAnsichten from "@/components/ansichten/LernAnsichten";
import { ansichtenPruefen, istAnsicht, startAnsicht, FACH_TYP_ANSICHT } from "@/lib/ansichten";
import { ansichtLesen } from "@/lib/ansichten-speicher";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
import { fachTypStil } from "@/lib/fach-typ";
import { MatheInteraktiv } from "@/components/bloecke/mathe-kontext";
import { FaecherBausteineAn } from "@/components/bloecke/faecher-kontext";
import { SimulationenAn } from "@/components/bloecke/simulation-kontext";
import { PhysikAn, PHYSIK_AUS } from "@/components/bloecke/physik-kontext";
import { physikSchalter } from "@/lib/physik-schalter";
import { ChemieAn } from "@/components/bloecke/chemie-kontext";
import { CodeAn, DatenbankAn } from "@/components/bloecke/code-kontext";
import { KarteNetzAn } from "@/components/bloecke/karte-netz-kontext";
import { BilderBausteineAn } from "@/components/bloecke/bilder-kontext";
import { LernenInteraktiv } from "@/components/bloecke/LernenInteraktiv";
import { NaechsterSchrittRahmen } from "@/components/ueben/NaechsterSchritt";
import { naechsterSchrittDaten } from "@/lib/naechster-schritt-server";
import { FehlerSerie, FokusLeiste, FokusSitzung } from "@/components/ueben/FokusSitzung";
import { kiSperre } from "@/lib/eltern";
import { unklarMarkiert } from "@/lib/unklar";
import { kiFuerSchuleErlaubt } from "@/lib/schul-verwaltung";
import { spracheAktuell } from "@/lib/sprache-server";
import { reiterTitel, TEXTE as SEITE_TEXTE } from "@/components/seite/texte";
import { TEXTE } from "../../texte";
import { TafelKnopf, TafelModus } from "@/components/seite/Tafel";
import GanzesBeispiel from "@/components/ganzes-beispiel/GanzesBeispiel";
import { ganzesBeispielDaten } from "@/lib/ganzes-beispiel-server";

type Props = {
  params: Promise<{ fach: string; thema: string; bereich: string }>;
  searchParams: Promise<{ chat?: string; challenge?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fach, thema, bereich } = await params;
  const [g, sprache] = await Promise.all([bereichLesen(fach, thema, bereich, { auchUnsichtbare: true }), spracheAktuell()]);
  // AI Act Art. 50: KI-Stoff (thema_info.ki) auch maschinenlesbar kennzeichnen (lib/ki-kennzeichnung.ts)
  const ki = g ? (await themaKiInfo(g.thema.id)).ki : false;
  return { title: g ? `${g.bereich.titel} · ${g.thema.titel}` : TEXTE[sprache].bereich, ...kiMeta(ki) };
}

/**
 * Ein Bereich (z. B. Lernkarten): oben die Leiste mit Zurück-Knopf zum Thema,
 * darunter die HTML-Datei, rechts unten der KI-Tutor.
 */
export default async function BereichSeite({ params, searchParams }: Props) {
  const nutzer = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const { fach: fachSlug, thema: themaSlug, bereich: bereichSlug } = await params;
  // Leistung: unabhängige Abfragen gleichzeitig statt nacheinander (die Seite hatte ~20 Runden zur Datenbank hintereinander)
  const [fach, optionen] = await Promise.all([fachLesen(fachSlug, { demo: Boolean(nutzer.demo) }), inhaltOptionen(nutzer)]);
  const gefunden = fach ? await bereichLesen(fach.slug, themaSlug, bereichSlug, optionen) : null;
  if (!fach || !gefunden) notFound();
  const { thema, bereich } = gefunden;

  const unsichtbar = !thema.sichtbar || !bereich.sichtbar;
  // Seite aus dem Baukasten: direkt anzeigen, mit Layout-Blöcken (Seiten aus Dateien laufen im Rahmen über /api/inhalt)
  const seiteP = bereich.quelle === "seite" && bereich.seiteId ? seiteRohLesen(bereich.seiteId) : Promise.resolve(null);
  const suche = searchParams;
  // Etappe 5: ?challenge=12 – Probetest im Rahmen einer Challenge der Gruppe (lib/challenges.ts prüft Schalter, Mitglied, Seite)
  const challengeP = Promise.all([seiteP, suche]).then(([seite, sp]) => {
    const challengeId = Number.parseInt(sp.challenge ?? "", 10) || 0;
    return seite && challengeId && !nutzer.ansichtVon ? challengeFuerSeite(nutzer, challengeId, seite.id) : null;
  });
  // Hörfassung der Seite (ElevenLabs): alle hören sie, erstellen/neu erzeugen nur Lehrkräfte und Admin
  const lehrkraft = nutzer.rolle !== "mitglied" && !nutzer.demo && !nutzer.ansichtVon;
  const [
    sp,
    seite,
    challenge,
    challengeBeta,
    materialien,
    vorschlagen,
    gruppenBearbeiten,
    vorleseText,
    [hoer, stimmeBereit],
    plus,
    [podcastAn, tutorAn],
    info,
    [kiInfo, melden, offline],
    ansichten,
    sprachen,
    mathe,
    faecherAn,
    lernen,
  ] = await Promise.all([
    suche,
    seiteP,
    challengeP,
    challengeP.then((challenge) => (challenge ? istBeta("challenges") : true)),
    seiteP.then((seite) => (seite ? materialInfos(verwendeteMaterialien(bloeckeFlach(seite.bloecke))) : {})),
    // Lehrkräfte (nicht Admin) auf allgemeinem Stoff: Änderung vorschlagen statt selbst ändern
    nutzer.rolle === "lehrkraft" && !nutzer.demo ? themaInfosLesen().then((infos) => !infos.get(thema.id)?.besitzerId) : false,
    // Etappe 5 (Schalter baukasten_schueler): Gruppen-Lernstoff – wer hochgeladen hat und Gruppen-Admins bearbeiten im Baukasten
    seiteP.then((seite) => (seite ? darfGruppenSeiteBearbeiten(nutzer, seite) : null)),
    // Text zum Vorlesen (höchstens ca. 30 Minuten Sprechzeit)
    bereichTextLesen(bereich)
      .catch(() => "")
      .then((t) => t.slice(0, 30_000)),
    seiteP.then((seite) => (seite ? Promise.all([podcastLesen(thema.id, seite.id), podcastsBereit()]) : Promise.all([null, false]))),
    // Etappe 3: Plus (Hörfassung, Foto/Mündlich im Tutor) – lib/plaene.ts
    plusAnzeige(nutzer),
    // Feature-Schalter (lib/schalter.ts): Podcast und KI-Tutor können abgeschaltet sein
    Promise.all([schalterAn("podcast", nutzer), schalterAn("ki_tutor", nutzer)]),
    seitenInfo(
      fach,
      thema,
      bereich,
      {
        vorname: nutzer.vorname,
        nachname: nutzer.nachname,
        name: nutzer.benutzername,
      },
      optionen,
    ),
    // Etappe 4: Hinweis „Von KI erstellt“ (thema_info.ki) und Knopf „Fehler melden“ (Schalter fehler_melden; nicht in der Demo, nicht beim „Ansehen als“)
    // Etappe 17: „Prepped als App“ – diese Seite fürs Lesen ohne Netz speichern (nicht in der Demo, nicht beim „Ansehen als“)
    Promise.all([
      themaKiInfo(thema.id),
      !nutzer.demo && !nutzer.ansichtVon ? schalterAn("fehler_melden", nutzer) : false,
      !nutzer.demo && !nutzer.ansichtVon ? schalterAn("app_installieren", nutzer) : false,
    ]),
    // Etappe 10 (Schalter lernseiten_ansichten): Umschalter Spickzettel/Kapitel/Zeitstrahl, ruhige Farbregel mit der
    // Akzentfarbe des Fach-Typs (lib/fach-typ.ts). Nicht im Rahmen einer Challenge (dort bleibt der Probetest wie er ist).
    Promise.all([seiteP, challengeP]).then(async ([seite, challenge]) =>
      seite && !challenge && (await schalterAn("lernseiten_ansichten", nutzer)) ? ansichtenDaten(nutzer.id, seite, fach) : null,
    ),
    // Etappe 11 (Schalter sprachen_trainer): bei Sprach-Fächern „Vokabeln & Verben“ in „Gleich üben“
    seiteP.then(async (seite) =>
      seite && (await schalterAn("sprachen_trainer", nutzer)) && (await fachTypLesen(fach)).typ === "sprache" ? `/sprachen/${fach.slug}/${thema.slug}` : null,
    ),
    // Etappe 12 (Schalter mathe_interaktiv): Mathe-Bausteine interaktiv, sonst als Text (Aufgabe + Lösung)
    seiteP.then((seite) => (seite ? schalterAn("mathe_interaktiv", nutzer) : false)),
    // Etappe 13 (Schalter faecher_bausteine): Fach-Bausteine als Übung – ohne Schalter als Text
    seiteP.then((seite) => (seite ? schalterAn("faecher_bausteine", nutzer) : false)),
    // Schalter lernen_interaktiv: „Erst raten, dann aufdecken“ interaktiv; „Erklär's mir anders“ nur, wenn die Person die KI
    // jetzt nutzen darf (Tutor an, nicht „Ansehen als“/Demo/Challenge, Schule erlaubt KI, unter 14 mit Eltern-OK)
    Promise.all([seiteP, challengeP]).then(async ([seite, challenge]) => {
      if (!seite || !(await schalterAn("lernen_interaktiv", nutzer))) return { an: false, ki: false };
      if (challenge || nutzer.ansichtVon || nutzer.demo || !(await schalterAn("ki_tutor", nutzer))) return { an: true, ki: false };
      const [sperre, schule] = await Promise.all([kiSperre(nutzer), nutzer.rolle === "admin" ? true : kiFuerSchuleErlaubt(nutzer.id)]);
      return { an: true, ki: !sperre && schule };
    }),
    // Etappe 17: Abruf des Service Workers zum Offline-Speichern (public/sw.js) ist kein Besuch
    Promise.all([seiteP, headers()]).then(async ([seite, h]) => {
      if (seite && !nutzer.ansichtVon && h.get("x-prepped-offline") !== "1") await db.insert(seitenaufruf).values({ userId: nutzer.id, themaId: bereich.id });
    }),
  ]);
  // Schalter simulationen: Baustein „Simulation“ interaktiv, sonst als Text
  const simulationenAn = seite ? await schalterAn("simulationen", nutzer) : false;
  // Schalter naechster_schritt: ein Vorschlag unter dem ausgewerteten Quiz (nächstes Thema, Fehler wiederholen, nochmal)
  const schritt = seite && !challenge ? await naechsterSchrittDaten(nutzer, { fach: fach.slug, themen: [thema.id] }) : null;
  // Schalter fokus_sitzung: Fokus-Leiste beim Quiz der Lernseite (erst, wenn eine Sitzung läuft); nur Schüler:innen, nicht in einer Challenge
  const fokusAn = Boolean(seite && !challenge && nutzer.rolle === "mitglied" && !nutzer.ansichtVon && (await schalterAn("fokus_sitzung", nutzer)));
  // Schalter ratgeber_karten (Tipps zum Lernen unten, nicht in einer Challenge) und seite_ruhiger (weniger Doppeltes rechts)
  const [ratgeberAn, ruhigAn] = seite ? await Promise.all([!challenge && schalterAn("ratgeber_karten", nutzer), schalterAn("seite_ruhiger", nutzer)]) : [false, false];
  // Paket C Physik: Bausteine bewegung, kraefte, welle interaktiv, sonst als Text
  const physikAn = seite ? await physikSchalter(nutzer) : PHYSIK_AUS;
  // Schalter molekuel / reaktionsgleichung: Chemie-Bausteine interaktiv, sonst als Text
  const molekuelAn = seite ? await schalterAn("molekuel", nutzer) : false;
  const reaktionAn = seite ? await schalterAn("reaktionsgleichung", nutzer) : false;
  // Schalter code_feld: Code-Feld interaktiv (Code läuft nur im Browser), sonst Aufgabe und Lösung als Text
  const codeAn = seite ? await schalterAn("code_feld", nutzer) : false;
  // Schalter sql_uebung / er_diagramm: SQL-Übung und ER-Diagramm interaktiv (SQL läuft nur im Browser), sonst als Text
  const [sqlAn, erAn] = seite ? await Promise.all([schalterAn("sql_uebung", nutzer), schalterAn("er_diagramm", nutzer)]) : [false, false];
  // Schalter karte und begriffsnetz (Paket D): Bausteine interaktiv, sonst als Text
  const karteAn = seite ? await schalterAn("karte", nutzer) : false;
  const begriffsnetzAn = seite ? await schalterAn("begriffsnetz", nutzer) : false;
  // Schalter bild_antippen / bilder_quiz: Bilder-Bausteine interaktiv, sonst Bild + Liste bzw. Fragen mit Lösung
  const [bildAntippenAn, bilderQuizAn] = seite ? await Promise.all([schalterAn("bild_antippen", nutzer), schalterAn("bilder_quiz", nutzer)]) : [false, false];
  // Schalter tafel_modus: Knopf „Tafel“ – die Erklärung Schritt für Schritt im Vollbild (nur Bausteinseiten, nicht in einer Challenge)
  const tafel = seite && !challenge && (await schalterAn("tafel_modus", nutzer)) ? { beta: await istBeta("tafel_modus") } : null;
  // Schalter ganzes_beispiel: Knopf „Ganzes Beispiel durchrechnen“ am Ende des Inhalts (nur wenn die Person die KI darf; nicht in einer Challenge)
  const ganzesBeispiel = seite && !challenge ? await ganzesBeispielDaten(nutzer) : null;
  // Schalter unklar_markieren: „Unklar?“ unter Bausteinen (nur echte Lernseite, nicht „Ansehen als“/Demo/Challenge) – mit
  // den Bausteinen, die die Person schon markiert hat (lib/unklar.ts)
  const unklar =
    seite && !challenge && !nutzer.ansichtVon && !nutzer.demo && (await schalterAn("unklar_markieren", nutzer)) ? { seiteId: seite.id, markiert: await unklarMarkiert(nutzer.id, seite.id) } : null;
  // ?chat=12: gespeichertes Gespräch gleich öffnen (von „Meine Tutor-Chats“)
  const startChat = Number.parseInt(sp.chat ?? "", 10) || null;
  const hoerSichtbar = Boolean(hoer?.datei) || (stimmeBereit && lehrkraft);
  const frist =
    info.pruefung && info.pruefung.tage >= 0
      ? t.frist(info.pruefung.art === "Sonstiges" ? info.pruefung.titel : t.art(info.pruefung.art), info.pruefung.tage)
      : null;
  const aktiverReiter = info.reiter.find((r) => r.aktiv);
  const artName = aktiverReiter ? reiterTitel(aktiverReiter, SEITE_TEXTE[sprache]) : bereich.titel;

  return (
    <main
      className={`thema-layout fach-farbe${ansichten ? " ansicht-ruhig" : ""}`}
      style={ansichten ? fachTypStil(ansichten.typ) : fachStil(fach.slug)}
      data-art={info.bereich.art}
      data-fach-typ={ansichten?.typ}
      data-ki-erstellt={kiInfo.ki ? "true" : undefined}
    >
      <FunktionGenutzt funktion="lernseite" />
      <SeitenLeiste info={info} unsichtbar={unsichtbar}>
        {vorschlagen && <VorschlagKnopf themaId={thema.id} seiteId={seite?.id ?? null} />}
        {gruppenBearbeiten && seite && (
          <Link href={`/baukasten/${seite.id}`} className="knopf geist klein" title={t.nachbessernTitel}>
            <Ikon name="stift" groesse={15} />
            {t.nachbessern} <SchalterBeta schalter="baukasten_schueler" titel={t.nachbessernNeu} />
          </Link>
        )}
        {melden && <FehlerMelden fach={fach.slug} thema={thema.slug} bereich={bereich.slug} />}
        {tafel && <TafelKnopf />}
        <Vorlesen text={vorleseText} />
        <MerkStern
          klein
          eintrag={{
            id: bereich.id,
            titel: `${bereich.titel}: ${thema.titel}`,
            unter: fach.name,
            href: `/${fach.slug}/${thema.slug}/${bereich.slug}`,
          }}
        />
      </SeitenLeiste>
      {offline && <OfflineMerken />}
      {(kiInfo.ki || kiInfo.selbstGeteilt) && <KiHinweis geteilt={kiInfo.selbstGeteilt} />}
      {seite ? (
        <MatheInteraktiv an={mathe}>
        <FaecherBausteineAn an={faecherAn}>
        <SimulationenAn an={simulationenAn}>
        <PhysikAn an={physikAn}>
        <ChemieAn molekuel={molekuelAn} reaktion={reaktionAn}>
        <CodeAn an={codeAn}>
        <DatenbankAn sql={sqlAn} er={erAn}>
        <KarteNetzAn karte={karteAn} begriffsnetz={begriffsnetzAn}>
        <BilderBausteineAn antippen={bildAntippenAn} quiz={bilderQuizAn}>
        <LernenInteraktiv an={lernen.an} tutor={lernen.ki ? { fach: fach.slug, thema: thema.titel } : null} unklar={unklar} ganzesBeispiel={Boolean(ganzesBeispiel)}>
        {tafel && <TafelModus bloecke={seite.bloecke} materialien={materialien} titel={bereich.titel} beta={tafel.beta} />}
        <div className="bk-scroll">
          <div className="lern-seite">
            <SeitenKopf
              fach={fach.name}
              kicker={[thema.titel, artName]}
              titel={bereich.titel}
              vorspann={bereich.beschreibung || undefined}
              frist={frist}
              schluessel={`prepped-seite-${bereich.id}`}
              fachSlug={fach.slug}
            />
            <FokusRahmen
              an={fokusAn}
              thema={{ id: thema.id, titel: thema.titel }}
              hilfe={{
                erklaert: info.reiter.find((r) => r.art === "stoff" && !r.aktiv)?.href ?? null,
                leichter: `/uebungen/neu?${new URLSearchParams({ fach: fach.slug, thema: thema.slug, schwierigkeit: "leicht" })}`,
              }}
              beta={fokusAn && (await istBeta("fokus_sitzung"))}
            >
            <div className="raster">
              <div className="bk-rahmen">
                {fokusAn && <FokusLeiste mobil />}
                {/* Ergebnisse der Übungen: Falsches landet im Fehlerheft (nur Schüler:innen, nicht beim „Als Nutzer ansehen“) */}
                {podcastAn && (
                  <PlusSperre funktion="podcast" erlaubt={plus.frei.podcast || !hoerSichtbar} titel={plus.titel} abzeichen={hoerSichtbar && plus.plus.podcast}>
                  <PodcastPlayer
                    themaId={thema.id}
                    themaTitel={bereich.titel}
                    seiteId={seite.id}
                    podcast={
                      hoer
                        ? {
                            id: hoer.id,
                            status: hoer.status,
                            titel: hoer.titel,
                            dauerSek: hoer.dauerSek,
                            skript: hoer.skript,
                            fehler: hoer.fehler,
                            datei: Boolean(hoer.datei),
                            version: hoer.aktualisiertAm.getTime(),
                          }
                        : null
                    }
                    bereit={stimmeBereit && lehrkraft}
                    verwalten={lehrkraft}
                    stimmen={t.stimmen}
                  />
                  </PlusSperre>
                )}
                {challenge ? (
                  <ChallengeProbetest
                    challenge={challenge}
                    beta={challengeBeta}
                    quelle={nutzer.rolle === "mitglied" && !nutzer.ansichtVon ? `seite:${seite.id}` : null}
                    kiQuelle={!nutzer.demo && !nutzer.ansichtVon ? `seite:${seite.id}` : null}
                  >
                    <BloeckeAnzeige bloecke={seite.bloecke} materialien={materialien} />
                  </ChallengeProbetest>
                ) : (
                <NaechsterSchrittRahmen daten={schritt}>
                <ErgebnisSammler
                  quelle={nutzer.rolle === "mitglied" && !nutzer.ansichtVon ? `seite:${seite.id}` : null}
                  kiQuelle={!nutzer.demo && !nutzer.ansichtVon ? `seite:${seite.id}` : null}
                >
                  {ansichten ? (
                    <LernAnsichten
                      seiteId={seite.id}
                      bloecke={seite.bloecke}
                      materialien={materialien}
                      start={ansichten.start}
                      verfuegbar={ansichten.verfuegbar}
                      vorschlag={ansichten.vorschlag}
                      merken={!nutzer.ansichtVon}
                    />
                  ) : (
                    <BloeckeAnzeige bloecke={seite.bloecke} materialien={materialien} />
                  )}
                </ErgebnisSammler>
                </NaechsterSchrittRahmen>
                )}
                {ganzesBeispiel && <GanzesBeispiel bereichId={bereich.id} schrittLoesen={ganzesBeispiel.schrittLoesen} />}
                {fokusAn && <FehlerSerie />}
                {ratgeberAn && <RatgeberKarten info={info} />}
                <FunktionsTipp ort="lernseite" ich={nutzer} />
              </div>
              <GleichUeben info={info} tutor={!nutzer.ansichtVon && tutorAn} sprachen={sprachen} oben={fokusAn ? <FokusLeiste /> : null} ruhig={ruhigAn} />
            </div>
            </FokusRahmen>
          </div>
        </div>
        </LernenInteraktiv>
        </BilderBausteineAn>
        </KarteNetzAn>
        </DatenbankAn>
        </CodeAn>
        </ChemieAn>
        </PhysikAn>
        </SimulationenAn>
        </FaecherBausteineAn>
        </MatheInteraktiv>
      ) : (
        <ThemenRahmen src={`/api/inhalt/${fach.slug}/${thema.slug}/${bereich.slug}/index.html`} titel={bereich.titel} umfrage={{ bezug: bereich.id, fach: fach.slug }} />
      )}
      {/* Tutor-Chats sind privat – beim „Als Nutzer ansehen“ gibt es keinen Tutor */}
      {/* Seitenchat zur Lernseite (components/TutorSeitenchat.tsx lädt Limit, Einwilligung, Stimme …) */}
      {!nutzer.ansichtVon && tutorAn && (
        <TutorSeitenchat nutzer={nutzer} an bereichId={bereich.id} titel={thema.titel} startChat={startChat} knopfHinweis plus={plus} />
      )}
    </main>
  );
}

/** Etappe 10: Fach-Typ, mögliche Ansichten und Start-Ansicht einer Lernseite (gewählt → KI-Vorschlag → Fach-Typ) */
async function ansichtenDaten(userId: string, seite: { id: number; bloecke: SeitenBlock[]; ansichtVorschlag: string | null }, fach: { slug: string; name: string }) {
  const [{ typ }, gewaehlt] = await Promise.all([fachTypLesen(fach), ansichtLesen(userId, seite.id)]);
  const p = ansichtenPruefen(seite.bloecke);
  const verfuegbar = { spickzettel: p.spickzettel, kapitel: p.kapitel, zeitstrahl: p.zeitstrahl };
  const vorschlag = istAnsicht(seite.ansichtVorschlag) ? seite.ansichtVorschlag : FACH_TYP_ANSICHT[typ];
  return { typ, verfuegbar, start: startAnsicht({ gewaehlt, vorschlag: seite.ansichtVorschlag, typ, verfuegbar }), vorschlag: verfuegbar[vorschlag].an ? vorschlag : null };
}

/** Schalter fokus_sitzung: Kontext der Fokus-Sitzung um Aufgaben und rechte Spalte – aus = nur die Kinder */
function FokusRahmen({ an, children, ...rest }: { an: boolean; children: React.ReactNode } & Omit<React.ComponentProps<typeof FokusSitzung>, "children" | "nurWennLaeuft">) {
  return an ? (
    <FokusSitzung {...rest} nurWennLaeuft>
      {children}
    </FokusSitzung>
  ) : (
    children
  );
}
