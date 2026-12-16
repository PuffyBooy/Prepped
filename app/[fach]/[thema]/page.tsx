import SeitenTour from "@/components/SeitenTour";
import FormelsammlungKnopf from "@/components/FormelsammlungKnopf";
import Ikon from "@/components/Ikon";
import { ART_IKON } from "@/components/seite/artIkon";
import { seitenArt } from "@/lib/stile/seite";
import { fachStil } from "@/lib/stile/faecher";
import { istMathe } from "@/lib/formelsammlung";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import MerkStern from "@/components/MerkStern";
import ErklaerKnopf from "@/components/ErklaerKnopf";
import PodcastPlayer from "@/components/PodcastPlayer";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import PlusSperre from "@/components/PlusSperre";
import { plusAnzeige } from "@/lib/plaene";
import { podcastLesen, podcastReparieren } from "@/lib/podcast";
import { podcastsBereit } from "@/lib/stimme";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { abstandText, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import type { Bereich } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { aktiveFunktionen } from "@/lib/schalter";
import { darfThemaBearbeiten } from "@/lib/stoff";
import { inhaltOptionen } from "@/lib/zugang";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
import SprachEinstieg from "@/components/sprachen/SprachEinstieg";
import SchalterBeta from "@/components/SchalterBeta";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { datumIn, TEXTE } from "../texte";
import { TEXTE as ERKLAER_TEXTE } from "@/app/uebungen/erklaeren/texte";
import GemeinsamKarte from "@/components/lernraum/GemeinsamKarte";
import { kiHindernis } from "@/lib/lernraum";
import { istBeta } from "@/lib/schalter";

type Props = { params: Promise<{ fach: string; thema: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fach, thema } = await params;
  const [t, sprache] = await Promise.all([themaLesen(fach, thema, { auchUnsichtbare: true }), spracheAktuell()]);
  return { title: t?.titel ?? TEXTE[sprache].thema };
}

/** Ein Thema mit seinen Bereichen als Kacheln und den Prüfungen, in denen es drankommt. */
export default async function ThemaSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const { fach: fachSlug, thema: themaSlug } = await params;
  const fach = await fachLesen(fachSlug, { demo: Boolean(nutzer.demo) });
  const thema = fach ? await themaLesen(fach.slug, themaSlug, await inhaltOptionen(nutzer)) : null;
  if (!fach || !thema) notFound();
  const { kommend } = aufteilen(
    (await pruefungenLesen(await inhaltOptionen(nutzer))).filter((p) => p.themen.some((x) => x.id === thema.id)),
  );

  const bearbeiten = await darfThemaBearbeiten(nutzer, thema.id);
  // Podcast zum Thema (einmal für alle); beim „Als Nutzer ansehen“ nur anhören
  const [podcastRoh, bereit] = await Promise.all([podcastLesen(thema.id), podcastsBereit()]);
  // ältere Podcasts einmal säubern (Länge/Kapitel in Safari und Firefox), sonst unverändert
  const podcast = podcastRoh?.datei && podcastRoh.status === "fertig" ? await podcastReparieren(podcastRoh) : podcastRoh;
  const verwalten = (nutzer.rolle === "lehrkraft" || nutzer.rolle === "admin") && !nutzer.demo && !nutzer.ansichtVon;
  // Etappe 3: Podcast und eigene Übungen sind Plus (lib/plaene.ts)
  const plus = await plusAnzeige(nutzer);
  const podcastSichtbar = Boolean(podcast?.datei) || (bereit && !nutzer.demo && !nutzer.ansichtVon);
  // Feature-Schalter (lib/schalter.ts): Knöpfe und Kästen abgeschalteter Funktionen fehlen
  const an = await aktiveFunktionen(nutzer);
  // Etappe 11 (Schalter sprachen_trainer): bei Sprach-Fächern der Bereich „Vokabeln & Verben“
  const sprachen = an.has("sprachen_trainer") && (await fachTypLesen(fach)).typ === "sprache";
  // Seiten mit Unterordner (z. B. „Übungen“) gruppiert anzeigen, Seiten ohne Ordner zuerst
  const gruppen: { ordner: string; bereiche: Bereich[] }[] = [];
  for (const b of thema.bereiche) {
    const g = gruppen.find((x) => x.ordner === b.ordner);
    if (g) g.bereiche.push(b);
    else gruppen.push({ ordner: b.ordner, bereiche: [b] });
  }
  gruppen.sort((a, b) => Number(Boolean(a.ordner)) - Number(Boolean(b.ordner)));
  // „Gemeinsam lernen“ (Schalter gemeinsam_lernen, lib/lernraum.ts): Karte rechts neben den Kacheln (Handy: darunter)
  const gemeinsam = an.has("gemeinsam_lernen") && !nutzer.demo && !nutzer.ansichtVon;
  const [kiGrund, gemeinsamBeta] = gemeinsam ? await Promise.all([kiHindernis(nutzer), istBeta("gemeinsam_lernen")]) : [null, false];

  return (
    <main className={`seite thema-seite fach-farbe${gemeinsam ? " seite-breit" : ""}`} style={fachStil(fach.slug)}>
      <header className="stapel" style={{ gap: 8 }}>
        <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
          <p className="kicker brotkrumen">
            <span className="fach-punkt" aria-hidden />
            <Link href="/faecher">{t.faecher}</Link> <span aria-hidden>/</span> <Link href={`/${fach.slug}`}>{fach.name}</Link>
          </p>
          <div className="reihe" style={{ gap: 8 }}>
            {istMathe(fach.slug) && an.has("formelsammlung") && <FormelsammlungKnopf />}
            {bearbeiten && (
              <Link href={`/unterricht/stoff/thema/${fach.slug}/${thema.slug}`} className="knopf geist klein">
                <Ikon name="stift" groesse={16} /> {t.themaBearbeiten}
              </Link>
            )}
          </div>
        </div>
        <div className="reihe" style={{ gap: 8 }}>
          {an.has("pruefungen") && kommend.map((p) => (
            <Link key={p.id} href={`/pruefungen/${p.id}`} className={`abz ${p.art === "Schularbeit" ? "sa" : "test"}`} style={{ textDecoration: "none" }}>
              {p.titel}: {datumIn(sprache, p.datum)} ({meldung(abstandText(p.datum), sprache)})
            </Link>
          ))}
          {!thema.sichtbar && <span className="abzeichen grau">{t.unsichtbarAdmin}</span>}
          <span className="leise klein mono">{datumIn(sprache, thema.datum)}</span>
        </div>
        <div className="reihe" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <h1>
            <span className="mark">{thema.titel}</span>
          </h1>
          <MerkStern eintrag={{ id: thema.id, titel: thema.titel, unter: fach.name, href: `/${fach.slug}/${thema.slug}` }} />
        </div>
        {thema.beschreibung && <p className="lead">{thema.beschreibung}</p>}
        <div className="reihe" style={{ gap: 8 }}>
          {an.has("uebungen") && (
            <Link href={`/uebungen/neu?fach=${fach.slug}&thema=${thema.slug}`} className="knopf geist klein">
              <Ikon name="ziel" groesse={16} /> {t.eigeneUebungen}{plus.plus.ki_uebungen && <PlusAbzeichen titel={plus.titel} />}
            </Link>
          )}
          {!nutzer.ansichtVon && an.has("ki_tutor") && <ErklaerKnopf fach={fach.slug} thema={thema.titel} />}
          {/* „Erklär's mir zurück“ (Schalter erklaer_zurueck, /uebungen/erklaeren) */}
          {!nutzer.ansichtVon && an.has("uebungen") && an.has("erklaer_zurueck") && (
            <Link href={`/uebungen/erklaeren?thema=${encodeURIComponent(thema.id)}`} className="knopf geist klein" title={ERKLAER_TEXTE[sprache].knopfTitel} data-test="einstieg-erklaer-zurueck">
              <Ikon name="mikrofon" groesse={16} /> {ERKLAER_TEXTE[sprache].titel} <SchalterBeta schalter="erklaer_zurueck" />
            </Link>
          )}
        </div>
      </header>

      {an.has("podcast") && (
        <PlusSperre funktion="podcast" erlaubt={plus.frei.podcast || !podcastSichtbar} titel={plus.titel} abzeichen={podcastSichtbar && plus.plus.podcast}>
        <PodcastPlayer
          themaId={thema.id}
          themaTitel={thema.titel}
          podcast={podcast ? { id: podcast.id, status: podcast.status, titel: podcast.titel, dauerSek: podcast.dauerSek, skript: podcast.skript, fehler: podcast.fehler, datei: Boolean(podcast.datei), version: podcast.aktualisiertAm.getTime() } : null}
          bereit={bereit && !nutzer.demo && !nutzer.ansichtVon}
          verwalten={verwalten}
          stimmen={t.stimmen}
        />
        </PlusSperre>
      )}

      {sprachen && <SprachEinstieg href={`/sprachen/${fach.slug}/${thema.slug}`} />}

      <div className={gemeinsam ? "thema-mit-raum" : "stapel"} style={gemeinsam ? undefined : { gap: 24 }}>
      <div className="stapel" style={{ gap: 24, minWidth: 0 }}>
      {thema.bereiche.length === 0 ? (
        <p className="panel leise">{t.keineBereiche}</p>
      ) : (
        gruppen.map((g) => (
          <section key={g.ordner || "-"} className="stapel" style={{ gap: 10 }}>
            {g.ordner && <h2 className="ordner-titel">{g.ordner}</h2>}
            <div className="kacheln">
              {g.bereiche.map((b) => (
                <Link key={b.id} href={`/${fach.slug}/${thema.slug}/${b.slug}`} className="kachel">
                  <span className="symbol" aria-hidden>
                    <Ikon name={ART_IKON[seitenArt(b.slug)]} />
                  </span>
                  <h2>{b.titel}</h2>
                  {b.beschreibung && <span className="leise klein">{b.beschreibung}</span>}
                  {!b.sichtbar && <span className="abzeichen grau">{t.unsichtbarAdmin}</span>}
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
      </div>
      {gemeinsam && <GemeinsamKarte themaId={thema.id} kiGrund={kiGrund} beta={gemeinsamBeta} />}
      </div>

      {nutzer.rolle === "mitglied" && (await hinweisOffen(nutzer, "thema")) && <SeitenTour id="thema" />}
    </main>
  );
}
