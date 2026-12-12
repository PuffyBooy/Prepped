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
import { SPRACHEN } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { begriff, TEXTE } from "./texte";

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
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].ue;
  const zahl = (n: number) => n.toLocaleString(SPRACHEN[sprache].intl);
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
  const systemFehler = system.kacheln.filter((k) => k.ampel === "fehler").map((k) => begriff(k.name, sprache));

  // Zu tun: was eine Zahl hat. Mit 0 wandert es in „Alles ruhig“.
  const punkte: Punkt[] = [
    { id: "anfragen", zahl: u.anfragen, text: t.punkte.anfragen(u.anfragen), unter: t.unter.anfragen, href: "/admin/anfragen", knopf: t.ansehen },
    { id: "vorschlaege", zahl: u.vorschlaege, text: t.punkte.vorschlaege(u.vorschlaege), unter: t.unter.vorschlaege, href: "/admin/vorschlaege", knopf: t.pruefen },
    { id: "mitschriften", zahl: u.mitschriften, text: t.punkte.mitschriften(u.mitschriften), unter: t.unter.mitschriften, href: "/admin/mitschriften", knopf: t.ansehen },
    { id: "meldungen", zahl: u.meldungen, text: t.punkte.meldungen(u.meldungen), unter: t.unter.meldungen, href: "/admin/meldungen", knopf: t.ansehen },
    { id: "feedback", zahl: u.feedback, text: t.punkte.feedback(u.feedback), unter: t.unter.feedback, href: "/admin/feedback", knopf: t.lesen },
    { id: "wuensche", zahl: u.wuensche, text: t.punkte.wuensche(u.wuensche), unter: t.unter.wuensche, href: "/admin/wuensche", knopf: t.ansehen },
    { id: "fragen", zahl: fragen, text: t.punkte.fragen(fragen), unter: t.unter.fragen, href: "/fragen", knopf: t.ansehen },
    { id: "probleme", zahl: u.probleme, text: t.punkte.probleme(u.probleme), unter: t.unter.probleme, href: "/admin/protokoll?stufe=fehler", knopf: t.ansehen },
  ];
  const hinweise = [
    ohneStufe.n > 0 && {
      text: t.ohneStufe(ohneStufe.n),
      unter: t.ohneStufeUnter,
      href: "/admin/klassen",
      knopf: t.ergaenzen,
    },
    schulen > 0 && { text: t.schwelle(schulen), unter: t.schwelleUnter, href: "/admin/schulen?ueber=1", knopf: t.ansehen },
    systemFehler.length > 0 && { text: t.server, unter: systemFehler.join(", "), href: "/admin/system", knopf: t.ansehen },
    fehlt.length > 0 && { text: t.impressum, unter: t.impressumFehlt(fehlt.map((f) => begriff(f, sprache)).join(", ")), href: "/admin/rechtliches", knopf: t.ergaenzen },
    !mailAn && { text: t.mailAus, unter: t.mailAusUnter, href: "/admin/email", knopf: t.einrichten },
    mailAn && !mail.empfaenger && { text: t.keinEmpfaenger, href: "/admin/email", knopf: t.eintragen },
    (u.gedrosselt || u.schulenGedrosselt > 0) && {
      text: u.gedrosselt ? t.gedrosselt : t.schulenGedrosselt(u.schulenGedrosselt),
      unter: t.budgetAus,
      href: "/admin/nutzung#kostenbremse",
      knopf: t.ansehen,
    },
  ].filter(Boolean) as Hinweis[];
  const offen = punkte.filter((p) => p.zahl > 0);
  const ruhig = punkte.filter((p) => p.zahl === 0);

  const bremse = !u.bremseAn
    ? t.bremseAus
    : u.kiBudget > 0
      ? t.bremse(u.kiProzent, dollar(u.kiBudget), u.gedrosselt)
      : t.keinBudget;
  const bestand = [
    { zahl: faecher.length, text: t.bestand.faecher, href: "/admin/faecher", neu: "/admin/faecher?neu=fach" },
    { zahl: klassen.n, text: t.bestand.klassen, href: "/admin/klassen", neu: "/admin/klassen?neu=klasse" },
    { zahl: kurse.n, text: t.bestand.kurse, href: "/admin/kurse", neu: "/admin/kurse?neu=kurs" },
    { zahl: personen.n, text: t.bestand.personen, href: "/admin/nutzer", neu: "/admin/einladungen" },
  ];
  const heute = new Intl.DateTimeFormat(SPRACHEN[sprache].intl, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Vienna" }).format(new Date());
  const anzahlOffen = offen.length + hinweise.length;

  return (
    <div className="stapel" style={{ gap: 32 }}>
      <p className="la-unter leise" style={{ marginTop: -8, fontSize: 17 }}>
        {heute}
        {startphase.aktiv && t.startphase(zahl(startphase.tageRest), startphase.tageRest)}
      </p>
      <div className="la-ue-raster">
        <section className="sticker gerade la-zutun zu-tun" aria-labelledby="la-zutun-titel">
          <div className="la-zutun-kopf">
            <h2 id="la-zutun-titel">{t.zuTun}</h2>
            {anzahlOffen > 0 ? <span className="abz neu">{t.offen(anzahlOffen)}</span> : <span className="abz live">{t.erledigt}</span>}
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
              <span className="haken-box an" aria-hidden /> {t.allesRuhig}
              {ruhig.map((p) => (
                <Link key={p.id} href={p.href} data-kachel={p.id}>
                  <b>0</b> {t.ruhig[p.id]}
                </Link>
              ))}
            </p>
          )}
        </section>

        <section className="la-heute" aria-labelledby="la-heute-titel" id="uebersicht-heute">
          <span className="la-kicker" id="la-heute-titel">
            {t.heute}
          </span>
          <div className="la-heute-raster">
            <Link href="/admin/nutzer" className="la-heute-kachel" data-kachel="aktiv">
              <b>{zahl(u.aktivHeute)}</b>
              <span>{t.aktivHeute}</span>
              <small>{t.in7Tagen(zahl(u.aktiv7Tage))}</small>
            </Link>
            <Link href="/admin/nutzung#kostenbremse" className={`la-heute-kachel${u.gedrosselt || u.schulenGedrosselt > 0 ? " wichtig" : ""}`} data-kachel="ki">
              <b>{dollar(u.kiHeute)}</b>
              <span>{t.kiHeute}</span>
              <small>
                {t.monat(dollar(u.kiMonat))} · {bremse}
              </small>
              {u.bremseAn && u.kiBudget > 0 && (
                <span className="la-meter">
                  <i style={{ width: `${Math.min(100, u.kiProzent)}%` }} />
                </span>
              )}
            </Link>
            <Link href="/admin/schulen" className="la-heute-kachel" data-kachel="schulen">
              <b>{zahl(u.neueSchulen)}</b>
              <span>{t.neueSchulen(u.neueSchulen)}</span>
              <small>{t.in7}</small>
            </Link>
            <Link href="/admin/einladungen" className="la-heute-kachel" data-kachel="einladungen">
              <b>{zahl(einladungen)}</b>
              <span>{t.einladungen(einladungen)}</span>
              <small>{t.neueNutzer(zahl(neueNutzer))}</small>
            </Link>
          </div>
        </section>
      </div>

      <section className="stapel" style={{ gap: 14 }} aria-labelledby="bestand-titel">
        <h2 id="bestand-titel" style={{ fontSize: 26, fontWeight: 850, letterSpacing: "-0.045em" }}>
          {t.bestandTitel}
        </h2>
        <div className="la-bestand" id="uebersicht-bestand">
          {bestand.map((k) => (
            <div key={k.text} className="la-bestand-kachel">
              <Link href={k.href}>
                <b>{zahl(k.zahl)}</b>
                <span>{k.text}</span>
              </Link>
              <Link href={k.neu} className="knopf geist klein la-bestand-neu" aria-label={t.neuAnlegen(k.text)}>
                <Ikon name="plus" groesse={15} />
                {t.neu}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
