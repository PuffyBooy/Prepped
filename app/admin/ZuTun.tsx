import Link from "next/link";
import { and, eq, gte, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { lehrerFrage, mitschrift, schulAnfrage, user, wunsch } from "@/lib/db/schema";
import { gueltigeEinladungen } from "@/lib/einladungen";
import { mailBereit, mailEinstellungenLesen } from "@/lib/mail";
import { problemeLetzteWoche } from "@/lib/protokoll";
import { schulenUeberSchwelle } from "@/lib/schulen-admin";
import { fehlendeAngaben } from "@/lib/rechtliches";
import { statusLesen } from "@/lib/system";

const anzahl = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
const n = sql<number>`count(*)::int`;

/** Oben im Admin-Bereich: was gerade Aufmerksamkeit braucht, mit Link dorthin. */
export default async function ZuTun() {
  const [anfragen, wuensche, mitschriften, fragen, neueNutzer, einladungen, fehlt, mail, mailAn, probleme, system, schulen] = await Promise.all([
    anzahl(db.select({ n }).from(schulAnfrage).where(eq(schulAnfrage.status, "neu"))),
    anzahl(db.select({ n }).from(wunsch).where(and(eq(wunsch.status, "offen"), sql`not exists (select 1 from "user" u where u.id = ${wunsch.userId} and u.demo_welt is not null)`))),
    anzahl(db.select({ n }).from(mitschrift).where(eq(mitschrift.status, "neu"))),
    anzahl(db.select({ n }).from(lehrerFrage).where(and(eq(lehrerFrage.status, "offen"), sql`not exists (select 1 from "user" u where u.id = ${lehrerFrage.userId} and u.demo_welt is not null)`))),
    anzahl(db.select({ n }).from(user).where(and(gte(user.createdAt, sql`now() - interval '7 days'`), isNull(user.demoWelt)))),
    gueltigeEinladungen(),
    fehlendeAngaben(),
    mailEinstellungenLesen(),
    mailBereit(),
    problemeLetzteWoche(),
    statusLesen(),
    schulenUeberSchwelle().catch(() => 0),
  ]);
  const systemFehler = system.kacheln.filter((k) => k.ampel === "fehler").map((k) => k.name);

  const punkte = [
    { zahl: anfragen, text: anfragen === 1 ? "neue Schul-Anfrage" : "neue Schul-Anfragen", href: "/admin/anfragen", wichtig: true },
    { zahl: mitschriften, text: mitschriften === 1 ? "neue Mitschrift" : "neue Mitschriften", href: "/admin/mitschriften", wichtig: true },
    { zahl: wuensche, text: wuensche === 1 ? "offener Wunsch" : "offene Wünsche", href: "/admin/wuensche", wichtig: false },
    { zahl: fragen, text: fragen === 1 ? "offene Frage für den Lehrer" : "offene Fragen für den Lehrer", href: "/fragen", wichtig: false },
    { zahl: neueNutzer, text: "neue Nutzer in 7 Tagen", href: "/admin/nutzer", wichtig: false },
    { zahl: einladungen, text: einladungen === 1 ? "gültige Einladung" : "gültige Einladungen", href: "/admin/einladungen", wichtig: false },
  ];
  const hinweise = [
    schulen > 0 && { text: `${schulen === 1 ? "Eine Schule ist" : `${schulen} Schulen sind`} über der Schwelle aktiver Schüler (noch nicht offiziell)`, href: "/admin/schulen?ueber=1" },
    systemFehler.length > 0 && { text: `System: Problem bei ${systemFehler.join(", ")}`, href: "/admin/system" },
    fehlt.length > 0 && { text: `Impressum unvollständig: ${fehlt.join(", ")}`, href: "/admin/rechtliches" },
    !mailAn && { text: "E-Mail ist nicht eingerichtet: Willkommens-Mails, „Passwort vergessen“ und Einladungen gehen nicht raus", href: "/admin/email" },
    probleme > 0 && { text: `${probleme} Warnungen oder Fehler im Protokoll (letzte 7 Tage)`, href: "/admin/protokoll?stufe=fehler" },
    mailAn && !mail.empfaenger && { text: "Kein Empfänger für Benachrichtigungen eingetragen", href: "/admin/email" },
  ].filter(Boolean) as { text: string; href: string }[];

  return (
    <section className="panel zu-tun">
      <h2>Zu tun</h2>
      <div className="zu-tun-raster">
        {punkte.map((p) => (
          <Link key={p.href + p.text} href={p.href} className={`zu-tun-kachel${p.zahl > 0 && p.wichtig ? " wichtig" : ""}${p.zahl === 0 ? " leer" : ""}`}>
            <b>{p.zahl}</b>
            <span>{p.text}</span>
          </Link>
        ))}
      </div>
      {hinweise.map((h) => (
        <Link key={h.href + h.text} href={h.href} className="meldung fehler klein zu-tun-hinweis">
          ! {h.text} →
        </Link>
      ))}
    </section>
  );
}
