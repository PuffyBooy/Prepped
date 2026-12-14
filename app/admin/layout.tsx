import type { Metadata } from "next";
import { Suspense } from "react";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { AdminKopf, AdminNavigation } from "./AdminNavigation";
import NeuMenue from "./NeuMenue";
import AdminSuche from "./AdminSuche";
import { db } from "@/lib/db";
import { klasse, mitschrift, schulAnfrage, user, wunsch } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { lehrkraefteLesen } from "@/lib/kurse";
import { offeneVorschlaege } from "@/lib/vorschlaege";
import { adminPflicht } from "@/lib/session";
import { GrosseAktionRahmen } from "@/components/GrosseAktion";
import { bestaetigungStand, pflichtAus } from "@/lib/grosse-aktion";
import { workerZustand } from "@/lib/job-einstellungen";
import { feedbackNeuAnzahl } from "@/lib/feedback";
import { meldungenOffenAnzahl } from "@/lib/meldungen";
import { schuelerStoffOffenAnzahl } from "@/lib/schueler-stoff-admin";
import Link from "next/link";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { mailBereit } from "@/lib/mail";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { TEXTE } from "./texte";

export const metadata: Metadata = { title: "Admin" };

const n = sql<number>`count(*)::int`;
const anzahl = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

/**
 * Rahmen für alle Admin-Seiten: links Übersicht · Schulen · Inhalte · Personen · KI · Postfach (unten Server · System),
 * oben Brotkrume, Überschrift, „+ Neu“ und die Tabs des Bereichs. Nur der Admin kommt hier rein.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ich = await adminPflicht();
  // Pflicht-2FA (lib/grosse-aktion.ts): ohne Zwei-Faktor oben ein Hinweis – große Aktionen sind dann gesperrt
  const zweiFaktorStand = bestaetigungStand(ich).catch(() => null);
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  // Etappe 3c: neues Feedback (läuft neben den anderen Abfragen)
  const feedbackZahl = feedbackNeuAnzahl().catch(() => 0);
  // Etappe 4: offene Meldungen („Fehler melden“)
  const meldungenZahl = meldungenOffenAnzahl().catch(() => 0);
  // Selbst bauen: Lernseiten von Schüler:innen, die noch nur für sie selbst sichtbar sind (Inhalte → Von Schüler:innen)
  const schuelerStoffZahl = schuelerStoffOffenAnzahl().catch(() => 0);
  // Status-Abzeichen neben der Überschrift auf „KI“ und „E-Mail“
  const statusZahl = Promise.all([tutorEinstellungenLesen().then((e) => e.apiKeyVorhanden).catch(() => false), mailBereit().catch(() => false)]);
  const [anfragen, mitschriften, wuensche, vorschlaege, faecher, klassen, personen, lehrkraefte, worker] = await Promise.all([
    anzahl(db.select({ n }).from(schulAnfrage).where(eq(schulAnfrage.status, "neu"))),
    anzahl(db.select({ n }).from(mitschrift).where(eq(mitschrift.status, "neu"))),
    anzahl(
      db
        .select({ n })
        .from(wunsch)
        .where(and(eq(wunsch.status, "offen"), sql`not exists (select 1 from "user" u where u.id = ${wunsch.userId} and u.demo_welt is not null)`)),
    ),
    offeneVorschlaege(),
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    db.select({ id: klasse.id, name: klasse.name, art: klasse.art }).from(klasse).where(isNull(klasse.demoWelt)).orderBy(asc(klasse.name)),
    anzahl(db.select({ n }).from(user).where(isNull(user.demoWelt))),
    lehrkraefteLesen(),
    // Seite mit eigenem Worker: meldet er sich nicht, deutlich oben auf jeder Admin-Seite
    workerZustand().catch(() => null),
  ]);
  const [feedback, meldungen, schuelerStoff, [kiAn, mailAn], zfStand] = await Promise.all([feedbackZahl, meldungenZahl, schuelerStoffZahl, statusZahl, zweiFaktorStand]);
  const zweiFaktorFehlt = Boolean(zfStand && !zfStand.totp && zfStand.passkeys === 0 && !pflichtAus());
  const zaehler = { anfragen, mitschriften, wuensche, vorschlaege, feedback, meldungen, schuelerStoff, postfach: anfragen + mitschriften + wuensche + vorschlaege + feedback + meldungen };
  const neu = (
    <Suspense>
      <NeuMenue
        daten={{
          faecher: faecher.map((f) => ({ slug: f.slug, name: f.name })),
          klassen: klassen.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true })),
          lehrkraefte: lehrkraefte.filter((l) => l.rolle === "lehrkraft" || l.rolle === "admin").map((l) => ({ id: l.id, name: l.name })),
        }}
      />
    </Suspense>
  );
  return (
    <GrosseAktionRahmen pflicht={zfStand?.pflicht ?? true} bis={zfStand?.bis ?? null}>
    <main className="seite admin-rahmen">
      <AdminNavigation zaehler={zaehler} anzahl={{ Inhalte: faecher.length, Personen: personen, Klassen: klassen.filter((k) => k.art === "klasse").length }} />
      <div className="admin-inhalt stapel">
        <AdminSuche />
        <AdminKopf zaehler={zaehler} neu={neu} status={{ ki: Boolean(kiAn), mail: Boolean(mailAn) }} />
        {worker?.still && (
          <p className="meldung fehler" role="alert" id="worker-still">
            {t.workerStill(meldung(worker.text, sprache))}{" "}
            <Link href="/admin/jobs">{t.zumHintergrund}</Link>
          </p>
        )}
        {zweiFaktorFehlt && (
          <p className="meldung fehler" role="status" id="zwei-faktor-fehlt">
            🔐 {t.zweiFaktorFehlt} <Link href="/konto/sicherheit">{t.zweiFaktorEinrichten}</Link>
          </p>
        )}
        {children}
      </div>
    </main>
    </GrosseAktionRahmen>
  );
}
