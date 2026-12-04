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
import AppHinweis from "@/components/AppHinweis";
import { aktiveFunktionen, schalterAn } from "@/lib/schalter";
import Neuigkeiten from "./Neuigkeiten";
import { neuigkeitenFuer } from "@/lib/neuigkeiten";
import { fehlerOffen, gruss, jetztMs, startStand, zuletztGelernt } from "@/lib/start";
import { setsLesen } from "@/lib/uebungen";
import { datumKurz } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import TageszielRing from "@/components/TageszielRing";
import ErsteSchritte from "@/components/ErsteSchritte";
import { ersteSchritteStand } from "@/lib/erste-schritte";
import { dranbleibenStand } from "@/lib/dranbleiben";
import { planVon, startphaseStand } from "@/lib/plaene";

const TAG = new Intl.DateTimeFormat("de-AT", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Vienna" });
const KURZ = new Intl.DateTimeFormat("de-AT", { weekday: "short", day: "numeric", month: "numeric", timeZone: "Europe/Vienna" });

/** „In 3 Tagen“ → „in 3 Tagen“ (nur der erste Buchstabe) */
const klein = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Abgabe-Frist als kurzer Text („Heute“, „Morgen“, „Fr. 21.11.“) */
function fristText(d: Date, jetzt: number) {
  const tage = Math.floor((d.getTime() - jetzt) / 86_400_000);
  return d.getTime() < jetzt ? "vorbei" : tage < 1 ? "Heute" : tage < 2 ? "Morgen" : KURZ.format(d);
}

function Kopf({ ich, unter, rechts }: { ich: AktuellerNutzer; unter: string; rechts?: React.ReactNode }) {
  const jetzt = new Date();
  const text = (
    <>
      <span className="leise">{TAG.format(jetzt)}</span>
      <h1>
        {gruss(jetzt)}
        {ich.vorname ? (
          <>
            , <span className="mark">{ich.vorname}.</span>
          </>
        ) : (
          "."
        )}
      </h1>
      <p className="lead">{unter}</p>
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

function PruefungZeile({ p, bald = true }: { p: Pruefung; bald?: boolean }) {
  return (
    <Link href={`/pruefungen/${p.id}`} className="heute-zeile">
      <span className={bald ? "heute-wann lime" : "heute-wann"}>{abstandText(p.datum)}</span>
      <span className="heute-was">
        <b>{p.titel || ART_KURZ[p.art]}</b>
        <small>
          {p.fachName} · {datumKurz(p.datum)}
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
  // „Was ist neu?“ nicht gleichzeitig mit der Einführung
  const neu = ich.ansichtVon || tour ? [] : neuigkeitenFuer(ich.rolle, stand.erstelltAm, stand.neuigkeitenGelesen);
  const oben = neu.length ? <Neuigkeiten liste={neu} /> : null;
  const app = appAn ? <AppHinweis /> : null;
  return (
    <>
      {ich.rolle === "mitglied" ? <FuerSchueler ich={ich} oben={oben} app={app} /> : <FuerLehrkraft ich={ich} oben={oben} app={app} />}
      {tour && <Tour rolle={ich.rolle} vorname={ich.vorname ?? ""} erzwungen={tourZeigen} wissen={await tourWissen(ich)} />}
    </>
  );
}

/** Für die Tour: welche Funktionen an sind (Schritte zu abgeschalteten fallen weg) und ob es eine Lehrkraft gibt */
async function tourWissen(ich: AktuellerNutzer) {
  const [an, mitLehrkraft] = await Promise.all([aktiveFunktionen(ich), ich.rolle === "mitglied" ? hatLehrkraft(ich.id) : true]);
  return { funktionen: [...an], mitLehrkraft };
}

async function FuerSchueler({ ich, oben, app }: { ich: AktuellerNutzer; oben: React.ReactNode; app: React.ReactNode }) {
  // alles gleichzeitig; was voneinander abhängt, hängt mit .then direkt dran
  const faecherUndPruefungen = inhaltOptionen(ich).then((optionen) => Promise.all([faecherLesen(optionen), pruefungenLesen(optionen)]));
  const kurseListe = kurseDesSchuelers(ich.id);
  const [[, pruefungen], blaetter, kurse, fehler, sets, zuletzt, mitteilungen, ziel] = await Promise.all([
    faecherUndPruefungen,
    meineBlaetter(ich.id),
    kurseListe,
    fehlerOffen(ich.id),
    setsLesen(ich.id),
    faecherUndPruefungen.then(([f]) => zuletztGelernt(ich.id, f)),
    kurseListe.then((k) => mitteilungenLesen(k.map((x) => x.id), 14)),
    // Etappe 14: Tagesziel (Schalter „tagesziel“) als Zeile in der Kachel „Üben“
    ich.ansichtVon ? null : schalterAn("tagesziel", ich).then((an) => (an ? dranbleibenStand(ich.id) : null)),
  ]);
  const jetzt = jetztMs();
  const kommend = aufteilen(pruefungen).kommend.slice(0, 4);
  const offen = blaetter
    .filter((b) => !b.stand.erfuellt && abhakenErlaubt(b.blatt))
    .sort((a, b) => (a.blatt.frist?.getTime() ?? Infinity) - (b.blatt.frist?.getTime() ?? Infinity))
    .slice(0, 4);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const naechste = kommend[0];
  const abstand = naechste ? abstandText(naechste.datum) : "";
  // „Erste Schritte“ (lib/erste-schritte.ts): nur für das eigene Konto, bis alles erledigt oder ausgeblendet ist
  const schritte = ich.ansichtVon || ich.demo ? null : await ersteSchritteStand(ich.id, { sets: sets.length, kommendePruefungen: kommend.length });
  const schritteOffen = schritte && !schritte.ausgeblendet ? [schritte.klasse, schritte.foto, schritte.uebung, schritte.pruefung].filter((x) => !x).length : 0;
  const unter = naechste
    ? `Nächste Prüfung: ${naechste.titel || ART_KURZ[naechste.art]} in ${naechste.fachName}. ${abstand.charAt(0).toUpperCase() + abstand.slice(1)}.`
    : offen.length
      ? `${offen.length === 1 ? "Ein Aufgabenblatt ist" : `${offen.length} Aufgabenblätter sind`} noch offen.`
      : schritteOffen === 4
        ? "Schön, dass du da bist. Vier kurze Schritte, dann ist Prepped startklar."
        : schritteOffen > 0
          ? `Noch ${schritteOffen === 1 ? "ein Schritt" : `${schritteOffen} Schritte`}, dann ist alles startklar.`
          : "Keine Prüfung in Sicht. Gute Zeit zum Wiederholen.";
  const vorschlaege = [
    naechste ? `Was kommt bei ${naechste.titel || ART_KURZ[naechste.art]} ${naechste.fachName} dran?` : null,
    zuletzt[0] ? `Erklär mir ${zuletzt[0].thema.titel} nochmal einfach.` : null,
  ].filter((x): x is string => Boolean(x));

  return (
    <main className="seite seite-breit heute heute-schueler">
      <Kopf ich={ich} unter={unter} rechts={naechste ? <Countdown p={naechste} /> : null} />
      {app}
      {/* auch bei 0 offenen Schritten: die Karte zeigt sich dann nur einmal, wenn der letzte Schritt gerade erst erledigt wurde (Idee 2) */}
      {schritte && !schritte.ausgeblendet && <ErsteSchritte erledigt={schritte} nutzer={ich.id} />}
      {!ich.ansichtVon && (
        <section className="heute-tutor" aria-label="Frag den Tutor">
          <div className="heute-karte-kopf">
            <h2>Frag den Tutor</h2>
            <Link href="/chats" className="mehr-link">
              Meine Chats
              <Ikon name="pfeil" groesse={16} />
            </Link>
          </div>
          <StartFrage vorschlaege={vorschlaege} />
        </section>
      )}

      <div className="heute-raster drei">
        <Karte titel="Als Nächstes" mehr={{ href: "/pruefungen", text: "Alle Prüfungen" }}>
          {kommend.length === 0 && offen.length === 0 ? (
            <LeerZustand
              ikon="kalender"
              titel="Noch nichts geplant"
              text={schritte?.klasse ? "Trag deine nächste Schularbeit ein. Prüfungen und Aufgaben deiner Klasse tauchen auch hier auf." : "Trag deine nächste Schularbeit ein. Aufgaben deiner Klasse tauchen dann auch hier auf."}
              knopf={ich.ansichtVon || ich.demo ? { href: "/pruefungen", text: "Alle Prüfungen" } : { href: "/pruefungen/eintragen", text: "Prüfung eintragen", ikon: "plus" }}
              neben={schritte && !schritte.klasse ? { href: "/gruppen/beitreten", text: "Klasse beitreten" } : undefined}
            />
          ) : (
            <div className="heute-liste">
              {offen.map((b) => (
                <Link key={`b${b.blatt.id}`} href={`/abgaben/${b.blatt.id}`} className="heute-zeile">
                  <span className="heute-wann">{b.blatt.frist ? fristText(b.blatt.frist, jetzt) : "offen"}</span>
                  <span className="heute-was">
                    <b>{b.blatt.titel}</b>
                    <small>
                      Abgabe · {b.stand.erledigt} von {b.stand.noetig} Beispielen
                      {b.klasseName ? ` · ${b.klasseName}` : ""}
                    </small>
                  </span>
                </Link>
              ))}
              {kommend.map((p, i) => (
                <PruefungZeile key={p.id} p={p} bald={i === 0} />
              ))}
            </div>
          )}
        </Karte>

        <Karte titel="Weiterlernen" mehr={{ href: "/faecher", text: "Alle Fächer" }}>
          {zuletzt.length === 0 ? (
            <LeerZustand ikon="faecher" titel="Noch nichts angefangen" text="Öffne ein Thema – hier machst du dann weiter, wo du aufgehört hast." knopf={{ href: "/faecher", text: "Fach aussuchen" }} />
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
                      {bereich ? ` · weiter bei „${bereich.titel}“` : ""}
                    </small>
                  </span>
                  <Ikon name="weiter" className="heute-pfeil" />
                </Link>
              ))}
            </div>
          )}
        </Karte>

        <Karte titel="Üben" mehr={{ href: "/uebungen", text: "Alle Übungen" }}>
          <div className="heute-knoepfe">
            <Link href={naechste?.quelle === "admin" ? `/uebungen/neu?pruefung=${naechste.id}` : "/uebungen/neu"} className="heute-gross">
              <span className="ikon-kachel lime" aria-hidden>
                <Ikon name="ziel" />
              </span>
              <span>
                <b>
                  Neues Übungsset <PlusAbzeichen />
                </b>
                <small>{naechste ? `für ${naechste.titel || ART_KURZ[naechste.art]} ${naechste.fachName}` : "aus deinem Stoff"}</small>
              </span>
              <Ikon name="weiter" className="heute-pfeil" />
            </Link>
            {zuletzt[0] && (
              <ErklaerKnopf fach={zuletzt[0].fach.slug} thema={zuletzt[0].thema.titel} className="heute-gross">
                <span className="ikon-kachel" aria-hidden>
                  <Ikon name="mikrofon" />
                </span>
                <span>
                  <b>Erklär&apos;s mir</b>
                  <small>{zuletzt[0].thema.titel} erklären</small>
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
                  <b>Tagesziel</b>
                  <small>
                    {ziel.heute.erreicht ? "geschafft" : `${ziel.prozent} %`} · Serie {ziel.serie} {ziel.serie === 1 ? "Tag" : "Tage"}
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
                <b>Fehlerheft</b>
                <small>{fehler === 0 ? "nichts offen" : fehler === 1 ? "1 Aufgabe offen" : `${fehler} Aufgaben offen`}</small>
              </span>
              <Ikon name="weiter" className="heute-pfeil" />
            </Link>
          </div>
          {sets.length > 0 && (
            <div className="heute-liste">
              {sets.slice(0, 3).map((s) => (
                <Link key={s.id} href={`/uebungen/${s.id}`} className="heute-zeile">
                  <span className="heute-symbol" aria-hidden>
                    <Ikon name="ueben" />
                  </span>
                  <span className="heute-was">
                    <b>{s.titel}</b>
                    <small>{s.status === "fertig" ? `${s.anzahl} Aufgaben` : s.status === "fehler" ? "Fehler beim Bauen" : "wird gebaut …"}</small>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Karte>

        {mitteilungen.length > 0 && (
          <Karte titel="Mitteilungen" mehr={{ href: "/postfach?art=mitteilung", text: "Postfach" }}>
            <div className="heute-liste">
              {mitteilungen.slice(0, 3).map((m) => (
                <div key={m.id} className="heute-mitteilung">
                  <small>
                    {kursName.get(m.kursId) ?? "Kurs"} · {m.von} · {datumKurz(m.erstelltAm)}
                  </small>
                  <p>{m.text}</p>
                </div>
              ))}
            </div>
          </Karte>
        )}
      </div>
      {oben}
    </main>
  );
}

async function FuerLehrkraft({ ich, oben, app }: { ich: AktuellerNutzer; oben: React.ReactNode; app: React.ReactNode }) {
  const [kurseAlle, pruefungen, postfach] = await Promise.all([
    fachNamen().then((namen) => kurseDerLehrkraft(ich, namen)),
    inhaltOptionen(ich).then(pruefungenLesen),
    ich.ansichtVon ? Promise.resolve([]) : postfachLesen(ich),
  ]);
  // Admin sieht hier nur Kurse, in denen er selbst unterrichtet – alle Kurse stehen im Admin-Bereich
  const kurse = ich.rolle === "admin" ? kurseAlle.filter((k) => k.lehrkraefte.some((l) => l.id === ich.id)) : kurseAlle;
  const neu = postfach.filter((e) => e.neu);
  // Unter /pruefungen sehen Lehrkräfte alle Prüfungen der Schule – hier nur die der eigenen Kurse und die ohne Kurs (für alle/Klassen)
  const meineKursIds = new Set(kurse.map((k) => k.id));
  const kommend = aufteilen(pruefungen.filter((p) => !p.kursId || meineKursIds.has(p.kursId))).kommend.slice(0, 4);
  // „So legst du los“ (lib/loslegen.ts): solange offen, zählt der Untertitel die offenen Schritte
  const los = await losLegenFuer(ich, kurse);
  const unter = los
    ? losLegenUnter(los)
    : neu.length
      ? `${neu.length === 1 ? "Ein neuer Eintrag" : `${neu.length} neue Einträge`} im Postfach.`
      : kommend[0]
        ? `Nächste Prüfung: ${kommend[0].titel || ART_KURZ[kommend[0].art]} ${kommend[0].fachName} – ${klein(abstandText(kommend[0].datum))}.`
        : "Alles erledigt. Schönen Tag!";

  return (
    <main className="seite seite-breit heute">
      <Kopf ich={ich} unter={unter} />
      {app}
      {oben}
      {/* Etappe 6.3: der Tutor ist für Lehrkräfte nachrangig – nur im Menü, keine Frage-Eingabe auf der Übersicht */}
      {los && <LosLegen stand={los} />}

      <div className="heute-raster">
        <Karte titel="Postfach" mehr={{ href: "/postfach", text: "Alles ansehen" }}>
          {neu.length === 0 ? (
            <p className="leise">Nichts Neues.</p>
          ) : (
            <div className="heute-liste">
              {neu.slice(0, 5).map((e) => (
                <Link key={e.id} href={e.href} className="heute-zeile">
                  <span className="heute-symbol" aria-hidden>
                    <Ikon name={e.art === "frage" ? "frage" : e.art === "wunsch" ? "wuensche" : e.art === "einreichung" ? "einreichungen" : e.art === "vorschlag" ? "stoff" : "postfach"} />
                  </span>
                  <span className="heute-was">
                    <b>{e.titel}</b>
                    <small>{e.text}</small>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Karte>

        {/* ohne Kurs steht „Kurs anlegen“ schon in „So legst du los“ */}
        {(kurse.length > 0 || !los) && (
          <Karte titel="Meine Kurse" mehr={{ href: "/unterricht", text: "Unterricht" }}>
            {kurse.length === 0 ? (
              <p className="leise">
                Noch keine Kurse. <Link href="/unterricht/kurs-neu">Kurs anlegen</Link> – oder erst mal mit einem{" "}
                <Link href="/unterricht#kurse">Beispielkurs</Link> ausprobieren.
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
                        {k.themen.length === 1 ? "1 Thema" : `${k.themen.length} Themen`}
                        {k.klassen.length ? ` · ${k.klassen.map((x) => x.name).join(", ")}` : ""}
                      </small>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Karte>
        )}

        <Karte titel="Nächste Prüfungen" mehr={{ href: "/pruefungen", text: "Alle" }}>
          {kommend.length === 0 ? (
            <p className="leise">Keine Prüfungen eingetragen.</p>
          ) : (
            <div className="heute-liste">
              {kommend.map((p) => (
                <PruefungZeile key={p.id} p={p} />
              ))}
            </div>
          )}
        </Karte>

        <Karte titel="Schnell erledigt">
          <div className="heute-knoepfe">
            <Link href="/unterricht/stoff" className="heute-gross">
              <Ikon name="stoff" />
              <span>
                <b>Lernseite bauen</b>
                <small>aus deinem Material, mit KI</small>
              </span>
            </Link>
            <Link href="/unterricht" className="heute-gross">
              <Ikon name="stift" />
              <span>
                <b>Aufgabenblatt</b>
                <small>oder Mitteilung an einen Kurs</small>
              </span>
            </Link>
            <Link href="/unterricht/termine" className="heute-gross">
              <Ikon name="termine" />
              <span>
                <b>Termine einlesen</b>
                <small>Schularbeitsplan als Foto/PDF</small>
              </span>
            </Link>
            {ich.rolle === "admin" ? (
              <Link href="/admin" className="heute-gross">
                <Ikon name="einstellungen" />
                <span>
                  <b>Admin</b>
                  <small>Übersicht, Personen, System</small>
                </span>
              </Link>
            ) : (
              <Link href="/unterricht/einladungen" className="heute-gross">
                <Ikon name="einladungen" />
                <span>
                  <b>Einladen</b>
                  <small>Schüler:innen per Link oder Code</small>
                </span>
              </Link>
            )}
          </div>
        </Karte>
      </div>
    </main>
  );
}
