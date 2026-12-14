import type { Metadata } from "next";
import Link from "next/link";
import Auswahl from "@/components/Auswahl";
import Avatar from "@/components/Avatar";
import Ikon, { type IkonName } from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import GruppenKalender from "@/components/GruppenKalender";
import { FunktionGenutzt } from "@/components/NutzungPunkt";
import PruefungKarte from "@/components/PruefungKarte";
import WerLerntWas from "@/components/WerLerntWas";
import ChallengeAbschnitt from "@/components/challenge/ChallengeAbschnitt";
import { Blockieren, Melden } from "@/components/MeldenBlockieren";
import { blockierteIds } from "@/lib/blockieren";
import { qrSvg } from "@/lib/einladungen";
import { offizielleKlassenDerPerson, schuljahrVon } from "@/lib/gruppen";
import { faecherLesen, fachNamen } from "@/lib/inhalte";
import { hatLehrkraft, kurseDerKlasse, themaInfosLesen } from "@/lib/kurse";
import { lehrerFragenLesen } from "@/lib/lehrerfragen";
import { seitenUrl } from "@/lib/mail";
import { groesseText, mitschriftenLesen } from "@/lib/mitschriften";
import { aufteilen, pruefungenLesen, type Pruefung } from "@/lib/pruefungen";
import { kalenderPruefungen, themenZurWahl } from "@/lib/pruefungskalender";
import { istBeta, schalterAn } from "@/lib/schalter";
import { schuelerUploadAn } from "@/lib/schueler-upload";
import { nutzerPflicht } from "@/lib/session";
import { gruppenThemen, lernenZeigenLesen, werLerntWas } from "@/lib/wer-lernt-was";
import { spracheAktuell } from "@/lib/sprache-server";
import { inhaltOptionen } from "@/lib/zugang";
import { gruppeAusLink, sucheText } from "@/lib/gruppen-link";
import { gruppenPfad } from "@/lib/kurz-id";
import { personBild } from "@/lib/avatar";
import { offeneAnfragenDerGruppe } from "@/lib/gruppen-anfrage";
import GruppenPassHinweis from "../GruppenPassHinweis";
import { Einladen, GruppeBearbeiten, MitgliedKnoepfe, PruefungEintragen, PruefungLoeschen, Verlassen } from "../Teile";
import { NameEinladen } from "../NameEinladen";
import GruppeTeilen from "./Teilen";
import KlassenPuls from "@/components/lehrer/KlassenPuls";
import { pulsAnzeige } from "@/lib/klassen-puls";
import { heuteInWien } from "@/lib/zeit";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].gruppe.meta };
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; fach?: string }> };

/**
 * Übersicht einer Gruppe (oder Klasse): nächste Prüfung oben, darunter die Fächer, Kalender, Wünsche & Fragen, Dateien,
 * Archiv (vergangene Prüfungen nach Schuljahr) und die Mitglieder. Suche und Fach-Filter über ?q= und ?fach=.
 * Etappe 4: „Lernstoff der Gruppe“ (Themen aus dem Schüler-Upload, thema_info.klasse_id) und – mit Schalter
 * „schueler_upload“ und Recht „beitragen“ – der Weg zu „Unterlagen hochladen“ (/gruppen/[id]/hochladen).
 * Wer was sehen und ändern darf: lib/gruppen.ts (gruppenRechte) – Fremde bekommen „nicht gefunden“.
 */
