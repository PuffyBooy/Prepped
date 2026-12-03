import Link from "next/link";
import { and, asc, eq, isNull, sql, type SQL } from "drizzle-orm";
import NutzerAktionen from "./NutzerAktionen";
import RolleWaehlen from "./RolleWaehlen";
import TutorFreischalten, { TutorLimit } from "./TutorFreischalten";
import Ikon from "@/components/Ikon";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import SchulFilter from "@/components/SchulFilter";
import SortierKopf from "@/components/SortierKopf";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, passkey, seitenaufruf, tutorFrage, tutorFreischaltung, user } from "@/lib/db/schema";
import { standardGrenze } from "@/lib/plaene";
import { faecherLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { nutzerSuchBedingung } from "@/lib/nutzer-suche";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { personInSchule, schulenMitPersonen, schulFilterLesen, schulNameSql } from "@/lib/schul-filter";
import { sortierungLesen } from "@/lib/sortierung";
import { adminPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit, heuteInWien } from "@/lib/zeit";

const SPALTEN = ["name", "schule", "rolle", "registriert", "login", "aufrufe", "fragen"] as const;

const ROLLEN_FILTER = [
  { wert: "", text: "Alle" },
  { wert: "mitglied", text: "Schüler" },
  { wert: "lehrkraft", text: "Lehrkräfte" },
  { wert: "admin", text: "Admin" },
];

type Sp = { q?: string; rolle?: string; schule?: string; sort?: string; richtung?: string };

/**
 * Admin › Personen (Etappe 6.3, Vorlage nutzer.html): Suche, Rollen- und Schul-Filter, sortierbare Spalten, Erklärung aufklappbar.
 * Passwort, Sperren, Löschen, Tester und eigenes Tutor-Limit stehen im Zeilenmenü „⋯“. Unter 900 px werden die Zeilen Karten.
 */
export default async function NutzerSeite({ searchParams }: { searchParams: Promise<Sp> }) {
  const ich = await adminPflicht();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 60);
  const rolle = ROLLEN_FILTER.some((r) => r.wert === sp.rolle) ? String(sp.rolle) : "";
  // Suche (lib/nutzer-suche.ts): Name, @Benutzername, frühere Benutzernamen, E-Mail, #Nummer oder P-ID; „#1042“ genau die Nummer
  const suchFilter = q ? (nutzerSuchBedingung(q, true) ?? sql`false`) : undefined;
  // Etappe 8: nach Schule filtern, Spalten sortierbar (Vorgabe: zuletzt angemeldet zuerst)
  const schulWahl = schulFilterLesen(sp.schule);
  const sortierung = sortierungLesen(sp, SPALTEN, { nach: "login", richtung: "ab" });
  const params = { q: q || undefined, rolle: rolle || undefined, schule: sp.schule, sort: sp.sort, richtung: sp.richtung };

  // Alle Nutzer mit Zahlen zu Aufrufen und Tutor-Fragen
  const aufrufe = db
    .select({ userId: seitenaufruf.userId, anzahl: sql<number>`count(*)::int`.as("anzahl_aufrufe") })
    .from(seitenaufruf)
    .groupBy(seitenaufruf.userId)
    .as("a");
  const fragen = db
    .select({ userId: tutorFrage.userId, anzahl: sql<number>`count(*)::int`.as("anzahl_fragen") })
    .from(tutorFrage)
    .groupBy(tutorFrage.userId)
    .as("f");
  const heute = heuteInWien();
  const fragenHeute = db
    .select({ userId: tutorFrage.userId, anzahl: sql<number>`count(*)::int`.as("anzahl_heute") })
    .from(tutorFrage)
    .where(eq(tutorFrage.tag, heute))
    .groupBy(tutorFrage.userId)
    .as("h");
  // Leistung: alle Abfragen dieser Seite gleichzeitig (sie hängen nicht voneinander ab)
  const nutzerAbfrage = db
    .select({
      id: user.id,
      name: user.displayUsername,
      username: user.username,
      vorname: user.vorname,
      nachname: user.nachname,
      nummer: user.nummer,
      email: user.email,
      emailBestaetigt: user.emailVerified,
      rolle: user.role,
      gesperrt: user.banned,
      zweiFaktor: user.twoFactorEnabled,
      passkeys: sql<number>`(select count(*)::int from ${passkey} where ${passkey.userId} = ${user.id})`,
      tester: user.tester,
      mind14: user.mind14,
      elternOkAm: user.elternOkAm,
      elternAngefragtAm: user.elternAngefragtAm,
      registriert: user.createdAt,
      letzterLogin: user.lastLoginAt,
      kurzId: user.kurzId,
      schule: schulNameSql(user.id),
      aufrufe: sql<number>`coalesce(${aufrufe.anzahl}, 0)`,
      fragen: sql<number>`coalesce(${fragen.anzahl}, 0)`,
      heute: sql<number>`coalesce(${fragenHeute.anzahl}, 0)`,
      eigenesLimit: tutorFreischaltung.eigenesLimit,
      bonus: tutorFreischaltung.bonus,
      bonusTag: tutorFreischaltung.bonusTag,
    })
    .from(user)
    .leftJoin(aufrufe, sql`${aufrufe.userId} = ${user.id}`)
    .leftJoin(fragen, sql`${fragen.userId} = ${user.id}`)
    .leftJoin(fragenHeute, sql`${fragenHeute.userId} = ${user.id}`)
    .leftJoin(tutorFreischaltung, eq(tutorFreischaltung.userId, user.id))
    .where(and(suchFilter, isNull(user.demoWelt), personInSchule(user.id, schulWahl), rolle ? eq(user.role, rolle) : undefined))
    .orderBy(...reihenfolge(sortierung.nach, sortierung.richtung === "auf", { aufrufe: aufrufe.anzahl, fragen: fragen.anzahl }), asc(user.username));
  const [standardLimit, nutzer, schulen, proRolle, alleKurse, mitglied] = await Promise.all([
    standardGrenze("tutor_fragen_tag"),
    nutzerAbfrage,
    schulenMitPersonen(),
    // Zahlen für die Rollen-Pillen (mit derselben Suche und Schule)
    db
      .select({ rolle: user.role, n: sql<number>`count(*)::int` })
      .from(user)
      .where(and(suchFilter, isNull(user.demoWelt), personInSchule(user.id, schulWahl)))
      .groupBy(user.role),
    // Wer unterrichtet was (Lehrkräfte: Kurse = Fach + Klasse, beliebig viele) und wer ist in welcher Klasse
    faecherLesen({ auchUnsichtbare: true }).then((faecher) => kurseDerLehrkraft(ich, new Map(faecher.map((f) => [f.slug, f.name])))),
    db.select({ userId: klassenMitglied.userId, name: klasse.name }).from(klassenMitglied).innerJoin(klasse, eq(klasse.id, klassenMitglied.klasseId)),
  ]);
  const zahlRolle = (r: string) => proRolle.filter((x) => !r || x.rolle === r).reduce((a, x) => a + x.n, 0);
  const link = (r: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (r) p.set("rolle", r);
    if (sp.schule) p.set("schule", sp.schule);
    if (sp.sort) p.set("sort", sp.sort);
    if (sp.richtung) p.set("richtung", sp.richtung);
    return `/admin/nutzer${p.size ? `?${p}` : ""}`;
  };

  const kurseVon = new Map<string, string[]>();
  for (const k of alleKurse) for (const l of k.lehrkraefte) kurseVon.set(l.id, [...(kurseVon.get(l.id) ?? []), k.anzeige]);
  const klassenVon = new Map<string, string[]>();
  for (const m of mitglied) klassenVon.set(m.userId, [...(klassenVon.get(m.userId) ?? []), m.name]);

  return (
    <section className="stapel" style={{ gap: 16 }}>
      <div className="la-p-filter">
        <form className="la-suchfeld" role="search">
          <Ikon name="suche" />
          <input type="search" name="q" defaultValue={q} placeholder="Name, @Benutzername, Mail, #Nummer oder P-ID" aria-label="Nutzer suchen" />
          {rolle && <input type="hidden" name="rolle" value={rolle} />}
          {sp.schule && <input type="hidden" name="schule" value={sp.schule} />}
          {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
          {sp.richtung && <input type="hidden" name="richtung" value={sp.richtung} />}
        </form>
        <nav className="la-pillen" aria-label="Nach Rolle filtern">
          {ROLLEN_FILTER.map((r) => (
            <Link key={r.wert || "alle"} href={link(r.wert)} aria-current={rolle === r.wert ? "true" : undefined}>
              {r.text} <small>{zahlRolle(r.wert)}</small>
            </Link>
          ))}
        </nav>
        <SchulFilter schulen={schulen} wert={schulWahl === null ? "" : String(schulWahl)} />
        {(q || sp.schule) && (
          <Link href={rolle ? `/admin/nutzer?rolle=${rolle}` : "/admin/nutzer"} className="klein la-tlink">
            alle zeigen
          </Link>
        )}
      </div>
      <details className="la-aufklapp">
        <summary>
          <Ikon name="frage" />
          Was bedeuten Sperren, Löschen und „Tutor heute“?
        </summary>
        <p>
          Sperren meldet sofort ab und verhindert neue Logins. Löschen entfernt den Account; die Statistik pro Thema bleibt erhalten. Als „Lehrkraft“ kann
          jemand Klassen anlegen und Aufgabenblätter verwalten. „Passwort erzeugen“ macht ein neues Passwort, das du der Person persönlich gibst. Unter
          „Tutor heute“ schaltest du mehr KI-Fragen frei: „+10“ gilt nur bis Mitternacht, ein eigenes Limit (im Menü „⋯“) dauerhaft statt des Standards aus
          dem Plan (Admin → Pläne). Bei aufgebrauchtem KI-Budget drosselt die Kostenbremse.
        </p>
      </details>
      <div className="la-kachel la-p-tabelle">
        <table className="la-tab la-p-tab">
          <thead>
            <tr>
              <SortierKopf nach="name" aktuell={sortierung} pfad="/admin/nutzer" params={params}>
                Person
              </SortierKopf>
              <th>E-Mail</th>
              <SortierKopf nach="schule" aktuell={sortierung} pfad="/admin/nutzer" params={params}>
                Schule
              </SortierKopf>
              <SortierKopf nach="rolle" aktuell={sortierung} pfad="/admin/nutzer" params={params}>
                Rolle
              </SortierKopf>
              <SortierKopf nach="login" aktuell={sortierung} pfad="/admin/nutzer" params={params} erst="ab">
                Letzter Login
              </SortierKopf>
              <SortierKopf nach="aufrufe" aktuell={sortierung} pfad="/admin/nutzer" params={params} erst="ab" className="r">
                Aufrufe
              </SortierKopf>
              <SortierKopf nach="fragen" aktuell={sortierung} pfad="/admin/nutzer" params={params} erst="ab" className="r">
                KI
              </SortierKopf>
              <th>Tutor heute</th>
              <th>
                <span className="sr-only">Aktionen</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {nutzer.map((n) => {
              const name = n.name || n.username || "";
              const bonusHeute = n.bonusTag === heute ? (n.bonus ?? 0) : 0;
              return (
                <tr key={n.id} style={n.gesperrt ? { opacity: 0.6 } : undefined}>
                  <td className="la-name">
                    <Link href={`/admin/nutzer/${n.kurzId.toLowerCase()}`} data-person-link={n.nummer}>
                      <b>{[n.vorname, n.nachname].filter(Boolean).join(" ") || <span className="leise">(kein Name)</span>}</b>
                    </Link>
                    <span className="mono">
                      <span>#{n.nummer}</span> <span>·&nbsp;{kurzIdAnzeigen("P", n.kurzId)}</span> <span>·&nbsp;{name}</span>
                    </span>
                    {(n.gesperrt || n.tester) && (
                      <span className="reihe" style={{ gap: 6, marginTop: 6 }}>
                        {n.gesperrt && <span className="abz warn">gesperrt</span>}
                        {n.tester && <BetaAbzeichen titel="Tester: sieht neue Funktionen zuerst" />}
                      </span>
                    )}
                    {/* Etappe 4 (lib/eltern.ts): unter 14 – Stand der Eltern-Zustimmung */}
                    {n.rolle === "mitglied" && n.mind14 === false && (
                      <span className="la-unter-text" data-eltern-admin={n.id}>
                        unter 14 · Eltern:{" "}
                        {n.elternOkAm
                          ? `zugestimmt am ${datumKurz(n.elternOkAm)}`
                          : n.elternAngefragtAm
                            ? `ausstehend (Mail am ${datumKurz(n.elternAngefragtAm)})`
                            : "ausstehend (noch keine Mail)"}
                      </span>
                    )}
                  </td>
                  <td className="la-mail" data-titel="E-Mail">
                    {istPlatzhalterEmail(n.email) ? (
                      <span className="leise">– noch keine –</span>
                    ) : (
                      <span>
                        {n.email}
                        <br />
                        {n.emailBestaetigt ? <span className="abz live">bestätigt</span> : <span className="abz la-gold">unbestätigt</span>}
                      </span>
                    )}
                  </td>
                  <td className="la-schule" data-titel="Schule">
                    {n.schule ?? <span className="leise">–</span>}
                  </td>
                  <td className="la-rolle" data-titel="Rolle">
                    <span>
                      <RolleWaehlen userId={n.id} rolle={n.rolle} istIch={n.id === ich.id} />
                      {kurseVon.get(n.id)?.length ? (
                        <span className="la-unter-text" title="Kurse dieser Lehrkraft">
                          {kurseVon.get(n.id)!.join(", ")}
                        </span>
                      ) : klassenVon.get(n.id)?.length ? (
                        <span className="la-unter-text" title="Klassen">
                          Klasse {klassenVon.get(n.id)!.sort().join(", ")}
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className="la-login" data-titel="Letzter Login">
                    <span>
                      {/* Datum und Uhrzeit bleiben je für sich ganz; umbrochen wird nur dazwischen */}
                      {datumMitZeit(n.letzterLogin)
                        .split(", ")
                        .map((teil, i, alle) => (
                          <span key={i}>
                            {teil}
                            {i < alle.length - 1 ? ", " : ""}
                          </span>
                        ))}
                      <small>seit {datumKurz(n.registriert)}</small>
                    </span>
                  </td>
                  <td className="r m" data-titel="Aufrufe">
                    {n.aufrufe}
                  </td>
                  <td className="r m" data-titel="KI-Fragen">
                    {n.fragen}
                  </td>
                  <td data-titel="Tutor heute">
                    <TutorFreischalten userId={n.id} heute={n.heute} standardLimit={standardLimit} eigenesLimit={n.eigenesLimit ?? null} bonusHeute={bonusHeute} />
                  </td>
                  <td className="la-menue-zelle">
                    <NutzerAktionen
                      userId={n.id}
                      name={name}
                      gesperrt={Boolean(n.gesperrt)}
                      istIch={n.id === ich.id}
                      hatEmail={!istPlatzhalterEmail(n.email)}
                      istAdmin={n.rolle === "admin"}
                      bestaetigt={Boolean(n.emailBestaetigt)}
                      zweiFaktor={Boolean(n.zweiFaktor)}
                      passkeys={Number(n.passkeys)}
                      tester={n.tester}
                      protokoll={`/admin/protokoll?person=${encodeURIComponent(n.id)}`}
                    >
                      <TutorLimit userId={n.id} standardLimit={standardLimit} eigenesLimit={n.eigenesLimit ?? null} bonusHeute={bonusHeute} />
                    </NutzerAktionen>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {nutzer.length === 0 ? (
          <p className="la-p-fuss">Niemand gefunden.</p>
        ) : (
          <p className="la-p-fuss">
            {nutzer.length} von {zahlRolle("")} {zahlRolle("") === 1 ? "Person" : "Personen"}
          </p>
        )}
      </div>
    </section>
  );
}

/** ORDER BY für die gewählte Spalte (null-Werte immer ans Ende) */
function reihenfolge(nach: (typeof SPALTEN)[number], auf: boolean, zahlen: { aufrufe: SQL | unknown; fragen: SQL | unknown }): SQL[] {
  const r = (x: SQL) => (auf ? sql`${x} asc nulls last` : sql`${x} desc nulls last`);
  switch (nach) {
    case "name":
      return [r(sql`lower(coalesce(nullif(trim(${user.nachname} || ' ' || ${user.vorname}), ''), ${user.username}))`)];
    case "schule":
      return [r(sql`${schulNameSql(user.id)}`), sql`${user.nachname} asc`];
    case "rolle":
      return [r(sql`${user.role}`)];
    case "registriert":
      return [r(sql`${user.createdAt}`)];
    case "aufrufe":
      return [r(sql`coalesce(${zahlen.aufrufe}, 0)`)];
    case "fragen":
      return [r(sql`coalesce(${zahlen.fragen}, 0)`)];
    default:
      return [r(sql`${user.lastLoginAt}`)];
  }
}
