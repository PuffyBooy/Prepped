import { StartphaseHinweis } from "@/components/StartphaseHinweis";
import Link from "next/link";
import Countdown from "@/components/Countdown";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import StartFrage from "./StartFrage";
import ErklaerKnopf from "@/components/ErklaerKnopf";
import { abhakenErlaubt, meineBlaetter } from "@/lib/abgaben";
import { faecherLesen, fachNamen } from "@/lib/inhalte";
import { hatLehrkraft, kurseDerLehrkraft, kurseDesSchuelers } from "@/lib/kurse";
import LosLegen from "@/components/LosLegen";
import { losLegenFuer, losLegenUnter } from "@/lib/loslegen";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { postfachLesen } from "@/lib/postfach";
import { abstandText, ART_KURZ, aufteilen, pruefungenLesen, type Pruefung } from "@/lib/pruefungen";
import type { AktuellerNutzer } from "@/lib/session";
import Tour from "@/components/Tour";
import { ErsteSeiteKarte, ErsteSeiteStart, SeiteFertigKarte } from "@/components/ErsteSeiteStart";
import { eigeneLernseite, ersteSeiteStand } from "@/lib/erste-seite";
import { selbstBauenAn } from "@/lib/selbst-bauen";
import { stoffBauListe } from "@/lib/stoff-bau";
import AppHinweis from "@/components/AppHinweis";
import { aktiveFunktionen, schalterAn } from "@/lib/schalter";
import Neuigkeiten from "./Neuigkeiten";
import { neuigkeitenFuer } from "@/lib/neuigkeiten";
import { naechsterSchritt, type Schritt } from "@/lib/heute-naechster-schritt";
import { fehlerOffen, gruss, jetztMs, startStand, zuletztGelernt } from "@/lib/start";
import { setsLesen } from "@/lib/uebungen";
import { datumKurz } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import { schulformFuer } from "@/lib/schulform-server";
import TageszielRing from "@/components/TageszielRing";
import ErsteSchritte from "@/components/ErsteSchritte";
import { ersteSchritteStand } from "@/lib/erste-schritte";
import { dranbleibenStand } from "@/lib/dranbleiben";
import { planVon, startphaseStand } from "@/lib/plaene";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { heuteInWien, kalendertageBis } from "@/lib/zeit";
import { faelligZahl } from "@/lib/fehler-training";
import { TEXTE as TRAINING_TEXTE } from "./uebungen/fehlerheft/training/texte";
import { datumKurzIn, HEUTE_TEXTE } from "./heute-texte";
import KlassenPuls from "@/components/lehrer/KlassenPuls";
import { pulsAnzeige } from "@/lib/klassen-puls";
import "./heute-interaktiv.css";
import "./uebungen/fehlerheft/fehler-training.css";
import { heuteInteraktivLaden } from "./heute-interaktiv-laden";
import { heuteDranLaden } from "./heute-dran-laden";
import "./heute-dran.css";
import type { GesternZeile } from "@/lib/heute-gestern";

