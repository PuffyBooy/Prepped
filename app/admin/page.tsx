import Link from "next/link";
import { and, eq, gte, isNull, sql } from "drizzle-orm";
import Ikon from "@/components/Ikon";
import { db } from "@/lib/db";
import { klasse, kurs, lehrerFrage, user } from "@/lib/db/schema";
import { adminUebersichtLesen } from "@/lib/admin-uebersicht";
import { gueltigeEinladungen } from "@/lib/einladungen";
import { faecherLesen } from "@/lib/inhalte";
import { dollar } from "@/lib/ki-bau";
import { mailBereit, mailEinstellungenLesen } from "@/lib/mail";
import { startphaseStand } from "@/lib/plaene";
import { fehlendeAngaben } from "@/lib/rechtliches";
import { schulenUeberSchwelle } from "@/lib/schulen-admin";
import { adminPflicht } from "@/lib/session";
import { statusLesen } from "@/lib/system";

const zahl = (n: number) => n.toLocaleString("de-AT");
const anzahl = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

type Punkt = { id: string; zahl: number; text: string; unter: string; href: string; knopf: string };
type Hinweis = { text: string; unter?: string; href: string; knopf: string };

/**
 * Admin-Übersicht (Etappe 6.3, Vorlage admin.html): links ein Sticker „Zu tun“ nur mit dem, was offen ist – jede Zeile mit Knopf;
 * alle Nullen in einer Zeile „Alles ruhig: …“. Rechts vier Kennzahlen für heute, unten der Bestand mit „+ neu“.
 * Jede Zahl hat data-kachel (tests/e2e/p83.js) und verlinkt ihre Liste. Zahlen aus lib/admin-uebersicht.ts (count/sum in der Datenbank).
 */
