import Ikon from "@/components/Ikon";
import VorschlagKnopf from "./VorschlagKnopf";
import { themaInfosLesen } from "@/lib/kurse";
import type { Metadata } from "next";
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
import Tutor from "@/components/Tutor";
import { hinweisOffen } from "@/lib/start";
import { chatAufbewahrungLesen, tageslimitFuer } from "@/lib/einstellungen";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import ErgebnisSammler from "@/components/bloecke/ErgebnisSammler";
import { bloeckeFlach, verwendeteMaterialien, type SeitenBlock } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { seitenaufruf } from "@/lib/db/schema";
import { bereichLesen, fachLesen } from "@/lib/inhalte";
import { materialInfos } from "@/lib/material";
import { seiteRohLesen } from "@/lib/stoff";
import { nutzerPflicht } from "@/lib/session";
import { fragenHeute, tutorEinstellungenLesen } from "@/lib/tutor";
import { tutorSpracheBereit } from "@/lib/tutor-sprache";
import { inhaltOptionen } from "@/lib/zugang";
import { plusAnzeige } from "@/lib/plaene";
import PlusSperre from "@/components/PlusSperre";
import { seitenInfo } from "@/lib/stile/seite";
import { fachStil } from "@/lib/stile/faecher";
import SeitenLeiste from "@/components/seite/SeitenLeiste";
import SeitenKopf from "@/components/seite/SeitenKopf";
import GleichUeben from "@/components/seite/GleichUeben";
import FehlerMelden, { KiHinweis } from "@/components/FehlerMelden";
import { themaKiInfo } from "@/lib/meldungen";
import { istBeta, schalterAn } from "@/lib/schalter";
import ChallengeProbetest from "@/components/challenge/ChallengeProbetest";
import { challengeFuerSeite } from "@/lib/challenges";
import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import { darfGruppenSeiteBearbeiten } from "@/lib/baukasten-schueler";
import LernAnsichten from "@/components/ansichten/LernAnsichten";
import { ansichtenPruefen, istAnsicht, startAnsicht, FACH_TYP_ANSICHT } from "@/lib/ansichten";
import { ansichtLesen } from "@/lib/ansichten-speicher";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
import { fachTypStil } from "@/lib/fach-typ";
import { MatheInteraktiv } from "@/components/bloecke/mathe-kontext";
import { FaecherBausteineAn } from "@/components/bloecke/faecher-kontext";

type Props = {
  params: Promise<{ fach: string; thema: string; bereich: string }>;
  searchParams: Promise<{ chat?: string; challenge?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fach, thema, bereich } = await params;
  const g = await bereichLesen(fach, thema, bereich, { auchUnsichtbare: true });
  return { title: g ? `${g.bereich.titel} · ${g.thema.titel}` : "Bereich" };
}

/**
 * Ein Bereich (z. B. Lernkarten): oben die Leiste mit Zurück-Knopf zum Thema,
 * darunter die HTML-Datei, rechts unten der KI-Tutor.
 */