export default async function GruppenUebersicht({ params, searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sp = await searchParams;
  const z = await gruppeAusLink(ich, (await params).id, "", sucheText(sp));
  const { g, rolle, rechte, verknuepft } = z;
  const pfad = gruppenPfad(g);
  const q = (sp.q ?? "").trim().slice(0, 100);
  const fachFilter = (sp.fach ?? "").slice(0, 60);
  const istGruppe = g.art === "gruppe";
  // Suche und Filter (Fach) – gelten für Prüfungen, Wünsche, Fragen, Dateien und den Lernstoff der Gruppe
  const passtFach = (fach: string | null) => !fachFilter || fach === fachFilter;
  const passtText = (...texte: (string | null | undefined)[]) => !q || texte.some((t) => t?.toLowerCase().includes(q.toLowerCase()));
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const t = tx.gruppe;
  const wort = t.wort(istGruppe);

  const optionen = await inhaltOptionen(ich);
  // Prüfungen: die der Gruppe/Klasse, der verknüpften Klasse und (bei Klassen) der Kurse dieser Klassen
  const klassenIds = new Set([g.id, ...(verknuepft ? [verknuepft.id] : [])]);
  const [alle, namen, faecher, kurse, kurseVerknuepft, fragen, dateien, meineKlassen, infos, uploadAn, mitLehrkraft] = await Promise.all([
    pruefungenLesen(optionen),
    fachNamen(),
    faecherLesen(optionen),
    istGruppe ? Promise.resolve([]) : kurseDerKlasse(g.id),
    verknuepft ? kurseDerKlasse(verknuepft.id) : Promise.resolve([]),
    lehrerFragenLesen(ich.id, { klasseId: g.id, demo: ich.demo }),
    mitschriftenLesen(ich.id, { klasseId: g.id }),
    rechte.verknuepfen ? offizielleKlassenDerPerson(ich.id) : Promise.resolve([]),
    themaInfosLesen(),
    istGruppe && rechte.beitragen ? schuelerUploadAn(ich) : Promise.resolve(false),
    // „Fragen für den Lehrer“ nur, wenn es eine Lehrkraft gibt (Schüler:innen ohne Lehrkraft sehen es nicht)
    ich.rolle === "mitglied" ? hatLehrkraft(ich.id) : Promise.resolve(true),
  ]);
  // Lernstoff der Gruppe: freigegebene Themen aus dem Schüler-Upload (lib/zugang.ts zeigt sie nur Mitgliedern und dem Admin)
  const gruppenStoff = faecher
    .flatMap((f) => f.themen.filter((t) => t.sichtbar && infos.get(t.id)?.klasseId === g.id).map((t) => ({ id: t.id, titel: t.titel, href: `/${f.slug}/${t.slug}`, fach: f.slug, fachName: f.name })))
    .filter((t) => passtFach(t.fach) && passtText(t.titel, t.fachName))
    .sort((a, b) => a.fachName.localeCompare(b.fachName, "de") || a.titel.localeCompare(b.titel, "de"));
  const kursIds = new Set([...kurse, ...kurseVerknuepft].map((k) => k.id));
  const pruefungen = alle.filter((p) => p.klassen.some((k) => klassenIds.has(k.id)) || (p.kursId !== null && kursIds.has(p.kursId)));

  // Suche und Filter (Fach) – gelten für Prüfungen, Wünsche, Fragen und Dateien
  const passt = (fach: string | null, ...texte: (string | null | undefined)[]) => passtFach(fach) && passtText(...texte);
  const gefiltert = pruefungen.filter((p) => passt(p.fach, p.titel, p.notiz, p.fachName, p.art, ...p.themen.map((t) => t.titel)));
  const { kommend, frueher } = aufteilen(gefiltert);
  const naechste = kommend[0] ?? null;
  // Etappe 5: Prüfungskalender (Countdown, Monat, „Mein Lernplan“) und „Wer lernt was“ (nur Mitglieder einer Gruppe)
  const [kalenderAn, lernenAn] = await Promise.all([schalterAn("pruefungskalender", ich), istGruppe && rolle ? schalterAn("wer_lernt_was", ich) : false]);
  const kalenderBeta = await istBeta("pruefungskalender");
  const [lernen, ichZeige] = lernenAn ? await Promise.all([werLerntWas(g.mitglieder, gruppenThemen(faecher, infos, g.id)), lernenZeigenLesen(ich.id)]) : [[], false];
  // Etappe 8: Profilbilder, Mini-Profil (/@name) und „Einladen per Benutzername“ (je ein Schalter)
  const [avatarAn, profilAn, nameEinladenAn] = await Promise.all([
    schalterAn("avatar", ich),
    schalterAn("mini_profil", ich),
    istGruppe && rechte.einladen && !ich.demo ? schalterAn("gruppe_einladen_name", ich) : false,
  ]);
  const bilder = Object.fromEntries(g.mitglieder.map((m) => [m.userId, personBild(m, avatarAn)]));
  const offeneAnfragen = nameEinladenAn ? await offeneAnfragenDerGruppe(g.id) : [];
  // Kinderschutz (Schalter „melden“): Gruppe, Mitglieder, Dateien und Fragen melden; Mitglieder blockieren
  const meldenAn = Boolean(rolle) && !ich.demo && !ich.ansichtVon && (await schalterAn("melden", ich));
  const blockiert = meldenAn ? await blockierteIds(ich.id) : new Set<string>();

  // Fächer der Gruppe: aus Prüfungen und Kursen
  const fachSlugs = [...new Set([...pruefungen.map((p) => p.fach), ...kurse.map((k) => k.fach), ...kurseVerknuepft.map((k) => k.fach)])];
  const fachListe = fachSlugs.map((slug) => ({ slug, name: namen.get(slug) ?? slug })).sort((a, b) => a.name.localeCompare(b.name, "de"));
  const sichtbar = new Set(faecher.map((f) => f.slug));

  const offeneFragen = fragen.filter((f) => f.status === "offen" && passt(f.fach, f.text, f.fachName, f.themaTitel));
  const dateienGefiltert = dateien.filter((d) => passt(d.fach, d.dateiname, d.notiz, d.wofuer));

  // Archiv: vergangene Prüfungen nach Schuljahr
  const archiv = new Map<string, Pruefung[]>();
  for (const p of frueher) archiv.set(schuljahrVon(p.datum), [...(archiv.get(schuljahrVon(p.datum)) ?? []), p]);

  const darfLoeschen = (p: Pruefung) =>
    p.quelle === "admin" && p.kursId === null && p.klassen.length === 1 && p.klassen[0].id === g.id && (rechte.mitgliederVerwalten || rechte.pruefungen);
  const link = rechte.einladen && istGruppe ? await seitenUrl(`/gruppen/beitreten?code=${encodeURIComponent(g.code)}`) : "";
  const filterAktiv = Boolean(q || fachFilter);
  // Leere Gruppe (noch keine Prüfung, kein Lernstoff, keine Datei): Suche, „Teilen“ und „Wer lernt was“ bleiben weg
  const stoffAnzahl = faecher.reduce((n, f) => n + f.themen.filter((t) => t.sichtbar && infos.get(t.id)?.klasseId === g.id).length, 0);
  const leer = istGruppe && !filterAktiv && pruefungen.length === 0 && stoffAnzahl === 0 && dateien.length === 0;
  // „Erste Schritte in deiner Gruppe“ für den Gruppen-Admin – verschwindet, wenn alle drei erledigt sind
  const schritte: { titel: string; text: React.ReactNode; href: string; ikon: IkonName; fertig: boolean }[] =
    istGruppe && rolle === "gruppen_admin"
      ? [
          {
            titel: t.leuteEinladen,
            text: t.codeWeitergeben(g.code),
            href: "#einladen",
            ikon: "personen",
            fertig: g.mitglieder.length > 1,
          },
          { titel: t.pruefungEintragen, text: t.countdownText, href: "#pruefung-eintragen", ikon: "kalender", fertig: pruefungen.length > 0 },
          uploadAn
            ? { titel: t.stoffHochladen, text: t.stoffHochladenText, href: `${pfad}/hochladen`, ikon: "hochladen", fertig: stoffAnzahl > 0 || dateien.length > 0 }
            : { titel: t.mitschriftTeilen, text: t.mitschriftTeilenText, href: `/mitschriften?gruppe=${g.id}`, ikon: "hochladen", fertig: stoffAnzahl > 0 || dateien.length > 0 },
        ]
      : [];
  // Ausbau interaktiv (Schalter „klassen_puls“): „12 aus deiner Gruppe haben heute schon für Mathe geübt.“ (nur Mitglieder)
  const puls = rolle && rolle !== "lehrkraft" ? await pulsAnzeige(ich, faecher, g.id) : null;
  const erledigt = schritte.filter((x) => x.fertig).length;
  const naechster = schritte.find((x) => !x.fertig);

  return (
    <main className="seite">
      <FunktionGenutzt funktion="gruppen" />
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/gruppen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {tx.zurueckGruppen}
        </Link>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="abzeichen">{wort}</span>
          {g.schuljahr && <span className="abzeichen grau">{g.schuljahr}</span>}
          {rolle && <span className="abzeichen grau">{tx.rolle(rolle)}</span>}
        </div>
        <h1>{g.name}</h1>
        {verknuepft && (
          <p className="leise" data-test="verknuepft">
            {t.verknuepftMit} <b>{verknuepft.name}</b>
          </p>
        )}
        {istGruppe && <GruppenPassHinweis ich={ich} klasseId={g.id} />}
        {istGruppe && meldenAn && (
          <span style={{ justifySelf: "start" }}>
            <Melden art="gruppe" ziel={g.id} />
          </span>
        )}
        {!istGruppe && rolle === "lehrkraft" && (
          <Link href={`/unterricht/${g.id}`} className="klein">
            {t.klasseVerwalten}
          </Link>
        )}
      </header>
      {puls && <KlassenPuls {...puls} tag={heuteInWien()} />}

      {schritte.length > 0 && erledigt < schritte.length && (
        <section className="stapel" id="erste-schritte" data-test="erste-schritte" style={{ gap: 12 }}>
          <div className="erste-schritte-kopf">
            <h2>{t.ersteSchritte}</h2>
            <span className="mono">
              {t.erledigtVon(erledigt, schritte.length)}
            </span>
          </div>
          <ol className="erste-schritte">
            {schritte.map((x) => (
              <li key={x.titel} className={x.fertig ? "erledigt" : x === naechster ? "naechster" : undefined} data-fertig={x.fertig || undefined}>
                <Link href={x.href} className="panel">
                  <span className={x === naechster ? "ikon-kachel lime" : "ikon-kachel"} aria-hidden>
                    <Ikon name={x.fertig ? "haken" : x.ikon} />
                  </span>
                  <span>
                    <b>{x.titel}</b>
                    <span className="leise klein">{x.fertig ? t.erledigt : x.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {!leer && (
      <form className="reihe" role="search" action={pfad}>
        <input
          className="eingabe"
          type="search"
          name="q"
          defaultValue={q}
          placeholder={`${t.suchenIn(istGruppe)} …`}
          aria-label={t.suchenIn(istGruppe)}
          style={{ maxWidth: 280 }}
        />
        <Auswahl className="eingabe" name="fach" defaultValue={fachFilter} aria-label={t.fach}>
          <option value="">{t.alleFaecher}</option>
          {fachListe.map((f) => (
            <option key={f.slug} value={f.slug}>
              {f.name}
            </option>
          ))}
        </Auswahl>
        <button className="knopf geist klein" type="submit">
          {t.suchen}
        </button>
        {filterAktiv && (
          <Link href={pfad} className="klein">
            {t.filterLoeschen}
          </Link>
        )}
      </form>
      )}

      {kalenderAn ? (
        <GruppenKalender pruefungen={kalenderPruefungen(kommend)} mitLernplan={rolle !== null && rolle !== "lehrkraft"} filterAktiv={filterAktiv} />
      ) : (
        <section className="stapel" id="naechste">
          <h2>{t.naechste}</h2>
          {naechste ? (
            <PruefungKarte p={naechste} mitFach />
          ) : (
            <p className="panel leise">{filterAktiv ? tx.nichtsGefunden : t.keinePruefung}</p>
          )}
        </section>
      )}

      <section className="stapel" id="faecher">
        <h2>{t.faecher}</h2>
        {fachListe.length === 0 ? (
          <LeerZustand
            ikon="faecher"
            titel={t.keineFaecher}
            text={t.keineFaecherText}
            knopf={rechte.pruefungen ? { href: "#pruefung-eintragen", text: t.plusPruefung } : undefined}
          />
        ) : (
          <ul className="klassen-liste">
            {fachListe
              .filter((f) => !fachFilter || f.slug === fachFilter)
              .map((f) => {
                const kommendImFach = kommend.filter((p) => p.fach === f.slug);
                return (
                  <li key={f.slug} className="panel stapel" style={{ gap: 6 }}>
                    <b>{f.name}</b>
                    {kommendImFach.length === 0 ? (
                      <span className="leise klein">{t.keinePruefungOffen}</span>
                    ) : (
                      kommendImFach.slice(0, 3).map((p) => (
                        <Link key={p.id} href={`/pruefungen/${p.id}`} className="klein">
                          {tx.artKurz(p.art)} · {p.titel} · {tx.abstand(p.datum)}
                        </Link>
                      ))
                    )}
                    {sichtbar.has(f.slug) && (
                      <Link href={`/${f.slug}`} className="klein">
                        {t.stoff}
                      </Link>
                    )}
                  </li>
                );
              })}
          </ul>
        )}
      </section>

      {(gruppenStoff.length > 0 || uploadAn) && (
        <section className="stapel" id="lernstoff">
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h2>{t.lernstoff}</h2>
            {uploadAn && (gruppenStoff.length > 0 || filterAktiv) && (
              <Link href={`${pfad}/hochladen`} className="knopf klein" data-test="unterlagen-hochladen">
                {t.hochladen}
              </Link>
            )}
          </div>
          {gruppenStoff.length === 0 && filterAktiv ? (
            <p className="panel leise">{tx.nichtsGefunden}</p>
          ) : gruppenStoff.length === 0 ? (
            <LeerZustand ikon="stoff" titel={t.keinLernstoff} text={t.keinLernstoffText}>
              {uploadAn && (
                <div className="leer-knoepfe">
                  <Link href={`${pfad}/hochladen`} className="knopf lime klein" data-test="unterlagen-hochladen">
                    {t.hochladen}
                  </Link>
                </div>
              )}
            </LeerZustand>
          ) : (
            <ul className="wunsch-liste">
              {gruppenStoff.map((th) => (
                <li key={th.id} className="wunsch" data-thema={th.id}>
                  <div className="wunsch-kopf">
                    <span className="abzeichen grau">{th.fachName}</span>
                    <span className="leise klein">{t.vonKi}</span>
                  </div>
                  <Link href={th.href} className="wunsch-text" style={{ fontWeight: 700 }}>
                    {th.titel}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Etappe 5: Teilen mit Parallelgruppen und nächstem Jahrgang (Schalter „teilen“, ./Teilen.tsx) */}
      <GruppeTeilen ich={ich} g={g} rechte={rechte} faecher={faecher} leer={leer} />

      {/* Etappe 5: Challenges (Schalter „challenges“, components/challenge/ChallengeAbschnitt.tsx) */}
      <ChallengeAbschnitt ich={ich} klasseId={g.id} art={g.art} rechte={rechte} />

      <section className="stapel" id="kalender">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>{t.kalender}</h2>
          <Link href="/konto/benachrichtigungen#kalender" className="klein">
            {t.abonnieren}
          </Link>
        </div>
        {kommend.length === 0 && filterAktiv ? (
          <p className="panel leise">{tx.nichtsGefunden}</p>
        ) : kommend.length === 0 ? (
          <LeerZustand
            ikon="kalender"
            titel={t.keineTermine}
            text={t.keineTermineText}
            knopf={rechte.pruefungen ? { href: "#pruefung-eintragen", text: t.plusPruefung } : undefined}
          />
        ) : (
          <ul className="wunsch-liste">
            {kommend.map((p) => (
              <li key={p.id} className="wunsch">
                <div className="wunsch-kopf">
                  <span className="mono klein">{tx.datum(p.datum)}</span>
                  <span className={`abzeichen art-${p.art === "Schularbeit" ? "sa" : "test"}`}>{tx.art(p.art)}</span>
                  <span className="abzeichen grau">{p.fachName}</span>
                  {verknuepft && p.klassen.some((k) => k.id === verknuepft.id) && !p.klassen.some((k) => k.id === g.id) && (
                    <span className="leise klein">{t.aus(verknuepft.name)}</span>
                  )}
                </div>
                <div className="reihe" style={{ justifyContent: "space-between" }}>
                  <Link href={`/pruefungen/${p.id}`} className="wunsch-text" style={{ fontWeight: 700 }}>
                    {p.titel}
                  </Link>
                  {darfLoeschen(p) && <PruefungLoeschen klasseId={g.id} pruefungId={p.dbId!} titel={p.titel} />}
                </div>
              </li>
            ))}
          </ul>
        )}
        {rechte.pruefungen && (
          <PruefungEintragen
            klasseId={g.id}
            faecher={[...namen.entries()].map(([slug, name]) => ({ slug, name })).sort((x, y) => x.name.localeCompare(y.name, "de"))}
            themen={kalenderAn ? themenZurWahl(faecher, infos, g.id) : undefined}
            beta={kalenderBeta}
          />
        )}
      </section>

      {lernenAn && !leer && <WerLerntWas eintraege={lernen} ichId={ich.id} ichZeige={ichZeige} bilder={avatarAn ? bilder : undefined} profile={profilAn ? Object.fromEntries(g.mitglieder.map((m) => [m.userId, m.benutzername])) : undefined} />}

      <section className="stapel" id="wuensche-fragen">
        <h2>{t.fragenMerkzettel(mitLehrkraft)}</h2>
        <div className="formular-raster">
          {mitLehrkraft && (
            <div className="panel stapel" style={{ gap: 6 }}>
              <b>{t.fragenLehrer}</b>
              <span className="leise klein">{t.offen(offeneFragen.length)}</span>
              {offeneFragen.slice(0, 3).map((f) => (
                <span key={f.id} className="klein reihe" style={{ gap: 6, justifyContent: "space-between" }}>
                  <span>„{f.text}“</span>
                  {meldenAn && !f.vonMir && <Melden art="frage" ziel={f.id} />}
                </span>
              ))}
              <Link href={`/fragen?gruppe=${g.id}`} className="knopf geist klein" style={{ justifySelf: "start" }}>
                {t.fragenDer(istGruppe)}
              </Link>
            </div>
          )}
          <div className="panel stapel" style={{ gap: 6 }}>
            <b>{t.merkzettel}</b>
            <span className="leise klein">{t.merkzettelText}</span>
            <Link href="/merkzettel" className="knopf geist klein" style={{ justifySelf: "start" }}>
              {t.merkzettel}
            </Link>
          </div>
        </div>
      </section>

      <section className="stapel" id="dateien">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>{t.dateien}</h2>
          {rechte.beitragen && dateien.length > 0 && (
            <Link href={`/mitschriften?gruppe=${g.id}`} className="knopf klein">
              {t.plusMitschrift}
            </Link>
          )}
        </div>
        {dateienGefiltert.length === 0 && (filterAktiv || dateien.length > 0) ? (
          <p className="panel leise">{tx.nichtsGefunden}</p>
        ) : dateienGefiltert.length === 0 ? (
          <LeerZustand
            ikon="datei"
            titel={t.keineDateien}
            text={t.keineDateienText(istGruppe)}
            knopf={rechte.beitragen ? { href: `/mitschriften?gruppe=${g.id}`, text: t.plusMitschrift } : undefined}
          />
        ) : (
          <ul className="wunsch-liste">
            {dateienGefiltert.slice(0, 10).map((d) => (
              <li key={d.id} className="wunsch">
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{t.wofuer(d.wofuer)}</span>
                  <span className="leise klein mono">
                    {tx.datum(d.erstelltAm)} · {groesseText(d.groesse)}
                  </span>
                  {d.autor && <span className="leise klein">{t.von(d.autor)}</span>}
                  {meldenAn && !d.vonMir && <Melden art="datei" ziel={d.id} />}
                </div>
                <a className="wunsch-text mono" href={`/api/mitschriften/${d.id}`} download>
                  {d.dateiname}
                </a>
              </li>
            ))}
          </ul>
        )}
        {dateien.length > 10 && (
          <Link href={`/mitschriften?gruppe=${g.id}`} className="klein">
            {t.alleDateien(dateien.length)}
          </Link>
        )}
      </section>

      {archiv.size > 0 && (
        <details className="panel" id="archiv">
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>{t.archiv(frueher.length)}</summary>
          <div className="stapel" style={{ marginTop: 12 }}>
            {[...archiv.entries()].map(([sj, liste]) => (
              <div key={sj} className="stapel" style={{ gap: 8 }}>
                <h3>{t.schuljahr(sj)}</h3>
                {liste.map((p) => (
                  <PruefungKarte key={p.id} p={p} mitFach vorbei />
                ))}
              </div>
            ))}
          </div>
        </details>
      )}

      <section className="panel" id="mitglieder">
        <h2>{t.mitglieder(g.mitglieder.length)}</h2>
        <ul className="stapel" style={{ gap: 6, listStyle: "none", margin: 0, padding: 0 }}>
          {g.mitglieder.map((m) => (
            <li key={m.userId} className="reihe" style={{ justifyContent: "space-between" }}>
              <span className="person-zeile">
                {avatarAn && <Avatar bild={bilder[m.userId]} groesse={30} />}
                <span>
                {profilAn ? (
                  <Link href={`/@${m.benutzername}`} className="profil-link" data-test="profil-link">
                    <b>{m.name}</b>
                  </Link>
                ) : (
                  <b>{m.name}</b>
                )}{" "}
                <span className="mono leise klein">#{m.nummer}</span>
                {m.rolle !== "schueler" && (
                  <span className="abzeichen grau" style={{ marginLeft: 6 }}>
                    {tx.rolle(m.rolle)}
                  </span>
                )}
                {m.userId === ich.id && <span className="leise klein">{t.du}</span>}
                </span>
              </span>
              <span className="reihe" style={{ gap: 6 }}>
                {istGruppe && rechte.mitgliederVerwalten && m.userId !== ich.id && (
                  <MitgliedKnoepfe klasseId={g.id} userId={m.userId} name={m.name} istAdmin={m.rolle === "gruppen_admin"} />
                )}
                {meldenAn && m.userId !== ich.id && m.rolle !== "lehrkraft" && (
                  <span className="reihe" style={{ gap: 6 }} data-mitglied-melden={m.benutzername}>
                    <Melden art="person" ziel={m.userId} />
                    <Blockieren userId={m.userId} name={m.name} blockiert={blockiert.has(m.userId)} />
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
        {istGruppe && rechte.verlassen && (
          <div style={{ marginTop: 12 }}>
            <Verlassen klasseId={g.id} name={g.name} />
          </div>
        )}
      </section>

      {istGruppe && rechte.einladen && <Einladen klasseId={g.id} code={g.code} link={link} qr={await qrSvg(link)} neuErlaubt={rechte.mitgliederVerwalten} />}

      {/* Etappe 8: Einladen per genauem Benutzernamen (Schalter „gruppe_einladen_name“, lib/gruppen-anfrage.ts) */}
      {nameEinladenAn && <NameEinladen klasseId={g.id} offen={offeneAnfragen} avatarAn={avatarAn} beta={await istBeta("gruppe_einladen_name")} />}

      {istGruppe && (rechte.umbenennen || rechte.loeschen) && (
        <GruppeBearbeiten
          klasseId={g.id}
          name={g.name}
          schuljahr={g.schuljahr}
          rechte={{ einladen: g.rechte?.einladen === "admins" ? "admins" : "alle", pruefungen: g.rechte?.pruefungen === "admins" ? "admins" : "alle" }}
          verknuepftId={g.verknuepftMitKlasseId}
          klassen={meineKlassen}
          mitgliederVerwalten={rechte.mitgliederVerwalten}
          verknuepfen={rechte.verknuepfen}
          loeschen={rechte.loeschen}
        />
      )}
    </main>
  );
}