export default async function AdminStart() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const n = sql<number>`count(*)::int`;
  const [u, faecher, [klassen], [kurse], [personen], [ohneStufe], startphase] = await Promise.all([
    adminUebersichtLesen(),
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    db.select({ n }).from(klasse).where(and(isNull(klasse.demoWelt), eq(klasse.art, "klasse"))),
    db.select({ n }).from(kurs).where(isNull(kurs.demoWelt)),
    db.select({ n }).from(user).where(isNull(user.demoWelt)),
    db.select({ n }).from(klasse).where(sql`${klasse.demoWelt} is null and ${klasse.stufe} is null and ${klasse.art} = 'klasse'`),
    startphaseStand(),
  ]);
  const [fragen, neueNutzer, einladungen, fehlt, mail, mailAn, system, schulen] = await Promise.all([
    anzahl(
      db
        .select({ n })
        .from(lehrerFrage)
        .where(and(eq(lehrerFrage.status, "offen"), sql`not exists (select 1 from "user" u where u.id = ${lehrerFrage.userId} and u.demo_welt is not null)`)),
    ),
    anzahl(db.select({ n }).from(user).where(and(gte(user.createdAt, sql`now() - interval '7 days'`), isNull(user.demoWelt)))),
    gueltigeEinladungen(),
    fehlendeAngaben(),
    mailEinstellungenLesen(),
    mailBereit(),
    statusLesen(),
    schulenUeberSchwelle().catch(() => 0),
  ]);
  const systemFehler = system.kacheln.filter((k) => k.ampel === "fehler").map((k) => k.name);

  // Zu tun: was eine Zahl hat. Mit 0 wandert es in „Alles ruhig“.
  const punkte: Punkt[] = [
    { id: "anfragen", zahl: u.anfragen, text: u.anfragen === 1 ? "Neue Schul-Anfrage" : "Neue Schul-Anfragen", unter: "Über „Als Schule anfragen“", href: "/admin/anfragen", knopf: "Ansehen" },
    { id: "vorschlaege", zahl: u.vorschlaege, text: u.vorschlaege === 1 ? "Offener Vorschlag" : "Offene Vorschläge", unter: "Änderung an allgemeinem Stoff", href: "/admin/vorschlaege", knopf: "Prüfen" },
    { id: "mitschriften", zahl: u.mitschriften, text: u.mitschriften === 1 ? "Neue Mitschrift" : "Neue Mitschriften", unter: "Von Schüler:innen hochgeladen", href: "/admin/mitschriften", knopf: "Ansehen" },
    { id: "meldungen", zahl: u.meldungen, text: u.meldungen === 1 ? "Offene Meldung" : "Offene Meldungen", unter: "Fehler auf Lernseiten", href: "/admin/meldungen", knopf: "Ansehen" },
    { id: "feedback", zahl: u.feedback, text: "Neues Feedback", unter: "Aus dem Feedback-Knopf", href: "/admin/feedback", knopf: "Lesen" },
    { id: "wuensche", zahl: u.wuensche, text: u.wuensche === 1 ? "Offener Wunsch" : "Offene Wünsche", unter: "Stoff, den sich jemand wünscht", href: "/admin/wuensche", knopf: "Ansehen" },
    { id: "fragen", zahl: fragen, text: fragen === 1 ? "Offene Frage für Lehrer" : "Offene Fragen für Lehrer", unter: "Noch nicht beantwortet", href: "/fragen", knopf: "Ansehen" },
    { id: "probleme", zahl: u.probleme, text: u.probleme === 1 ? "Problem im Protokoll" : "Probleme im Protokoll", unter: "Warnungen oder Fehler, letzte 7 Tage", href: "/admin/protokoll?stufe=fehler", knopf: "Ansehen" },
  ];
  const ruhigText: Record<string, [string, string]> = {
    anfragen: ["Schul-Anfragen", "Schul-Anfrage"],
    vorschlaege: ["Vorschläge", "Vorschlag"],
    mitschriften: ["neue Mitschriften", "neue Mitschrift"],
    meldungen: ["Meldungen", "Meldung"],
    feedback: ["Feedback", "Feedback"],
    wuensche: ["offene Wünsche", "offener Wunsch"],
    fragen: ["Fragen für Lehrer", "Frage für Lehrer"],
    probleme: ["Probleme im Protokoll", "Problem im Protokoll"],
  };
  const hinweise = [
    ohneStufe.n > 0 && {
      text: ohneStufe.n === 1 ? "Eine Klasse ohne Stufe" : `${ohneStufe.n} Klassen ohne Stufe`,
      unter: "Die Schüler sehen dann keinen Stoff ihrer Klasse",
      href: "/admin/klassen",
      knopf: "Ergänzen",
    },
    schulen > 0 && { text: `${schulen === 1 ? "Eine Schule" : `${schulen} Schulen`} über der Schwelle`, unter: "Aktive Schüler, noch nicht offiziell", href: "/admin/schulen?ueber=1", knopf: "Ansehen" },
    systemFehler.length > 0 && { text: "Problem am Server", unter: systemFehler.join(", "), href: "/admin/system", knopf: "Ansehen" },
    fehlt.length > 0 && { text: "Impressum unvollständig", unter: `${fehlt.join(", ")} fehlen`, href: "/admin/rechtliches", knopf: "Ergänzen" },
    !mailAn && { text: "E-Mail ist nicht eingerichtet", unter: "Willkommens-Mails, „Passwort vergessen“ und Einladungen gehen nicht raus", href: "/admin/email", knopf: "Einrichten" },
    mailAn && !mail.empfaenger && { text: "Kein Empfänger für Benachrichtigungen", href: "/admin/email", knopf: "Eintragen" },
    (u.gedrosselt || u.schulenGedrosselt > 0) && {
      text: u.gedrosselt ? "KI gedrosselt" : `${u.schulenGedrosselt} ${u.schulenGedrosselt === 1 ? "Schule" : "Schulen"} gedrosselt`,
      unter: "Das KI-Budget ist aufgebraucht",
      href: "/admin/nutzung#kostenbremse",
      knopf: "Ansehen",
    },
  ].filter(Boolean) as Hinweis[];
  const offen = punkte.filter((p) => p.zahl > 0);
  const ruhig = punkte.filter((p) => p.zahl === 0);

  const bremse = !u.bremseAn
    ? "Bremse aus"
    : u.kiBudget > 0
      ? `${u.kiProzent} % von ${dollar(u.kiBudget)}${u.gedrosselt ? " – gedrosselt!" : ""}`
      : "kein Gesamtbudget";
  const bestand = [
    { zahl: faecher.length, text: "Fächer", href: "/admin/faecher", neu: "/admin/faecher?neu=fach" },
    { zahl: klassen.n, text: "Klassen", href: "/admin/klassen", neu: "/admin/klassen?neu=klasse" },
    { zahl: kurse.n, text: "Kurse", href: "/admin/kurse", neu: "/admin/kurse?neu=kurs" },
    { zahl: personen.n, text: "Personen", href: "/admin/nutzer", neu: "/admin/einladungen" },
  ];
  const heute = new Intl.DateTimeFormat("de-AT", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Vienna" }).format(new Date());
  const anzahlOffen = offen.length + hinweise.length;

  return (
    <div className="stapel" style={{ gap: 32 }}>
      <p className="la-unter leise" style={{ marginTop: -8, fontSize: 17 }}>
        {heute}
        {startphase.aktiv && ` · Startphase läuft noch ${zahl(startphase.tageRest)} ${startphase.tageRest === 1 ? "Tag" : "Tage"}`}
      </p>
      <div className="la-ue-raster">
        <section className="sticker gerade la-zutun zu-tun" aria-labelledby="la-zutun-titel">
          <div className="la-zutun-kopf">
            <h2 id="la-zutun-titel">Zu tun</h2>
            {anzahlOffen > 0 ? <span className="abz neu">{anzahlOffen} offen</span> : <span className="abz live">alles erledigt</span>}
          </div>
          {anzahlOffen > 0 && (
            <ul className="la-zutun-liste">
              {offen.map((p) => (
                <li key={p.id} data-kachel={p.id}>
                  <b className="la-zt-zahl">{zahl(p.zahl)}</b>
                  <div>
                    <strong>{p.text}</strong>
                    <small>{p.unter}</small>
                  </div>
                  <Link href={p.href} className="knopf hell klein">
                    {p.knopf}
                    <Ikon name="pfeil" groesse={15} />
                  </Link>
                </li>
              ))}
              {hinweise.map((h) => (
                <li key={h.href + h.text}>
                  <span className="la-zt-zahl warn" aria-hidden>
                    !
                  </span>
                  <div>
                    <strong>{h.text}</strong>
                    {h.unter && <small>{h.unter}</small>}
                  </div>
                  <Link href={h.href} className="knopf hell klein">
                    {h.knopf}
                    <Ikon name="pfeil" groesse={15} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {ruhig.length > 0 && (
            <p className="la-ruhig">
              <span className="haken-box an" aria-hidden /> Alles ruhig:
              {ruhig.map((p) => (
                <Link key={p.id} href={p.href} data-kachel={p.id}>
                  <b>0</b> {ruhigText[p.id][0]}
                </Link>
              ))}
            </p>
          )}
        </section>

        <section className="la-heute" aria-labelledby="la-heute-titel" id="uebersicht-heute">
          <span className="la-kicker" id="la-heute-titel">
            Heute
          </span>
          <div className="la-heute-raster">
            <Link href="/admin/nutzer" className="la-heute-kachel" data-kachel="aktiv">
              <b>{zahl(u.aktivHeute)}</b>
              <span>Schüler heute aktiv</span>
              <small>{zahl(u.aktiv7Tage)} in 7 Tagen</small>
            </Link>
            <Link href="/admin/nutzung#kostenbremse" className={`la-heute-kachel${u.gedrosselt || u.schulenGedrosselt > 0 ? " wichtig" : ""}`} data-kachel="ki">
              <b>{dollar(u.kiHeute)}</b>
              <span>KI-Kosten heute</span>
              <small>
                Monat {dollar(u.kiMonat)} · {bremse}
              </small>
              {u.bremseAn && u.kiBudget > 0 && (
                <span className="la-meter">
                  <i style={{ width: `${Math.min(100, u.kiProzent)}%` }} />
                </span>
              )}
            </Link>
            <Link href="/admin/schulen" className="la-heute-kachel" data-kachel="schulen">
              <b>{zahl(u.neueSchulen)}</b>
              <span>{u.neueSchulen === 1 ? "Neue Schule" : "Neue Schulen"}</span>
              <small>in 7 Tagen</small>
            </Link>
            <Link href="/admin/einladungen" className="la-heute-kachel" data-kachel="einladungen">
              <b>{zahl(einladungen)}</b>
              <span>{einladungen === 1 ? "Gültige Einladung" : "Gültige Einladungen"}</span>
              <small>{zahl(neueNutzer)} neue Nutzer in 7 Tagen</small>
            </Link>
          </div>
        </section>
      </div>

      <section className="stapel" style={{ gap: 14 }} aria-labelledby="bestand-titel">
        <h2 id="bestand-titel" style={{ fontSize: 26, fontWeight: 850, letterSpacing: "-0.045em" }}>
          Bestand
        </h2>
        <div className="la-bestand" id="uebersicht-bestand">
          {bestand.map((k) => (
            <div key={k.text} className="la-bestand-kachel">
              <Link href={k.href}>
                <b>{zahl(k.zahl)}</b>
                <span>{k.text}</span>
              </Link>
              <Link href={k.neu} className="knopf geist klein la-bestand-neu" aria-label={`${k.text}: neu anlegen`}>
                <Ikon name="plus" groesse={15} />
                neu
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
