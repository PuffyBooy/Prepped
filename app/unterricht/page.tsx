import { inhaltOptionen } from "@/lib/zugang";
import type { Metadata } from "next";
import Link from "next/link";
import { and, gte, inArray, lte, sql } from "drizzle-orm";
import KlasseAnlegen from "./KlasseAnlegen";
import Ikon, { type IkonName } from "@/components/Ikon";
import FreigebenKnopf from "@/components/FreigebenKnopf";
import LeerZustand from "@/components/LeerZustand";
import { db } from "@/lib/db";
import { pruefung } from "@/lib/db/schema";
import { kursUebersicht } from "@/lib/abgaben";
import { offeneEinreichungen } from "@/lib/einreichungen";
import { versandZuPruefungen } from "@/lib/erinnerungen";
import { pfadAn } from "@/lib/funktion-pfade";
import { faecherLesen } from "@/lib/inhalte";
import { klassenDerLehrkraft } from "@/lib/klassen";
import { beispielkursAnlegenAktion } from "./beispiel-aktionen";
import { beispielkursVon } from "@/lib/beispielkurs";
import { kurseDerLehrkraft, themaInfosLesen, themenZuweisungen } from "@/lib/kurse";
import { losLegenStand } from "@/lib/loslegen";
import { abstandText } from "@/lib/pruefungen";
import { aktiveFunktionen } from "@/lib/schalter";
import { lehrkraftPflicht } from "@/lib/session";
import { fachStil } from "@/lib/stile/faecher";
import { heuteInWien } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import { abstandEn, TEXTE, zeitText } from "./sprachtexte";
import LehrerLive, { LiveZaehler } from "@/components/lehrer/LehrerLive";
import { StolperHinweis } from "@/components/lehrer/Stolperstellen";
import { liveStand } from "@/lib/lehrer-live";
import { stolperstellenDerKurse } from "@/lib/stolperstellen";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].start.meta };
}

const tageBis = (datum: string, heute: string) => Math.round((Date.parse(datum + "T00:00:00Z") - Date.parse(heute + "T00:00:00Z")) / 86_400_000);
/** Bei sehr vielen Kursen (Admin sieht alle) keine Zahlen je Kurs laden */
const MAX_KURSE_MIT_ZAHLEN = 12;


/**
 * Startseite für Lehrkräfte (Etappe 6.3, Vorlage unterricht.html): links Kurse, Klassen und Mein Stoff,
 * rechts ein Sticker mit den Prüfungen der nächsten zwei Wochen, offene Aufgabenblätter und die Werkzeuge.
 */
