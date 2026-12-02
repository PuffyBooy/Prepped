import Link from "next/link";
import { and, asc, eq, isNull, sql, type SQL } from "drizzle-orm";
import NutzerAktionen from "./NutzerAktionen";
import RolleWaehlen from "./RolleWaehlen";
import TutorFreischalten from "./TutorFreischalten";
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

type Sp = { q?: string; schule?: string; sort?: string; richtung?: string };

export default async function NutzerSeite({ searchParams }: { searchParams: Promise<Sp> }) {
  const ich = await adminPflicht();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 60);
  // Suche (lib/nutzer-suche.ts): Name, @Benutzername, frühere Benutzernamen, E-Mail, #Nummer oder P-ID; „#1042“ genau die Nummer
  const suchFilter = q ? (nutzerSuchBedingung(q, true) ?? sql`false`) : undefined;
  // Etappe 8: nach Schule filtern, Spalten sortierbar (Vorgabe: zuletzt angemeldet zuerst)
  const schulWahl = schulFilterLesen(sp.schule);
  const sortierung = sortierungLesen(sp, SPALTEN, { nach: "login", richtung: "ab" });
  const params = { q: q || undefined, schule: sp.schule, sort: sp.sort, richtung: sp.richtung };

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
  const standardLimit = await standardGrenze("tutor_fragen_tag");

  const nutzer = await db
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
    .where(and(suchFilter, isNull(user.demoWelt), personInSchule(user.id, schulWahl)))
    .orderBy(...reihenfolge(sortierung.nach, sortierung.richtung === "auf", { aufrufe: aufrufe.anzahl, fragen: fragen.anzahl }), asc(user.username));
  const schulen = await schulenMitPersonen();

  // Wer unterrichtet was (Lehrkräfte: Kurse = Fach + Klasse, beliebig viele) und wer ist in welcher Klasse
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  const [alleKurse, mitglied] = await Promise.all([
    kurseDerLehrkraft(ich, new Map(faecher.map((f) => [f.slug, f.name]))),
    db.select({ userId: klassenMitglied.userId, name: klasse.name }).from(klassenMitglied).innerJoin(klasse, eq(klasse.id, klassenMitglied.klasseId)),
  ]);
  const kurseVon = new Map<string, string[]>();
  for (const k of alleKurse) for (const l of k.lehrkraefte) kurseVon.set(l.id, [...(kurseVon.get(l.id) ?? []), k.anzeige]);
  const klassenVon = new Map<string, string[]>();
  for (const m of mitglied) klassenVon.set(m.userId, [...(klassenVon.get(m.userId) ?? []), m.name]);

  return (
    <section className="panel">
      <h2>Nutzer ({nutzer.length})</h2>
      <p className="leise klein">
        Sperren meldet sofort ab und verhindert neue Logins. Löschen entfernt den Account; die Statistik pro Thema bleibt
        erhalten. Als „Lehrkraft“ kann jemand Klassen anlegen und Aufgabenblätter verwalten (unter „Meine Kurse“). „Passwort zurücksetzen“ erzeugt ein neues Passwort, das du der Person persönlich gibst. Unter „Tutor heute“
        schaltest du einzelnen Personen mehr KI-Fragen frei: „+10 heute“ gilt nur bis Mitternacht, „eigenes Limit“ dauerhaft
        statt des Standards aus dem Plan (jetzt pro Plan unter Admin → Pläne; bei aufgebrauchtem KI-Budget drosselt die Kostenbremse).
      </p>
      <div className="reihe" style={{ marginBlock: 8, gap: 8, alignItems: "flex-start" }}>
        <form className="reihe" role="search">
          <input className="eingabe" style={{ maxWidth: 360 }} type="search" name="q" defaultValue={q} placeholder="Name, @Benutzername, Mail, #Nummer oder P-ID" aria-label="Nutzer suchen" />
          {sp.schule && <input type="hidden" name="schule" value={sp.schule} />}
          {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
          {sp.richtung && <input type="hidden" name="richtung" value={sp.richtung} />}
          <button className="knopf geist klein" type="submit">
            Suchen
          </button>
          {(q || sp.schule) && (
            <Link href="/admin/nutzer" className="klein">
              alle zeigen
            </Link>
          )}
        </form>
        <SchulFilter schulen={schulen} wert={schulWahl === null ? "" : String(schulWahl)} />
      </div>
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <SortierKopf nach="name" aktuell={sortierung} pfad="/admin/nutzer" params={params}>
                Name
              </SortierKopf>
              <th>E-Mail</th>
              <SortierKopf nach="schule" aktuell={sortierung} pfad="/admin/nutzer" params={params}>
                Schule
              </SortierKopf>
              <SortierKopf nach="rolle" aktuell={sortierung} pfad="/admin/nutzer" params={params}>
                Rolle
              </SortierKopf>
              <SortierKopf nach="registriert" aktuell={sortierung} pfad="/admin/nutzer" params={params} erst="ab">
                Registriert
              </SortierKopf>
              <SortierKopf nach="login" aktuell={sortierung} pfad="/admin/nutzer" params={params} erst="ab">
                Letzter Login
              </SortierKopf>
              <SortierKopf nach="aufrufe" aktuell={sortierung} pfad="/admin/nutzer" params={params} erst="ab" className="zahl">
                Aufrufe
              </SortierKopf>
              <SortierKopf nach="fragen" aktuell={sortierung} pfad="/admin/nutzer" params={params} erst="ab" className="zahl">
                KI-Fragen
              </SortierKopf>
              <th>Tutor heute</th>
              <th>Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {nutzer.map((n) => (
              <tr key={n.id} style={n.gesperrt ? { opacity: 0.6 } : undefined}>
                <td>
                  <Link href={`/admin/nutzer/${n.kurzId.toLowerCase()}`} data-person-link={n.nummer}>
                    <b>{[n.vorname, n.nachname].filter(Boolean).join(" ") || <span className="leise">(kein Name)</span>}</b>
                  </Link>{" "}
                  <span className="mono leise klein">
                    #{n.nummer} · {kurzIdAnzeigen("P", n.kurzId)}
                  </span>
                  <div className="mono klein">{n.name || n.username}</div>
                  <Link href={`/admin/protokoll?person=${encodeURIComponent(n.id)}`} className="klein leise" data-protokoll-person={n.id}>
                    Protokoll zu dieser Person →
                  </Link>
                  {n.gesperrt && <span className="abzeichen grau">gesperrt</span>}
                  {n.tester && <BetaAbzeichen titel="Tester: sieht neue Funktionen zuerst" />}
                  {/* Etappe 4 (lib/eltern.ts): unter 14 – Stand der Eltern-Zustimmung */}
                  {n.rolle === "mitglied" && n.mind14 === false && (
                    <div className="klein leise" data-eltern-admin={n.id}>
                      unter 14 · Eltern:{" "}
                      {n.elternOkAm
                        ? `zugestimmt am ${datumKurz(n.elternOkAm)}`
                        : n.elternAngefragtAm
                          ? `ausstehend (Mail am ${datumKurz(n.elternAngefragtAm)})`
                          : "ausstehend (noch keine Mail)"}
                    </div>
                  )}
                </td>
                <td className="klein">
                  {istPlatzhalterEmail(n.email) ? (
                    <span className="leise">– noch keine –</span>
                  ) : (
                    <>
                      <span className="mono">{n.email}</span>
                      {n.emailBestaetigt ? " ✓" : <span className="leise"> (unbestätigt)</span>}
                    </>
                  )}
                </td>
                <td className="klein">{n.schule ?? <span className="leise">–</span>}</td>
                <td>
                  <RolleWaehlen userId={n.id} rolle={n.rolle} istIch={n.id === ich.id} />
                  {kurseVon.get(n.id)?.length ? (
                    <div className="leise klein" title="Kurse dieser Lehrkraft">
                      {kurseVon.get(n.id)!.join(", ")}
                    </div>
                  ) : klassenVon.get(n.id)?.length ? (
                    <div className="leise klein" title="Klassen">
                      Klasse {klassenVon.get(n.id)!.sort().join(", ")}
                    </div>
                  ) : null}
                </td>
                <td className="klein">{datumKurz(n.registriert)}</td>
                <td className="klein">{datumMitZeit(n.letzterLogin)}</td>
                <td className="zahl">{n.aufrufe}</td>
                <td className="zahl">{n.fragen}</td>
                <td>
                  <TutorFreischalten
                    userId={n.id}
                    heute={n.heute}
                    standardLimit={standardLimit}
                    eigenesLimit={n.eigenesLimit ?? null}
                    bonusHeute={n.bonusTag === heute ? (n.bonus ?? 0) : 0}
                  />
                </td>
                <td>
                  <NutzerAktionen userId={n.id} name={n.name || n.username || ""} gesperrt={Boolean(n.gesperrt)} istIch={n.id === ich.id} hatEmail={!istPlatzhalterEmail(n.email)} istAdmin={n.rolle === "admin"} bestaetigt={Boolean(n.emailBestaetigt)} zweiFaktor={Boolean(n.zweiFaktor)} passkeys={Number(n.passkeys)} tester={n.tester} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
