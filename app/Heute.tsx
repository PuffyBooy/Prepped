import Ikon from "@/components/Ikon";
import { StartphaseHinweis } from "@/components/StartphaseHinweis";
import Link from "next/link";
import StartFrage from "./StartFrage";
import ErklaerKnopf from "@/components/ErklaerKnopf";
import { abhakenErlaubt, meineBlaetter } from "@/lib/abgaben";
import { faecherLesen, fachNamen } from "@/lib/inhalte";
import { kurseDerLehrkraft, kurseDesSchuelers } from "@/lib/kurse";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { postfachLesen } from "@/lib/postfach";
import { abstandText, ART_KURZ, aufteilen, pruefungenLesen, type Pruefung } from "@/lib/pruefungen";
import type { AktuellerNutzer } from "@/lib/session";
import Tour from "@/components/Tour";
import Neuigkeiten from "./Neuigkeiten";
import { neuigkeitenFuer } from "@/lib/neuigkeiten";
import { fehlerOffen, gruss, jetztMs, startStand, zuletztGelernt } from "@/lib/start";
import { setsLesen } from "@/lib/uebungen";
import { datumKurz } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";

const TAG = new Intl.DateTimeFormat("de-AT", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Vienna" });
const KURZ = new Intl.DateTimeFormat("de-AT", { weekday: "short", day: "numeric", month: "numeric", timeZone: "Europe/Vienna" });

/** „In 3 Tagen“ → „in 3 Tagen“ (nur der erste Buchstabe) */
const klein = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Abgabe-Frist als kurzer Text („Heute“, „Morgen“, „Fr. 21.11.“) */
function fristText(d: Date, jetzt: number) {
  const tage = Math.floor((d.getTime() - jetzt) / 86_400_000);
  return d.getTime() < jetzt ? "vorbei" : tage < 1 ? "Heute" : tage < 2 ? "Morgen" : KURZ.format(d);
}

function Kopf({ ich, unter }: { ich: AktuellerNutzer; unter: string }) {
  const jetzt = new Date();
  return (
    <header className="heute-kopf">
      <span className="leise">{TAG.format(jetzt)}</span>
      <h1>
        {gruss(jetzt)}
        {ich.vorname ? `, ${ich.vorname}` : ""}.
      </h1>
      <p className="lead">{unter}</p>
      {!ich.demo && <StartphaseHinweis ich={ich} />}
    </header>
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

function PruefungZeile({ p }: { p: Pruefung }) {
  return (
    <Link href={`/pruefungen/${p.id}`} className="heute-zeile">
      <span className="heute-wann lime">{abstandText(p.datum)}</span>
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
  // Einführung: automatisch nur für neue Accounts, sonst über „Mein Konto → Tour ansehen“ (/?tour=1)
  const stand = await startStand(ich.id);
  const tour = !ich.ansichtVon && (tourZeigen || stand.tourOffen);
  // „Was ist neu?“ nicht gleichzeitig mit der Einführung
  const neu = ich.ansichtVon || tour ? [] : neuigkeitenFuer(ich.rolle, stand.erstelltAm, stand.neuigkeitenGelesen);
  const oben = neu.length ? <Neuigkeiten liste={neu} /> : null;
  return (
    <>
      {ich.rolle === "mitglied" ? <FuerSchueler ich={ich} oben={oben} /> : <FuerLehrkraft ich={ich} oben={oben} />}
      {tour && <Tour rolle={ich.rolle} vorname={ich.vorname ?? ""} erzwungen={tourZeigen} />}
    </>
  );
}

async function FuerSchueler({ ich, oben }: { ich: AktuellerNutzer; oben: React.ReactNode }) {
  const optionen = await inhaltOptionen(ich);
  const [faecher, pruefungen, blaetter, kurse, fehler, sets] = await Promise.all([
    faecherLesen(optionen),
    pruefungenLesen(optionen),
    meineBlaetter(ich.id),
    kurseDesSchuelers(ich.id),
    fehlerOffen(ich.id),
    setsLesen(ich.id),
  ]);
  const [zuletzt, mitteilungen] = await Promise.all([zuletztGelernt(ich.id, faecher), mitteilungenLesen(kurse.map((k) => k.id), 14)]);
  const jetzt = jetztMs();
  const kommend = aufteilen(pruefungen).kommend.slice(0, 4);
  const offen = blaetter
    .filter((b) => !b.stand.erfuellt && abhakenErlaubt(b.blatt))
    .sort((a, b) => (a.blatt.frist?.getTime() ?? Infinity) - (b.blatt.frist?.getTime() ?? Infinity))
    .slice(0, 4);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const naechste = kommend[0];
  const unter = naechste
    ? `Nächste Prüfung: ${naechste.titel || ART_KURZ[naechste.art]} ${naechste.fachName} – ${klein(abstandText(naechste.datum))}.`
    : offen.length
      ? `${offen.length === 1 ? "Ein Aufgabenblatt ist" : `${offen.length} Aufgabenblätter sind`} noch offen.`
      : "Keine Prüfung in Sicht – gute Zeit zum Wiederholen.";
  const vorschlaege = [
    naechste ? `Was kommt bei ${naechste.titel || ART_KURZ[naechste.art]} ${naechste.fachName} dran?` : null,
    zuletzt[0] ? `Erklär mir ${zuletzt[0].thema.titel} nochmal einfach.` : null,
  ].filter((x): x is string => Boolean(x));

  return (
    <main className="seite seite-breit heute">
      <Kopf ich={ich} unter={unter} />
      {oben}
      {!ich.ansichtVon && <StartFrage vorschlaege={vorschlaege} />}

      <div className="heute-raster">
        <Karte titel="Als Nächstes" mehr={{ href: "/pruefungen", text: "Alle Prüfungen" }}>
          {kommend.length === 0 && offen.length === 0 ? (
            <p className="leise">Keine Prüfungen und keine offenen Abgaben. 🎉</p>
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
              {kommend.map((p) => (
                <PruefungZeile key={p.id} p={p} />
              ))}
            </div>
          )}
        </Karte>

        <Karte titel="Weiterlernen" mehr={{ href: "/faecher", text: "Alle Fächer" }}>
          {zuletzt.length === 0 ? (
            <p className="leise">
              Du hast noch kein Thema geöffnet. <Link href="/faecher">Zu den Fächern</Link>
            </p>
          ) : (
            <div className="heute-liste">
              {zuletzt.map(({ thema, fach, bereich }) => (
                <Link key={thema.id} href={bereich ? `/${bereich.id}` : `/${thema.id}`} className="heute-zeile">
                  <span className="heute-symbol" aria-hidden>
                    {fach.symbol || "📘"}
                  </span>
                  <span className="heute-was">
                    <b>{thema.titel}</b>
                    <small>
                      {fach.name}
                      {bereich ? ` · weiter bei „${bereich.titel}“` : ""}
                    </small>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Karte>

        <Karte titel="Üben" mehr={{ href: "/uebungen", text: "Alle Übungen" }}>
          <div className="heute-knoepfe">
            <Link href={naechste?.quelle === "admin" ? `/uebungen/neu?pruefung=${naechste.id}` : "/uebungen/neu"} className="heute-gross">
              <span aria-hidden>🎯</span>
              <span>
                <b>Neues Übungsset</b>
                <small>{naechste ? `für ${naechste.titel || ART_KURZ[naechste.art]} ${naechste.fachName}` : "aus deinem Stoff"}</small>
              </span>
            </Link>
            {zuletzt[0] && (
              <ErklaerKnopf fach={zuletzt[0].fach.slug} thema={zuletzt[0].thema.titel} className="heute-gross">
                <span aria-hidden>🗣️</span>
                <span>
                  <b>Erklär&apos;s mir</b>
                  <small>{zuletzt[0].thema.titel} erklären</small>
                </span>
              </ErklaerKnopf>
            )}
            <Link href="/uebungen/fehlerheft" className="heute-gross">
              <span aria-hidden>✏️</span>
              <span>
                <b>Fehlerheft</b>
                <small>{fehler === 0 ? "nichts offen" : fehler === 1 ? "1 Aufgabe offen" : `${fehler} Aufgaben offen`}</small>
              </span>
            </Link>
          </div>
          {sets.length > 0 && (
            <div className="heute-liste">
              {sets.slice(0, 3).map((s) => (
                <Link key={s.id} href={`/uebungen/${s.id}`} className="heute-zeile">
                  <span className="heute-symbol" aria-hidden>
                    📝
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
                    📣 {kursName.get(m.kursId) ?? "Kurs"} · {m.von} · {datumKurz(m.erstelltAm)}
                  </small>
                  <p>{m.text}</p>
                </div>
              ))}
            </div>
          </Karte>
        )}
      </div>
    </main>
  );
}

async function FuerLehrkraft({ ich, oben }: { ich: AktuellerNutzer; oben: React.ReactNode }) {
  const optionen = await inhaltOptionen(ich);
  const namen = await fachNamen();
  const [kurseAlle, pruefungen, postfach] = await Promise.all([kurseDerLehrkraft(ich, namen), pruefungenLesen(optionen), ich.ansichtVon ? Promise.resolve([]) : postfachLesen(ich)]);
  // Admin sieht hier nur Kurse, in denen er selbst unterrichtet – alle Kurse stehen im Admin-Bereich
  const kurse = ich.rolle === "admin" ? kurseAlle.filter((k) => k.lehrkraefte.some((l) => l.id === ich.id)) : kurseAlle;
  const neu = postfach.filter((e) => e.neu);
  const kommend = aufteilen(pruefungen).kommend.slice(0, 4);
  const unter = neu.length
    ? `${neu.length === 1 ? "Ein neuer Eintrag" : `${neu.length} neue Einträge`} im Postfach.`
    : kommend[0]
      ? `Nächste Prüfung: ${kommend[0].titel || ART_KURZ[kommend[0].art]} ${kommend[0].fachName} – ${klein(abstandText(kommend[0].datum))}.`
      : "Alles erledigt. Schönen Tag!";

  return (
    <main className="seite seite-breit heute">
      <Kopf ich={ich} unter={unter} />
      {oben}
      {/* Etappe 6.3: der Tutor ist für Lehrkräfte nachrangig – nur im Menü, keine Frage-Eingabe auf der Übersicht */}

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