export default async function UnterrichtSeite() {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].start;
  const abstand = (datum: string) => (sprache === "de" ? abstandText(datum) : abstandEn(datum));
  // Die Kette, in der man den Unterricht einrichtet (gleiche Schritte wie „So legst du los“ auf Heute)
  const KETTE = t.kette;
  const MONATE = t.monate;
  // Demo: nur der allgemeine Stoff (nichts, was Lehrkräfte selbst angelegt haben)
  const faecher = await faecherLesen(ich.demo ? await inhaltOptionen(ich) : { auchUnsichtbare: true });
  const namen = new Map(faecher.map((f) => [f.slug, f.name]));
  const themenNachId = new Map(faecher.flatMap((f) => f.themen.map((t) => [t.id, t] as const)));
  const [kurse, klassen, infos, zuweisungen, offen, funktionen] = await Promise.all([
    kurseDerLehrkraft(ich, namen),
    klassenDerLehrkraft(ich),
    themaInfosLesen(),
    themenZuweisungen(),
    offeneEinreichungen(ich),
    aktiveFunktionen(ich),
  ]);
  const an = [...funktionen] as string[];
  const heute = heuteInWien();
  const [termine, uebersichten, beispielDa, los] = await Promise.all([
    kurse.length
      ? db
          .select()
          .from(pruefung)
          .where(
            and(
              inArray(
                pruefung.kursId,
                kurse.map((k) => k.id),
              ),
              gte(pruefung.datum, sql`(now() at time zone 'Europe/Vienna')::date`),
              lte(pruefung.datum, sql`(now() at time zone 'Europe/Vienna')::date + 200`),
            ),
          )
          .orderBy(pruefung.datum)
      : Promise.resolve([]),
    kurse.length <= MAX_KURSE_MIT_ZAHLEN ? Promise.all(kurse.map((k) => kursUebersicht(k.id))) : Promise.resolve(null),
    ich.demo || ich.ansichtVon ? Promise.resolve(true) : beispielkursVon(ich.id).then(Boolean),
    ich.rolle === "lehrkraft" && !ich.demo ? losLegenStand(ich.id, kurse) : Promise.resolve(null),
  ]);
  // Neue Lehrkräfte: nummerierte Kette, bis alle vier Schritte erledigt sind
  const kette = los && los.offen > 0 ? los : null;
  // Kurse zum Freigeben (ohne Beispielkurs)
  const echteKurse = los ? los.kurse : kurse;
  const bald = termine.filter((p) => tageBis(p.datum, heute) <= 14).slice(0, 4);
  const versand = await versandZuPruefungen(bald.map((p) => p.id));

  const meinStoff = faecher.flatMap((f) => f.themen.filter((t) => infos.get(t.id)?.besitzerId === ich.id).map((t) => ({ ...t, fachName: f.name })));
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  // Eine Lehrkraft kann beliebig viele Fächer und Klassen haben – jeder Kurs ist ein Fach in einer (oder mehreren) Klassen
  const meineFaecher = [...new Map(kurse.map((k) => [k.fach, namen.get(k.fach) ?? k.fach])).entries()].sort((a, b) => a[1].localeCompare(b[1], "de"));
  const meineKlassen = [...new Set([...kurse.flatMap((k) => k.klassen.map((x) => x.name)), ...klassen.map((k) => k.name)])].sort((a, b) =>
    a.localeCompare(b, "de", { numeric: true }),
  );
  // offene Aufgabenblätter aller Kurse (neueste Frist zuerst)
  const blaetter = (uebersichten ?? [])
    .flatMap((u, i) =>
      u.blaetter.map((b) => ({
        blatt: b,
        kurs: kurse[i],
        erfuellt: u.schueler.filter((s) => u.stand(b.id, s.userId).erfuellt).length,
        von: u.schueler.length,
      })),
    )
    .sort((a, b) => (b.blatt.frist?.getTime() ?? 0) - (a.blatt.frist?.getTime() ?? 0))
    .slice(0, 3);

  const stoffAn = pfadAn("/unterricht/stoff", an);
  const werkzeuge: { href: string; text: string; ikon: IkonName; rechts?: string }[] = [
    { href: "/unterricht/termine", text: t.werkzeugTermine, ikon: "termine", rechts: termine.length ? String(termine.length) : undefined },
    { href: "/unterricht/material", text: t.werkzeugMediathek, ikon: "bild" },
    { href: "/unterricht/einreichungen", text: t.werkzeugEinreichungen, ikon: "einreichungen", rechts: t.offen(offen) },
    { href: "/unterricht/texte", text: t.werkzeugTexte, ikon: "stift" },
    { href: "/unterricht/einladungen", text: t.werkzeugEinladungen, ikon: "einladungen" },
  ].filter((w) => pfadAn(w.href, an)) as { href: string; text: string; ikon: IkonName; rechts?: string }[];

  const naechste = (kursId: number) => termine.find((p) => p.kursId === kursId);
  // Ausbau interaktiv: „arbeiten gerade“ je Kurs und neue Einreichungen ohne Neuladen (lehrer_live), EIN Hinweis auf die
  // schlimmste Stolperstelle (stolperstellen; nicht neben der Einrichtungs-Kette – höchstens ein Hinweis pro Seite)
  const [live, stolper] = await Promise.all([
    an.includes("lehrer_live") ? liveStand(ich) : null,
    an.includes("stolperstellen") && !kette && kurse.length <= MAX_KURSE_MIT_ZAHLEN ? stolperstellenDerKurse(kurse.filter((k) => echteKurse.some((e) => e.id === k.id)), sprache) : [],
  ]);
  const stolperTop = [...stolper].sort((a, b) => b.prozent - a.prozent || b.antworten - a.antworten)[0];
  const themenTitel = live ? Object.fromEntries(faecher.flatMap((f) => f.themen.map((x) => [x.id, x.titel] as const))) : {};
  const wocheTitel = bald.length && bald.every((p) => tageBis(p.datum, heute) <= 7) ? t.dieseWoche : t.zweiWochen;

  const inhalt = (
    <main className="seite la-seite">
      <header className="la-skopf">
        <div>
          <span className="la-kicker">{ich.rolle === "admin" ? t.kickerAdmin : t.kickerLehrkraft}</span>
          <h1>
            <span className="la-hl">{t.titel}</span>
          </h1>
          <p className="la-unter">
            {ich.rolle !== "admin" && meineFaecher.length > 0 && (
              <>
                {t.duUnterrichtest}{" "}
                {meineFaecher.map(([slug, name]) => (
                  <span key={slug} className="abz la-fach fach-farbe" style={fachStil(slug)}>
                    {name}
                  </span>
                ))}{" "}
                {t.in}{" "}
                {meineKlassen.map((k) => (
                  <span key={k} className="abz leise">
                    {k}
                  </span>
                ))}
                .{" "}
              </>
            )}
            {kette ? t.einrichten : t.ueberblick}
          </p>
        </div>
        <div className="la-aktionen">
          <Link href="/unterricht/kurs-neu" className="knopf lime">
            <Ikon name="plus" groesse={18} />
            {t.kursAnlegen}
          </Link>
        </div>
      </header>

      {kette && (
        <section className="la-kachel kette" aria-label={t.ketteLabel} data-test="kette">
          {KETTE.map(([titel, text], i) => (
            <div key={titel} className={i === kette.jetzt ? "kette-glied jetzt" : "kette-glied"} data-fertig={kette.fertig[i] ? "ja" : "nein"}>
              <span className="kette-nr">
                {kette.fertig[i] ? <span className="haken-box" aria-hidden /> : <span className="los-nr">{i + 1}</span>}
                {kette.fertig[i] ? t.erledigt : i === kette.jetzt ? t.jetzt : t.danach}
              </span>
              <b>{titel}</b>
              <span className="t">{text}</span>
            </div>
          ))}
        </section>
      )}

      {stolperTop && <StolperHinweis d={{ ...stolperTop, kurs: kursName.get(stolperTop.kursId) }} />}

      <div className="la-u-raster">
        <div className="la-u-haupt">
          <section className="la-abschnitt" id="kurse">
            <div className="la-a-kopf">
              <div>
                <h2>
                  {kette && <span className="los-nr">1</span>}
                  {t.kurse}
                </h2>
                <p>{kette ? t.kurseKette : t.kurseText}</p>
              </div>
            </div>
            <div className="la-kurse">
              {echteKurse.length === 0 && !ich.demo && (
                <LeerZustand
                  ikon="kurse"
                  titel={t.keinKursTitel}
                  text={t.keinKursText}
                  knopf={{ href: "/unterricht/kurs-neu", text: t.kursAnlegen }}
                />
              )}
              {kurse.map((k, i) => {
                const u = uebersichten?.[i];
                const p = naechste(k.id);
                return (
                  <article key={k.id} className="la-kachel la-kurs">
                    <div className="la-meta">
                      <span className="abz la-fach fach-farbe" style={fachStil(k.fach)}>
                        {namen.get(k.fach) ?? k.fach}
                      </span>
                      {k.klassen.map((x) => (
                        <span key={x.id} className="abz leise">
                          {t.klasse(x.name)}
                        </span>
                      ))}
                    </div>
                    <h3>
                      <Link href={`/unterricht/kurs/${k.id}`}>{k.anzeige}</Link>
                    </h3>
                    <div className="la-meta">
                      {t.themen(k.themen.length)}
                      {u && t.kursZahlen(u.schueler.length, u.blaetter.length)}
                      {ich.rolle === "admin" ? ` · ${k.lehrkraefte.map((l) => l.name).join(", ") || t.ohneLehrkraft}` : ""}
                    </div>
                    {live && <LiveZaehler kursId={k.id} />}
                    {p && (
                      <div className="la-naechst">
                        <span className="abz la-gold">{abstand(p.datum)}</span>
                        <b>{p.titel}</b>
                      </div>
                    )}
                    <div className="la-fuss-k">
                      <Link href={`/unterricht/kurs/${k.id}#mitteilungen`} className="knopf geist klein">
                        <Ikon name="tutor" groesse={15} />
                        {t.mitteilung}
                      </Link>
                      <Link href={`/unterricht/kurs/${k.id}/vorschau`} className="knopf geist klein">
                        {t.soSiehts}
                      </Link>
                    </div>
                  </article>
                );
              })}
              {!beispielDa && (
                <form action={beispielkursAnlegenAktion} className="la-probe">
                  <span className="la-kicker">{t.probeKicker}</span>
                  <h3>{t.beispielkursAnlegen}</h3>
                  <p>{t.probeText}</p>
                  <button type="submit" className="knopf hell klein">
                    {t.beispielkursAnlegen}
                  </button>
                </form>
              )}
            </div>
          </section>

          <section className="la-abschnitt" id="stoff">
            <div className="la-a-kopf">
              <div>
                <h2>
                  {kette && <span className="los-nr">3</span>}
                  {t.baukasten}
                </h2>
                <p>{t.baukastenText}</p>
              </div>
              {stoffAn && (
                <Link href="/unterricht/stoff" className="knopf hell klein">
                  <Ikon name="stift" groesse={15} />
                  {t.baukastenOeffnen}
                </Link>
              )}
            </div>
            {meinStoff.length === 0 ? (
              <div className="la-leer">
                <div>
                  <b>{t.keinThema}</b>
                  {ich.rolle === "admin" ? t.zuordnenAdmin : t.themaErklaert}
                </div>
                {stoffAn && (
                  <Link href="/unterricht/stoff#neu" className="knopf hell klein">
                    <Ikon name="plus" groesse={15} />
                    {t.erstesThema}
                  </Link>
                )}
              </div>
            ) : (
              <div className="la-kachel">
                <ul className="la-stoff-liste">
                  {meinStoff.map((th) => {
                    const zu = zuweisungen.get(th.id) ?? [];
                    const unsichtbar = zu.length === 0 && !infos.get(th.id)?.fuerAlle;
                    return (
                      <li key={th.id}>
                        <span className="ikon-kachel">
                          <Ikon name="stoff" />
                        </span>
                        <div>
                          <Link className="la-t" href={`/unterricht/stoff/thema/${th.id}`}>
                            {th.titel}
                          </Link>
                          <small>
                            {th.fachName} · {t.seiten(th.bereiche.length)}
                          </small>
                          {unsichtbar && <span className="frei-zeile">{t.nochUnsichtbar}</span>}
                        </div>
                        <span className="la-zuweisung">
                          {zu.map((kid) => (
                            <span key={kid} className="abz leise">
                              {kursName.get(kid) ?? t.kursNr(kid)}
                            </span>
                          ))}
                          {unsichtbar && <FreigebenKnopf themaId={th.id} kurse={echteKurse.map((k) => ({ id: k.id, anzeige: k.anzeige }))} />}
                        </span>
                        <Link className="knopf geist klein" href={`/unterricht/stoff/thema/${th.id}`}>
                          {t.bearbeiten}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>

          <section className="la-abschnitt" id="klassen">
            <div className="la-a-kopf">
              <div>
                <h2>{t.klassen}</h2>
                <p>{t.klassenText}</p>
              </div>
            </div>
            {klassen.length > 0 && (
              <ul className="la-klassen">
                {klassen.map((k) => (
                  <li key={k.id}>
                    <Link href={`/unterricht/${k.id}`} className="klassen-karte">
                      <b>{k.name}</b>
                      <span className="leise klein">
                        {k.schuljahr ? `${k.schuljahr} · ` : ""}
                        {t.klasseSchueler(k.schueler)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <details className={klassen.length === 0 ? "la-neue-klasse la-leer-klappe" : "la-neue-klasse"}>
              {klassen.length === 0 ? (
                <summary className="la-leer">
                  <div>
                    <b>{t.keineKlasse}</b>
                    {t.keineKlasseText}
                  </div>
                  <span className="knopf hell klein">
                    <Ikon name="plus" groesse={15} />
                    {t.neueKlasse}
                  </span>
                </summary>
              ) : (
                <summary className="knopf geist klein">
                  <Ikon name="plus" groesse={15} />
                  {t.neueKlasse}
                </summary>
              )}
              <KlasseAnlegen />
            </details>
          </section>
        </div>

        <aside className="la-u-rail" aria-label={t.railLabel}>
          {pfadAn("/unterricht/termine", an) && (
            <section className="sticker gerade la-woche" aria-labelledby="la-woche-titel">
              <span className="la-kicker">{t.pruefungenKicker}</span>
              <h2 id="la-woche-titel">{bald.length ? wocheTitel : t.nichtsInSicht}</h2>
              {bald.length === 0 ? (
                <p>{t.keinePruefung}</p>
              ) : (
                <div>
                  {bald.map((p) => {
                    const tage = tageBis(p.datum, heute);
                    const [, m, d] = p.datum.split("-").map(Number);
                    // Prüfungen speichern die Themen als Ordnernamen im Fach
                    const th = p.themen.map((slug) => themenNachId.get(slug.includes("/") ? slug : `${p.fach}/${slug}`)).filter((x) => x !== undefined);
                    const ohne = th.filter((x) => !x.sichtbar || x.bereiche.filter((b) => b.sichtbar).length === 0);
                    const mails = versand.get(p.id);
                    return (
                      <div key={p.id} className="la-termin">
                        <div className={`la-datum${tage <= 3 ? " bald" : ""}`}>
                          <b>{d}</b>
                          <span>{MONATE[m - 1]}</span>
                        </div>
                        <div>
                          <h3>
                            <Link href={`/unterricht/kurs/${p.kursId}#pruefungen`}>{p.titel}</Link>
                          </h3>
                          <p>
                            {kursName.get(p.kursId!) ?? t.kurs} · {abstand(p.datum)}
                            {mails ? t.mails(mails) : ""}
                          </p>
                          {th.length === 0 ? (
                            <span className="abz warn la-punkt">{t.keinStoff}</span>
                          ) : ohne.length ? (
                            <span className="abz warn la-punkt">{t.ohneSeiten(ohne.map((x) => x.titel).join(", "))}</span>
                          ) : (
                            <span className="abz la-gut">{th.map((x) => x.titel).join(", ")}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <Link className="la-tlink" href="/unterricht/termine" style={{ justifySelf: "start", fontSize: 14.5 }}>
                {t.alleTermine}
              </Link>
            </section>
          )}

          {blaetter.length > 0 && (
            <section className="la-kachel la-abgaben" aria-label={t.blaetterLabel}>
              <span className="la-kicker">{t.abgabenKicker}</span>
              {blaetter.map(({ blatt, kurs, erfuellt, von }) => (
                <Link key={blatt.id} href={`/unterricht/blatt/${blatt.id}`} className="la-abgabe">
                  <span className="la-zeile">
                    <b>{blatt.titel}</b>
                    <span className="abz leise">
                      {t.erfuellt(erfuellt, von)}
                    </span>
                  </span>
                  <span className="la-meter">
                    <i style={{ width: `${von ? Math.round((erfuellt / von) * 100) : 0}%` }} />
                  </span>
                  <small>
                    {kurs.anzeige} · {blatt.frist ? t.bis(zeitText(blatt.frist, sprache)) : t.ohneFrist}
                  </small>
                </Link>
              ))}
            </section>
          )}

          {werkzeuge.length > 0 && (
            <section className="la-kachel" aria-labelledby="la-werkzeuge-titel">
              <span className="la-kicker" id="la-werkzeuge-titel" style={{ marginBottom: 10 }}>
                {t.werkzeuge}
              </span>
              <nav className="la-werkzeuge" aria-label={t.werkzeuge}>
                {werkzeuge.map((w) => (
                  <Link key={w.href} href={w.href}>
                    <Ikon name={w.ikon} />
                    {w.text}
                    <span className="la-rechts">
                      {w.rechts}
                      <Ikon name="pfeil" />
                    </span>
                  </Link>
                ))}
              </nav>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
  return live ? (
    <LehrerLive start={live} themen={themenTitel}>
      {inhalt}
    </LehrerLive>
  ) : (
    inhalt
  );
}