export default async function BereichSeite({ params, searchParams }: Props) {
  const nutzer = await nutzerPflicht();
  const { fach: fachSlug, thema: themaSlug, bereich: bereichSlug } = await params;
  const fach = await fachLesen(fachSlug);
  const gefunden = fach ? await bereichLesen(fach.slug, themaSlug, bereichSlug, await inhaltOptionen(nutzer)) : null;
  if (!fach || !gefunden) notFound();
  const { thema, bereich } = gefunden;

  const [limit, gestellt, einwilligung, chatTage] = await Promise.all([
    tageslimitFuer(nutzer.id),
    fragenHeute(nutzer.id),
    kiEinwilligungLesen(nutzer.id),
    chatAufbewahrungLesen(),
  ]);
  const unsichtbar = !thema.sichtbar || !bereich.sichtbar;
  // ?chat=12: gespeichertes Gespräch gleich öffnen (von „Meine Tutor-Chats“)
  const startChat = Number.parseInt((await searchParams).chat ?? "", 10) || null;
  // Etappe 5: ?challenge=12 – Probetest im Rahmen einer Challenge der Gruppe (lib/challenges.ts prüft Schalter, Mitglied, Seite)
  const challengeId = Number.parseInt((await searchParams).challenge ?? "", 10) || 0;

  // Seite aus dem Baukasten: direkt anzeigen, mit Layout-Blöcken (Seiten aus Dateien laufen im Rahmen über /api/inhalt)
  const seite = bereich.quelle === "seite" && bereich.seiteId ? await seiteRohLesen(bereich.seiteId) : null;
  const challenge = seite && challengeId && !nutzer.ansichtVon ? await challengeFuerSeite(nutzer, challengeId, seite.id) : null;
  const challengeBeta = challenge ? await istBeta("challenges") : true;
  // Etappe 17: Abruf des Service Workers zum Offline-Speichern (public/sw.js) ist kein Besuch
  const offlineAbruf = (await headers()).get("x-prepped-offline") === "1";
  if (seite && !nutzer.ansichtVon && !offlineAbruf) await db.insert(seitenaufruf).values({ userId: nutzer.id, themaId: bereich.id });
  const materialien = seite ? await materialInfos(verwendeteMaterialien(bloeckeFlach(seite.bloecke))) : {};
  // Lehrkräfte (nicht Admin) auf allgemeinem Stoff: Änderung vorschlagen statt selbst ändern
  const vorschlagen = nutzer.rolle === "lehrkraft" && !nutzer.demo && !(await themaInfosLesen()).get(thema.id)?.besitzerId;
  // Etappe 5 (Schalter baukasten_schueler): Gruppen-Lernstoff – wer hochgeladen hat und Gruppen-Admins bearbeiten im Baukasten
  const gruppenBearbeiten = seite ? await darfGruppenSeiteBearbeiten(nutzer, seite) : null;
  // Text zum Vorlesen (höchstens ca. 30 Minuten Sprechzeit)
  const vorleseText = (await bereichTextLesen(bereich).catch(() => "")).slice(0, 30_000);
  // Hörfassung der Seite (ElevenLabs): alle hören sie, erstellen/neu erzeugen nur Lehrkräfte und Admin
  const lehrkraft = nutzer.rolle !== "mitglied" && !nutzer.demo && !nutzer.ansichtVon;
  const [hoer, stimmeBereit] = seite ? await Promise.all([podcastLesen(thema.id, seite.id), podcastsBereit()]) : [null, false];

  const optionen = await inhaltOptionen(nutzer);
  // Etappe 3: Plus (Hörfassung, Foto/Mündlich im Tutor) – lib/plaene.ts
  const plus = await plusAnzeige(nutzer);
  const hoerSichtbar = Boolean(hoer?.datei) || (stimmeBereit && lehrkraft);
  // Feature-Schalter (lib/schalter.ts): Podcast und KI-Tutor können abgeschaltet sein
  const [podcastAn, tutorAn] = await Promise.all([schalterAn("podcast", nutzer), schalterAn("ki_tutor", nutzer)]);
  const info = await seitenInfo(
    fach,
    thema,
    bereich,
    {
      vorname: nutzer.vorname,
      nachname: nutzer.nachname,
      name: nutzer.benutzername,
    },
    optionen,
  );
  const frist =
    info.pruefung && info.pruefung.tage >= 0
      ? `${info.pruefung.art === "Sonstiges" ? info.pruefung.titel : info.pruefung.art} ${info.pruefung.tage === 0 ? "heute" : info.pruefung.tage === 1 ? "morgen" : `in ${info.pruefung.tage} Tagen`}`
      : null;
  const artName = info.reiter.find((r) => r.aktiv)?.titel ?? bereich.titel;
  // Etappe 4: Hinweis „Von KI erstellt“ (thema_info.ki) und Knopf „Fehler melden“ (Schalter fehler_melden; nicht in der Demo, nicht beim „Ansehen als“)
  // Etappe 17: „Prepped als App“ – diese Seite fürs Lesen ohne Netz speichern (nicht in der Demo, nicht beim „Ansehen als“)
  const [kiInfo, melden, offline] = await Promise.all([
    themaKiInfo(thema.id),
    !nutzer.demo && !nutzer.ansichtVon ? schalterAn("fehler_melden", nutzer) : false,
    !nutzer.demo && !nutzer.ansichtVon ? schalterAn("app_installieren", nutzer) : false,
  ]);

  // Etappe 10 (Schalter lernseiten_ansichten): Umschalter Spickzettel/Kapitel/Zeitstrahl, ruhige Farbregel mit der
  // Akzentfarbe des Fach-Typs (lib/fach-typ.ts). Nicht im Rahmen einer Challenge (dort bleibt der Probetest wie er ist).
  const ansichten = seite && !challenge && (await schalterAn("lernseiten_ansichten", nutzer)) ? await ansichtenDaten(nutzer.id, seite, fach) : null;
  // Etappe 11 (Schalter sprachen_trainer): bei Sprach-Fächern „Vokabeln & Verben“ in „Gleich üben“
  const sprachen = seite && (await schalterAn("sprachen_trainer", nutzer)) && (await fachTypLesen(fach)).typ === "sprache" ? `/sprachen/${fach.slug}/${thema.slug}` : null;
  // Etappe 12 (Schalter mathe_interaktiv): Mathe-Bausteine interaktiv, sonst als Text (Aufgabe + Lösung)
  const mathe = seite ? await schalterAn("mathe_interaktiv", nutzer) : false;
  // Etappe 13 (Schalter faecher_bausteine): Fach-Bausteine als Übung – ohne Schalter als Text
  const faecherAn = seite ? await schalterAn("faecher_bausteine", nutzer) : false;

  return (
    <main
      className={`thema-layout fach-farbe${ansichten ? " ansicht-ruhig" : ""}`}
      style={ansichten ? fachTypStil(ansichten.typ) : fachStil(fach.slug)}
      data-art={info.bereich.art}
      data-fach-typ={ansichten?.typ}
    >
      <SeitenLeiste info={info} unsichtbar={unsichtbar}>
        {vorschlagen && <VorschlagKnopf themaId={thema.id} seiteId={seite?.id ?? null} />}
        {gruppenBearbeiten && seite && (
          <Link href={`/baukasten/${seite.id}`} className="knopf geist klein" title="Diese Seite im Baukasten nachbessern (für die ganze Gruppe)">
            <Ikon name="stift" groesse={15} />
            Seite nachbessern <SchalterBeta schalter="baukasten_schueler" titel="Neu: Lernstoff der Gruppe selbst nachbessern" />
          </Link>
        )}
        {melden && <FehlerMelden fach={fach.slug} thema={thema.slug} bereich={bereich.slug} />}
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
      {kiInfo.ki && <KiHinweis />}
      {seite ? (
        <MatheInteraktiv an={mathe}>
        <FaecherBausteineAn an={faecherAn}>
        <div className="bk-scroll">
          <div className="lern-seite">
            <SeitenKopf
              fach={fach.name}
              kicker={[thema.titel, artName]}
              titel={bereich.titel}
              vorspann={bereich.beschreibung || undefined}
              frist={frist}
              schluessel={`prepped-seite-${bereich.id}`}
            />
            <div className="raster">
              <div className="bk-rahmen">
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
                    stimmen={{ a: "Lehrerin", b: "Schüler" }}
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
                )}
              </div>
              <GleichUeben info={info} tutor={!nutzer.ansichtVon && tutorAn} sprachen={sprachen} />
            </div>
          </div>
        </div>
        </FaecherBausteineAn>
        </MatheInteraktiv>
      ) : (
        <ThemenRahmen src={`/api/inhalt/${fach.slug}/${thema.slug}/${bereich.slug}/index.html`} titel={bereich.titel} />
      )}
      {/* Tutor-Chats sind privat – beim „Als Nutzer ansehen“ gibt es keinen Tutor */}
      {!nutzer.ansichtVon && tutorAn && (
        <Tutor
          bereichId={bereich.id}
          titel={thema.titel}
          uebrigStart={Math.max(0, limit - gestellt)}
          limit={limit}
          eingerichtet={(await tutorEinstellungenLesen()).apiKeyVorhanden}
          startChat={startChat}
          einwilligung={einwilligung.erteilt}
          kiAnbieter={(await kiAnbieterLesen()).name}
          chatTage={chatTage}
          knopfHinweis={await hinweisOffen(nutzer, "tutor-knopf")}
          stimme={!nutzer.demo && (await tutorSpracheBereit())}
          plus={plus}
          kiZaehler={await schalterAn("baukasten_modi", nutzer)}
        />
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
