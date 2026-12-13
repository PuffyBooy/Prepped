import "server-only";
import { and, eq, isNull, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { erinnerungVersand, user } from "@/lib/db/schema";
import { abgemeldet, erinnerungEinstellungenLesen } from "@/lib/erinnerungen";
import { mailBereit, mailEinreihen, seitenUrl } from "@/lib/mail";
import { mitKennzeichen } from "@/lib/kennzeichen";
import { mailStartphaseEndet } from "@/lib/mail-vorlagen";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { gruenderBis, planNach, planVon, startphaseStand, zuweisungenVon } from "@/lib/plaene";
import { datumDeutsch, FUNKTIONEN, FUNKTIONS_LISTE } from "@/lib/plaene-katalog";
import { protokollieren } from "@/lib/protokoll";
import { heuteInWien, wienZuDate, ZEITZONE } from "@/lib/zeit";

/**
 * Etappe 3: Vorankündigung per Mail, bevor die Startphase endet (startphaseStand().vorankuendigung, Vorlauf im Admin).
 * Einmal pro Person und Startphasen-Ende – gemerkt in erinnerung_versand (art „startphase“, bezug_id = Ende als JJJJMMTT,
 * stufe = Ende). Nur Personen mit bestätigter E-Mail, keine Admins, keine Demo-Konten, keine gesperrten, nicht wer
 * „Hinweise zu meinem Plan“ abbestellt hat – und nur, wer danach Plus verliert (nicht, wer einen Plan über das Ende hinaus
 * hat, z. B. per Code oder über die Schule). Gründer:innen bekommen sie auch (mit dem Datum ihres Gründer-Vorteils).
 * Angestoßen stündlich aus lib/aufraeumen.ts (wie der Monatsbericht), verschickt wird zwischen 9 und 19 Uhr.
 */

let erledigtAm = "";

export function startphaseMailsWennFaellig() {
  return alsSystem(() => startphaseMailsIntern());
}

async function startphaseMailsIntern(): Promise<number> {
  const heute = heuteInWien();
  if (erledigtAm === heute) return 0;
  const sp = await startphaseStand(heute);
  if (!sp.vorankuendigung) return 0;
  const stunde = Number(new Date().toLocaleString("en-GB", { timeZone: ZEITZONE, hour: "2-digit", hour12: false }));
  if (stunde < 9 || stunde >= 19) return 0;
  if (!(await mailBereit()) || !(await erinnerungEinstellungenLesen()).plan) return 0;

  const bezugId = Number(sp.bis.replace(/-/g, ""));
  // Ende der Startphase: Ende des letzten Tags (Wiener Zeit)
  const ende = wienZuDate(`${sp.bis}T23:59`) ?? new Date(`${sp.bis}T23:59:00Z`);
  const gratisRang = (await planNach("gratis"))?.rang ?? 0;
  const funktionen = FUNKTIONS_LISTE.filter((f) => !f.startsWith("stapel_")).map((f) => FUNKTIONEN[f].name);

  // wer die Mail schon hat
  const schon = new Set(
    (await db.select({ id: erinnerungVersand.userId }).from(erinnerungVersand).where(and(eq(erinnerungVersand.art, "startphase"), eq(erinnerungVersand.bezugId, bezugId)))).map(
      (z) => z.id,
    ),
  );
  const kandidaten = (
    await db
      .select({ id: user.id, email: user.email, rolle: user.role, name: user.vorname, benutzer: user.username, gesperrt: user.banned })
      .from(user)
      .where(and(eq(user.emailVerified, true), ne(user.role, "admin"), isNull(user.demoWelt)))
  ).filter((u) => !schon.has(u.id) && u.email && !istPlatzhalterEmail(u.email) && !u.gesperrt);
  const aus = await abgemeldet("plan", kandidaten.map((u) => u.id));

  const url = mitKennzeichen(await seitenUrl("/konto/plan"), { quelle: "email", medium: "erinnerung", kampagne: "startphase" });
  const abmeldenUrl = await seitenUrl("/konto/benachrichtigungen#erinnerungen");
  let n = 0;
  for (const u of kandidaten) {
    if (aus.has(u.id)) continue;
    // Plan über das Ende hinaus (Code, Schule, Klasse …)? Dann verliert die Person nichts.
    const plaene = await zuweisungenVon(u.id);
    if (plaene.some((z) => z.p.rang > gratisRang && (!z.z.bis || z.z.bis > ende))) continue;
    const stand = await planVon({ id: u.id, rolle: u.rolle });
    const g = stand.gruender ? gruenderBis(sp) : null;
    // nur einmal: erst eintragen, dann einreihen
    const neu = await db
      .insert(erinnerungVersand)
      .values({ art: "startphase", bezugId, userId: u.id, stufe: sp.bis })
      .onConflictDoNothing()
      .returning({ id: erinnerungVersand.id });
    if (!neu.length) continue;
    await mailEinreihen(
      u.email,
      mailStartphaseEndet({
        name: u.name?.trim() || u.benutzer || "du",
        bisText: datumDeutsch(sp.bis),
        tage: Math.max(1, sp.tageRest),
        gruenderBisText: g ? datumDeutsch(g) : null,
        funktionen,
        url,
        abmeldenUrl,
      }),
      "startphase",
    );
    n++;
  }
  erledigtAm = heute;
  if (n) await protokollieren("info", "mail", `Startphase endet am ${datumDeutsch(sp.bis)}: Vorankündigung an ${n} ${n === 1 ? "Person" : "Personen"} eingereiht`);
  return n;
}