const TAG = (sprache: Sprache) => new Intl.DateTimeFormat(SPRACHEN[sprache].intl, { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Vienna" });
const KURZ = (sprache: Sprache) => new Intl.DateTimeFormat(SPRACHEN[sprache].intl, { weekday: "short", day: "numeric", month: "numeric", timeZone: "Europe/Vienna" });

/** Wie lib/start.ts gruss, in der Sprache der Seite */
function grussIn(jetzt: Date, sprache: Sprache) {
  return sprache === "de" ? gruss(jetzt) : HEUTE_TEXTE[sprache].gruss(Number(new Intl.DateTimeFormat("de-AT", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Vienna" }).format(jetzt)));
}

/** Wie lib/pruefungen.ts abstandText, in der Sprache der Seite */
function abstandIn(datum: string, sprache: Sprache) {
  if (sprache === "de") return abstandText(datum);
  const heute = new Date(heuteInWien() + "T00:00:00Z").getTime();
  return HEUTE_TEXTE[sprache].abstand(Math.round((new Date(datum + "T00:00:00Z").getTime() - heute) / 86_400_000));
}

/** Wie lib/pruefungen.ts ART_KURZ bzw. lib/zeit.ts datumKurz, in der Sprache der Seite */
const artIn = (art: Pruefung["art"], sprache: Sprache) => (sprache === "de" ? ART_KURZ[art] : (HEUTE_TEXTE[sprache].art[art] ?? art));
const datumIn = (d: Date | string, sprache: Sprache) => (sprache === "de" ? datumKurz(d) : datumKurzIn(d, SPRACHEN[sprache].intl));

/** „In 3 Tagen“ → „in 3 Tagen“ (nur der erste Buchstabe) */
const klein = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Abgabe-Frist als kurzer Text („Heute“, „Morgen“, „Fr. 21.11.“) – nach Kalendertag in Wien, nicht nach 24 Stunden */
function fristText(d: Date, jetzt: number, sprache: Sprache) {
  const tage = kalendertageBis(d, new Date(jetzt));
  const f = HEUTE_TEXTE[sprache].frist;
  return d.getTime() < jetzt ? f.vorbei : tage < 1 ? f.heute : tage < 2 ? f.morgen : KURZ(sprache).format(d);
}

/** Datum und Uhrzeit der Frist für die Zeile darunter („Do. 1.1., 21:03“), damit „Morgen“ nie allein steht */
function fristDatum(d: Date, sprache: Sprache) {
  return `${KURZ(sprache).format(d)}, ${new Intl.DateTimeFormat(SPRACHEN[sprache].intl, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna" }).format(d)}`;
}

function Kopf({ ich, unter, rechts, sprache, gestern = null }: { ich: AktuellerNutzer; unter: string; rechts?: React.ReactNode; sprache: Sprache; gestern?: GesternZeile | null }) {
  const jetzt = new Date();
  const text = (
    <>
      <span className="leise">{TAG(sprache).format(jetzt)}</span>
      <h1>
        {gestern?.gruss ?? grussIn(jetzt, sprache)}
        {ich.vorname ? (
          <>
            , <span className="mark">{ich.vorname}.</span>
          </>
        ) : (
          "."
        )}
      </h1>
      {/* Schalter „heute_gestern“: Zeile mit Bezug aufs letzte Lernen und Knopf dorthin statt der festen Zeile */}
      {gestern ? (
        <div className="hg-zeile" data-test="heute-gestern" data-art={gestern.art}>
          <p className="lead">{gestern.text}</p>
          {gestern.knopf && (
            <Link href={gestern.knopf.href} className="knopf klein" data-test="heute-gestern-knopf">
              {gestern.knopf.text}
            </Link>
          )}
        </div>
      ) : (
        <p className="lead">{unter}</p>
      )}
      {!ich.demo && <StartphaseHinweis ich={ich} />}
    </>
  );
  // Schüler:innen: Text links, Countdown-Sticker rechts (Etappe 6)
  if (rechts !== undefined)
    return (
      <header className="heute-kopf mit-sticker">
        <div className="heute-kopf-text">{text}</div>
        {rechts}
      </header>
    );
  return <header className="heute-kopf">{text}</header>;
}

/** Schalter „heute_ruhiger“: genau ein nächster Schritt mit einem Knopf */
function NaechsterSchritt({ schritt, sprache }: { schritt: Schritt; sprache: Sprache }) {
  const t = HEUTE_TEXTE[sprache].ruhig;
  const d = schritt.daten;
  const text =
    schritt.art === "abgabe"
      ? { titel: t.abgabe.titel(String(d.titel)), unter: t.abgabe.unter(klein(HEUTE_TEXTE[sprache].frist[Number(d.tage) < 1 ? "heute" : "morgen"])), knopf: t.abgabe.knopf }
      : schritt.art === "pruefung"
        ? { titel: t.pruefung.titel(String(d.titel), String(d.fach)), unter: t.pruefung.unter(klein(HEUTE_TEXTE[sprache].abstand(Number(d.tage)))), knopf: t.pruefung.knopf }
        : schritt.art === "fehler"
          ? { titel: t.fehler.titel(Number(d.n)), unter: t.fehler.unter, knopf: t.fehler.knopf }
          : { titel: t.weiter.titel(String(d.thema)), unter: t.weiter.unter(String(d.fach)), knopf: t.weiter.knopf };
  return (
    <section className="heute-karte heute-schritt" aria-label={t.titel} data-test="heute-schritt" data-art={schritt.art}>
      <div className="heute-schritt-text">
        <span className="leise">{t.titel}</span>
        <b>{text.titel}</b>
        <small>{text.unter}</small>
      </div>
      <Link href={schritt.href} className="knopf" data-test="heute-schritt-knopf">
        {text.knopf}
      </Link>
    </section>
  );
}

function Karte({ titel, mehr, children, className = "" }: { titel: string; mehr?: { href: string; text: string }; children: React.ReactNode; className?: string }) {
  return (
    <section className={`heute-karte ${className}`} aria-label={titel}>
      <div className="heute-karte-kopf">
        <h2>{titel}</h2>
        {mehr && (
          <Link href={mehr.href} className="klein">
            {mehr.text} →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function PruefungZeile({ p, bald = true, sprache }: { p: Pruefung; bald?: boolean; sprache: Sprache }) {
  return (
    <Link href={`/pruefungen/${p.id}`} className="heute-zeile">
      <span className={bald ? "heute-wann lime" : "heute-wann"}>{abstandIn(p.datum, sprache)}</span>
      <span className="heute-was">
        <b>{p.titel || artIn(p.art, sprache)}</b>
        <small>
          {p.fachName} · {datumIn(p.datum, sprache)}
        </small>
      </span>
    </Link>
  );
}

/** Startseite nach dem Login: was heute wichtig ist, je nach Rolle. */
export default async function Heute({ ich, tourZeigen = false }: { ich: AktuellerNutzer; tourZeigen?: boolean }) {
  // Vorladen für den Startphase-Hinweis im Kopf (gleiche Bedingungen wie components/StartphaseHinweis.tsx)
  if (ich.rolle !== "admin" && !ich.demo) void startphaseStand().then((sp) => (sp.aktiv ? planVon(ich) : null)).catch(() => {});
  // Einführung: automatisch nur für neue Accounts, sonst über „Mein Konto → Tour ansehen“ (/?tour=1)
  const [stand, appAn] = await Promise.all([
    startStand(ich.id),
    // Etappe 17 (Schalter „app_installieren“): Hinweis „Prepped als App“ – nicht in der Demo und nicht beim „Ansehen als“
    !ich.demo && !ich.ansichtVon ? schalterAn("app_installieren", ich) : false,
  ]);
  const tour = !ich.ansichtVon && (tourZeigen || stand.tourOffen);
  // Mitmach-Tutorial „Deine erste Seite“ (Schalter „erste_seite“, lib/erste-seite.ts): beim ersten Login statt der Tour
  // ein Fenster mit „erste Seite bauen / kurz umschauen / später“; danach eine Karte „Weitermachen“, bis es fertig ist.
  // „Tour ansehen“ im Konto (/?tour=1) zeigt weiter die Tour.
  const erste = !ich.ansichtVon && !ich.demo ? await ersteSeiteStand(ich) : null;
  // Ein offener Assistent (Entwurf gemerkt) startet nicht wieder von vorn mit dem Fenster, sondern zeigt die Karte.
  const ersteStart = Boolean(erste?.an && tour && !tourZeigen && !erste.fertig && !erste.spaeter && !erste.bauId && !erste.entwurf);
  const ersteKarte = Boolean(erste?.an && !erste.fertig && !ersteStart && (erste.spaeter || erste.bauId || erste.entwurf));
  // Schüler:innen auch ohne Karte: läuft der im Tutorial gestartete Bau noch? (Heute zeigt dann „Wird gerade gebaut“)
  const ersteBau =
    (ersteKarte || ich.rolle === "mitglied") && erste?.bauId
      ? (await stoffBauListe(ich.id, ich.rolle === "lehrkraft" ? {} : { selbst: true })).find((b) => b.id === erste.bauId)?.status
      : undefined;
  const ersteLaeuft = Boolean(ersteBau && ["plant", "baut", "denkt"].includes(ersteBau));
  const ersteGebaut = Boolean(ersteBau && !ersteLaeuft && ersteBau !== "fehler" && ersteBau !== "verworfen");
  // „Was ist neu?“ nicht gleichzeitig mit der Einführung
  const neu = ich.ansichtVon || tour ? [] : neuigkeitenFuer(ich.rolle, stand.erstelltAm, stand.neuigkeitenGelesen);
  const oben = neu.length ? <Neuigkeiten liste={neu} /> : null;
  const appHinweis = appAn ? <AppHinweis /> : null;
  const app = (
    <>
      {ersteKarte && <ErsteSeiteKarte lehrkraft={ich.rolle === "lehrkraft"} laeuft={ersteLaeuft} />}
      {appHinweis}
    </>
  );
  const sprache = await spracheAktuell();
  return (
    <>
      {ich.rolle === "mitglied" ? (
        <FuerSchueler
          ich={ich}
          oben={oben}
          app={appHinweis}
          erste={{ karte: ersteKarte, laeuft: ersteLaeuft, gebaut: ersteGebaut, assistent: Boolean(erste?.an && !erste.fertig) }}
          sprache={sprache}
          tour={tour}
        />
      ) : (
        <FuerLehrkraft ich={ich} oben={oben} app={app} sprache={sprache} />
      )}
      {ersteStart && (ich.rolle === "mitglied" || ich.rolle === "lehrkraft") ? (
        <ErsteSeiteStart rolle={ich.rolle} vorname={ich.vorname ?? ""} wissen={await tourWissen(ich)} />
      ) : (
        tour && <Tour rolle={ich.rolle} vorname={ich.vorname ?? ""} erzwungen={tourZeigen} wissen={await tourWissen(ich)} />
      )}
    </>
  );
}

/** Für die Tour: welche Funktionen an sind (Schritte zu abgeschalteten fallen weg) und ob es eine Lehrkraft gibt */
async function tourWissen(ich: AktuellerNutzer) {
  const [an, mitLehrkraft] = await Promise.all([aktiveFunktionen(ich), ich.rolle === "mitglied" ? hatLehrkraft(ich.id) : true]);
  return { funktionen: [...an], mitLehrkraft };
}

/** Stand des Tutorials „Deine erste Seite“ für Heute: Karte „Weitermachen“ fällig, Bau läuft bzw. fertig, Assistent noch offen */
type ErsteSeiteHeute = { karte: boolean; laeuft: boolean; gebaut: boolean; assistent: boolean };

async function FuerSchueler({
  ich,
  oben,
  app,
  erste,
  sprache,
  tour,
}: {
  ich: AktuellerNutzer;
  oben: React.ReactNode;
  app: React.ReactNode;
  erste: ErsteSeiteHeute;
  sprache: Sprache;
  tour: boolean;
}) {
  const t = HEUTE_TEXTE[sprache];
  const eigenesKonto = !ich.ansichtVon && !ich.demo;
  // Selbst bauen (lib/selbst-bauen.ts): die erste Aufgabe ist die Lernseite aus dem Heft, danach die Karte „… ist fertig“
  const selbstBauen = eigenesKonto && (await selbstBauenAn(ich));
  // alles gleichzeitig; was voneinander abhängt, hängt mit .then direkt dran
  const faecherUndPruefungen = inhaltOptionen(ich).then((optionen) => Promise.all([faecherLesen(optionen), pruefungenLesen(optionen)]));
  const kurseListe = kurseDesSchuelers(ich.id);
  const ruhig = await schalterAn("heute_ruhiger", ich);
  const [[faecher, pruefungen], blaetter, kurse, fehler, sets, zuletzt, mitteilungen, ziel, fehlerDran, eigene] = await Promise.all([
    faecherUndPruefungen,
    meineBlaetter(ich.id),
    kurseListe,
    fehlerOffen(ich.id),
    setsLesen(ich.id),
    faecherUndPruefungen.then(([f]) => zuletztGelernt(ich.id, f)),
    kurseListe.then((k) => mitteilungenLesen(k.map((x) => x.id), 14)),
    // Etappe 14: Tagesziel (Schalter „tagesziel“) als Zeile in der Kachel „Üben“
    ich.ansichtVon ? null : schalterAn("tagesziel", ich).then((an) => (an ? dranbleibenStand(ich.id) : null)),
    // Fehler-Training (Schalter „fehler_training“): wie viele Fehler heute wieder dran sind
    ich.ansichtVon ? 0 : schalterAn("fehler_training", ich).then((an) => (an ? faelligZahl(ich.id) : 0)),
    // PA-004: die zuletzt selbst gebaute Lernseite (Karte „… ist fertig“, Weiterlernen, Schritt „Erste Fragen“)
    selbstBauen ? eigeneLernseite(ich.id) : null,
  ]);
  // Ausbau interaktives Lernen (heute_gestern, plan_anpassen, fehler_revanche): app/heute-interaktiv-laden.tsx
  const interaktiv = await heuteInteraktivLaden(ich, { zuletzt, fehlerDran, tour, sprache });
  const jetzt = jetztMs();
  // Ausbau interaktiv (Schalter „klassen_puls“): „12 aus deiner Klasse haben heute schon für Mathe geübt.“
  const puls = await pulsAnzeige(ich, (await faecherUndPruefungen)[0]);
  const pulsKarte = puls && <KlassenPuls {...puls} tag={heuteInWien()} />;
  const kommend = aufteilen(pruefungen).kommend.slice(0, 4);
  const offen = blaetter
    .filter((b) => !b.stand.erfuellt && abhakenErlaubt(b.blatt))
    .sort((a, b) => (a.blatt.frist?.getTime() ?? Infinity) - (b.blatt.frist?.getTime() ?? Infinity))
    .slice(0, 4);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const naechste = kommend[0];
  const abstand = naechste ? abstandIn(naechste.datum, sprache) : "";
  // „Erste Schritte“ (lib/erste-schritte.ts): nur für das eigene Konto, bis alles erledigt oder ausgeblendet ist
  const schritte = eigenesKonto ? await ersteSchritteStand(ich.id, { sets: sets.length, kommendePruefungen: kommend.length, selbstBauen }) : null;
  const schritteZeigen = Boolean(schritte && !schritte.ausgeblendet);
  // Karte „Deine Seite … ist fertig“ (PA-004): sobald eine eigene Seite da ist und nichts mehr gebaut wird – bis die ersten
  // Fragen beantwortet sind oder sie weggeklickt wird. Nicht für ältere Konten („*“).
  const fertigKarte = Boolean(eigene && schritte && !schritte.alt && !schritte.uebung && !schritte.fertigKarteWeg && !erste.laeuft);
  // Karte „Weitermachen“ nur, bis die Seite aus dem Tutorial fertig ist (dann „… ist fertig“); neben „Erste Schritte“ ohne lime Knopf
  const weiterKarte = erste.karte && !(erste.gebaut && eigene);
  // Schritt „Lernseite aus deinem Heft“: zum Assistenten, solange er offen ist, sonst zu „+ Hochladen“
  const fotoArt = !selbstBauen ? "mitschrift" : erste.laeuft && !schritte?.foto ? "laeuft" : "bauen";
  const schrittZiele = { foto: erste.assistent ? "/erste-seite" : "/hochladen", ...(eigene ? { uebung: eigene.href } : {}) };
  // noch nichts gelernt (kein Thema geöffnet, kein Set, keine Frage beantwortet): leere Statistik nicht als ersten Block
  const nichtsGelernt = zuletzt.length === 0 && sets.length === 0 && !schritte?.uebung;
  const schritteOffen = schritte && !schritte.ausgeblendet ? [schritte.klasse, schritte.foto, schritte.uebung, schritte.pruefung].filter((x) => !x).length : 0;
  // Dranbleiben (zeit_plan, bereit_tests, wochenziel): app/heute-dran-laden.tsx – ohne Plan, solange fast alle „Erste Schritte“ offen sind
  // Schalter „heute_ruhiger“: ein klarer nächster Schritt – nicht bei ganz neuen Konten (dort gibt es „Erste Schritte“) und nicht in der Tour
  const heuteTag = new Date(heuteInWien() + "T00:00:00Z").getTime();
  const schritt =
    ruhig && !tour && schritteOffen < 3
      ? naechsterSchritt({
          abgabe: offen[0]?.blatt.frist ? { titel: offen[0].blatt.titel, href: `/abgaben/${offen[0].blatt.id}`, tage: kalendertageBis(offen[0].blatt.frist, new Date(jetzt)) } : null,
          pruefung: naechste ? { titel: naechste.titel || artIn(naechste.art, sprache), fach: naechste.fachName, href: naechste.quelle === "admin" ? `/uebungen/neu?pruefung=${naechste.id}` : "/uebungen/neu", tage: Math.round((new Date(naechste.datum + "T00:00:00Z").getTime() - heuteTag) / 86_400_000) } : null,
          fehlerDran,
          zuletzt: zuletzt[0] ? { thema: zuletzt[0].thema.titel, fach: zuletzt[0].fach.name, href: zuletzt[0].bereich ? `/${zuletzt[0].bereich.id}` : `/${zuletzt[0].thema.id}` } : null,
        })
      : null;
  const dran = await heuteDranLaden(ich, { kommend: aufteilen(pruefungen).kommend, zuletzt, faecher, sets, revanche: interaktiv.revanche, sprache, neuesKonto: schritteOffen >= 3 });
  const unter = naechste
    ? t.unter.naechste(naechste.titel || artIn(naechste.art, sprache), naechste.fachName, abstand)
    : offen.length
      ? t.unter.blaetter(offen.length)
      : schritteOffen === 4 && selbstBauen
        ? t.unter.willkommenBauen
        : t.unter.nichts;
  const vorschlaege = [
    naechste ? t.vorschlag.pruefung(naechste.titel || artIn(naechste.art, sprache), naechste.fachName) : null,
    zuletzt[0] ? t.vorschlag.erklaer(zuletzt[0].thema.titel) : null,
  ].filter((x): x is string => Boolean(x));
  // Schulform (lib/schulform.ts): höchstens ein Vorschlag dazu und nur, wenn noch Platz ist – die Seite soll ruhig bleiben
  if (vorschlaege.length < 2) {
    const schulform = await schulformFuer(ich);
    const extra = schulform === "htl" || schulform === "hak" ? t.vorschlag.programmieren : schulform === "ahs" ? t.vorschlag.matura : null;
    if (extra) vorschlaege.push(extra);
  }

  return (
    <main className="seite seite-breit heute heute-schueler">
      <Kopf ich={ich} unter={unter} rechts={naechste ? <Countdown p={naechste} sprache={sprache} /> : null} sprache={sprache} gestern={interaktiv.gestern} />
      {schritt && <NaechsterSchritt schritt={schritt} sprache={sprache} />}
      {!ruhig && pulsKarte}
      {fertigKarte && eigene && <SeiteFertigKarte titel={eigene.titel} href={eigene.href} />}
      {weiterKarte && <ErsteSeiteKarte lehrkraft={false} laeuft={erste.laeuft} leise={schritteZeigen} />}
      {app}
      {interaktiv.hinweis}
      {!nichtsGelernt && !ruhig && dran}
      {/* auch bei 0 offenen Schritten: die Karte zeigt sich dann nur einmal, wenn der letzte Schritt gerade erst erledigt wurde (Idee 2) */}
      {schritte && schritteZeigen && <ErsteSchritte erledigt={schritte} nutzer={ich.id} ziele={schrittZiele} fotoArt={fotoArt} />}
      {!ich.ansichtVon && (
        <section className="heute-tutor" aria-label={t.fragTutor}>
          <div className="heute-karte-kopf">
            <h2>{t.fragTutor}</h2>
            <Link href="/chats" className="mehr-link">
              {t.meineChats}
              <Ikon name="pfeil" groesse={16} />
            </Link>
          </div>
          <StartFrage vorschlaege={vorschlaege} />
        </section>
      )}

      <div className="heute-raster drei">
        <Karte titel={t.alsNaechstes} mehr={{ href: "/pruefungen", text: t.allePruefungen }}>
          {kommend.length === 0 && offen.length === 0 ? (
            <LeerZustand
              ikon="kalender"
              titel={t.nochNichtsGeplant}
              text={t.leer}
              knopf={ich.ansichtVon || ich.demo ? { href: "/pruefungen", text: t.allePruefungen } : { href: "/pruefungen/eintragen", text: t.pruefungEintragen, ikon: "plus" }}
              neben={schritte && !schritte.klasse ? { href: "/gruppen/beitreten", text: t.klasseBeitreten } : undefined}
            />
          ) : (
            <div className="heute-liste">
              {offen.map((b) => (
                <Link key={`b${b.blatt.id}`} href={`/abgaben/${b.blatt.id}`} className="heute-zeile">
                  <span className="heute-wann">{b.blatt.frist ? fristText(b.blatt.frist, jetzt, sprache) : t.offen}</span>
                  <span className="heute-was">
                    <b>{b.blatt.titel}</b>
                    <small>
                      {b.blatt.frist ? `${fristDatum(b.blatt.frist, sprache)} · ` : ""}
                      {t.abgabeZeile(b.stand.erledigt, b.stand.noetig)}
                      {b.klasseName ? ` · ${b.klasseName}` : ""}
                    </small>
                  </span>
                </Link>
              ))}
              {kommend.map((p, i) => (
                <PruefungZeile key={p.id} p={p} bald={i === 0} sprache={sprache} />
              ))}
            </div>
          )}
        </Karte>

        <Karte titel={t.weiterlernen} mehr={{ href: "/faecher", text: t.alleFaecher }}>
          {zuletzt.length === 0 && eigene ? (
            // PA-004: die selbst gebaute Seite, auch wenn sie noch nie als Lernseite geöffnet wurde
            <div className="heute-liste" data-test="heute-weiter-eigene">
              <Link href={eigene.href} className="heute-zeile">
                <span className="heute-symbol" aria-hidden>
                  {faecher.find((f) => f.slug === eigene.fach)?.symbol || <Ikon name="faecher" />}
                </span>
                <span className="heute-was">
                  <b>{eigene.titel}</b>
                  <small>{[faecher.find((f) => f.slug === eigene.fach)?.name, t.selbstGebaut].filter(Boolean).join(" · ")}</small>
                </span>
                <Ikon name="weiter" className="heute-pfeil" />
              </Link>
            </div>
          ) : zuletzt.length === 0 ? (
            <LeerZustand ikon="faecher" text={t.nochNichtsAngefangen} knopf={{ href: "/faecher", text: t.fachAussuchen }} />
          ) : (
            <div className="heute-liste">
              {zuletzt.map(({ thema, fach, bereich }) => (
                <Link key={thema.id} href={bereich ? `/${bereich.id}` : `/${thema.id}`} className="heute-zeile">
                  <span className="heute-symbol" aria-hidden>
                    {fach.symbol || <Ikon name="faecher" />}
                  </span>
                  <span className="heute-was">
                    <b>{thema.titel}</b>
                    <small>
                      {fach.name}
                      {bereich ? t.weiterBei(bereich.titel) : ""}
                    </small>
                  </span>
                  <Ikon name="weiter" className="heute-pfeil" />
                </Link>
              ))}
            </div>
          )}
        </Karte>

        <Karte titel={t.ueben} mehr={{ href: "/uebungen", text: t.alleUebungen }}>
          <div className="heute-knoepfe">
            <Link href={naechste?.quelle === "admin" ? `/uebungen/neu?pruefung=${naechste.id}` : "/uebungen/neu"} className="heute-gross">
              <span className="ikon-kachel lime" aria-hidden>
                <Ikon name="ziel" />
              </span>
              <span>
                <b>
                  {t.neuesSet} <PlusAbzeichen />
                </b>
                <small>{naechste ? t.fuer(naechste.titel || artIn(naechste.art, sprache), naechste.fachName) : t.ausStoff}</small>
              </span>
              <Ikon name="weiter" className="heute-pfeil" />
            </Link>
            {zuletzt[0] && !ruhig && (
              <ErklaerKnopf fach={zuletzt[0].fach.slug} thema={zuletzt[0].thema.titel} className="heute-gross">
                <span className="ikon-kachel" aria-hidden>
                  <Ikon name="mikrofon" />
                </span>
                <span>
                  <b>{t.erklaerMir}</b>
                  <small>{t.erklaeren(zuletzt[0].thema.titel)}</small>
                </span>
                <Ikon name="weiter" className="heute-pfeil" />
              </ErklaerKnopf>
            )}
            {ziel && (
              <Link href="/uebungen/dranbleiben" className="heute-gross" data-test="heute-tagesziel">
                <span className="ikon-kachel" aria-hidden>
                  <TageszielRing prozent={ziel.prozent} ist={ziel.ziel.art === "minuten" ? ziel.heute.minuten : ziel.heute.aufgaben} ziel={ziel.ziel.menge} art={ziel.ziel.art} groesse={36} />
                </span>
                <span>
                  <b>{t.tagesziel}</b>
                  <small>
                    {ziel.heute.erreicht ? t.geschafft : `${ziel.prozent} %`} · {t.serie(ziel.serie)}
                  </small>
                </span>
                <Ikon name="weiter" className="heute-pfeil" />
              </Link>
            )}
            <Link href="/uebungen/fehlerheft" className="heute-gross">
              <span className="ikon-kachel" aria-hidden>
                <Ikon name="stift" />
              </span>
              <span>
                <b>{t.fehlerheft}</b>
                <small>{t.fehlerOffen(fehler)}</small>
              </span>
              <Ikon name="weiter" className="heute-pfeil" />
            </Link>
            {fehlerDran > 0 && !interaktiv.revanche && (
              <Link href="/uebungen/fehlerheft/training" className="heute-zeile" data-test="heute-fehler-training">
                <span className="heute-wann lime">{TRAINING_TEXTE[sprache].startKarteTitel}</span>
                <span className="heute-was">
                  <b>{TRAINING_TEXTE[sprache].startKarte(fehlerDran)}</b>
                </span>
                <Ikon name="weiter" className="heute-pfeil" />
              </Link>
            )}
          </div>
          {sets.length > 0 && !ruhig && (
            <div className="heute-liste">
              {sets.slice(0, 3).map((s) => (
                <Link key={s.id} href={`/uebungen/${s.id}`} className="heute-zeile">
                  <span className="heute-symbol" aria-hidden>
                    <Ikon name="ueben" />
                  </span>
                  <span className="heute-was">
                    <b>{s.titel}</b>
                    <small>{t.setStatus(s.status, s.anzahl)}</small>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Karte>

        {mitteilungen.length > 0 && (
          <Karte titel={t.mitteilungen} mehr={{ href: "/postfach?art=mitteilung", text: t.postfach }}>
            <div className="heute-liste">
              {mitteilungen.slice(0, 3).map((m) => (
                <div key={m.id} className="heute-mitteilung">
                  <small>
                    {kursName.get(m.kursId) ?? t.kurs} · {m.von} · {datumIn(m.erstelltAm, sprache)}
                  </small>
                  <p>{m.text}</p>
                </div>
              ))}
            </div>
          </Karte>
        )}
      </div>
      {/* PA-005: für ganz neue Konten (noch nichts gelernt) stehen Wochenziel und Co. unten statt als erster Block */}
      {(nichtsGelernt || ruhig) && dran}
      {ruhig && pulsKarte}
      {oben}
    </main>
  );
}

async function FuerLehrkraft({ ich, oben, app, sprache }: { ich: AktuellerNutzer; oben: React.ReactNode; app: React.ReactNode; sprache: Sprache }) {
  const [kurseAlle, pruefungen, postfach] = await Promise.all([
    fachNamen().then((namen) => kurseDerLehrkraft(ich, namen)),
    inhaltOptionen(ich).then(pruefungenLesen),
    ich.ansichtVon ? Promise.resolve([]) : postfachLesen(ich),
  ]);
  // Admin sieht hier nur Kurse, in denen er selbst unterrichtet – alle Kurse stehen im Admin-Bereich
  const kurse = ich.rolle === "admin" ? kurseAlle.filter((k) => k.lehrkraefte.some((l) => l.id === ich.id)) : kurseAlle;
  const neu = postfach.filter((e) => e.neu);
  const l = HEUTE_TEXTE[sprache].lehrkraft;
  // Unter /pruefungen sehen Lehrkräfte alle Prüfungen der Schule – hier nur die der eigenen Kurse und die ohne Kurs (für alle/Klassen)
  const meineKursIds = new Set(kurse.map((k) => k.id));
  const kommend = aufteilen(pruefungen.filter((p) => !p.kursId || meineKursIds.has(p.kursId))).kommend.slice(0, 4);
  // „So legst du los“ (lib/loslegen.ts): solange offen, zählt der Untertitel die offenen Schritte
  const los = await losLegenFuer(ich, kurse);
  const unter = los
    ? losLegenUnter(los)
    : neu.length
      ? l.postfachNeu(neu.length)
      : kommend[0]
        ? l.naechste(kommend[0].titel || artIn(kommend[0].art, sprache), kommend[0].fachName, klein(abstandIn(kommend[0].datum, sprache)))
        : l.allesErledigt;

  return (
    <main className="seite seite-breit heute">
      <Kopf ich={ich} unter={unter} sprache={sprache} />
      {app}
      {oben}
      {/* Etappe 6.3: der Tutor ist für Lehrkräfte nachrangig – nur im Menü, keine Frage-Eingabe auf der Übersicht */}
      {los && <LosLegen stand={los} />}

      <div className="heute-raster">
        <Karte titel={l.postfach} mehr={{ href: "/postfach", text: l.allesAnsehen }}>
          {neu.length === 0 ? (
            <p className="leise">{l.nichtsNeues}</p>
          ) : (
            <div className="heute-liste">
              {neu.slice(0, 5).map((e) => (
                <Link key={e.id} href={e.href} className="heute-zeile">
                  <span className="heute-symbol" aria-hidden>
                    <Ikon name={e.art === "frage" ? "frage" : e.art === "wunsch" ? "wuensche" : e.art === "einreichung" ? "einreichungen" : e.art === "vorschlag" ? "stoff" : "postfach"} />
                  </span>
                  <span className="heute-was">
                    <b>{meldung(e.titel, sprache)}</b>
                    <small>{meldung(e.text, sprache)}</small>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Karte>

        {/* ohne Kurs steht „Kurs anlegen“ schon in „So legst du los“ */}
        {(kurse.length > 0 || !los) && (
          <Karte titel={l.meineKurse} mehr={{ href: "/unterricht", text: l.unterricht }}>
            {kurse.length === 0 ? (
              <p className="leise">
                {l.keineKurse} <Link href="/unterricht/kurs-neu">{l.kursAnlegen}</Link> {l.oderBeispiel}{" "}
                <Link href="/unterricht#kurse">{l.beispielkurs}</Link>
                {l.ausprobieren}
              </p>
            ) : (
              <div className="heute-liste">
                {kurse.slice(0, 6).map((k) => (
                  <Link key={k.id} href={`/unterricht/kurs/${k.id}`} className="heute-zeile">
                    <span className="heute-symbol" aria-hidden>
                      <Ikon name="kurse" />
                    </span>
                    <span className="heute-was">
                      <b>{k.anzeige}</b>
                      <small>
                        {l.themen(k.themen.length)}
                        {k.klassen.length ? ` · ${k.klassen.map((x) => x.name).join(", ")}` : ""}
                      </small>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Karte>
        )}

        <Karte titel={l.naechstePruefungen} mehr={{ href: "/pruefungen", text: l.alle }}>
          {kommend.length === 0 ? (
            <p className="leise">{l.keinePruefungen}</p>
          ) : (
            <div className="heute-liste">
              {kommend.map((p) => (
                <PruefungZeile key={p.id} p={p} sprache={sprache} />
              ))}
            </div>
          )}
        </Karte>

        <Karte titel={l.schnell}>
          <div className="heute-knoepfe">
            <Link href="/unterricht/stoff" className="heute-gross">
              <Ikon name="stoff" />
              <span>
                <b>{l.lernseite}</b>
                <small>{l.lernseiteUnter}</small>
              </span>
            </Link>
            <Link href="/unterricht" className="heute-gross">
              <Ikon name="stift" />
              <span>
                <b>{l.blatt}</b>
                <small>{l.blattUnter}</small>
              </span>
            </Link>
            <Link href="/unterricht/termine" className="heute-gross">
              <Ikon name="termine" />
              <span>
                <b>{l.termine}</b>
                <small>{l.termineUnter}</small>
              </span>
            </Link>
            {ich.rolle === "admin" ? (
              <Link href="/admin" className="heute-gross">
                <Ikon name="einstellungen" />
                <span>
                  <b>{l.admin}</b>
                  <small>{l.adminUnter}</small>
                </span>
              </Link>
            ) : (
              <Link href="/unterricht/einladungen" className="heute-gross">
                <Ikon name="einladungen" />
                <span>
                  <b>{l.einladen}</b>
                  <small>{l.einladenUnter}</small>
                </span>
              </Link>
            )}
          </div>
        </Karte>
      </div>
    </main>
  );
}
