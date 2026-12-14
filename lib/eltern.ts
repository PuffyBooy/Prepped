import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { mailBereit, mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailElternZustimmung } from "@/lib/mail-vorlagen";
import { protokollieren } from "@/lib/protokoll";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { tutorSpracheBereit } from "@/lib/tutor-sprache";
import { versuchErlaubt } from "@/lib/versuchsbremse";

/**
 * Etappe 4: Eltern-Zustimmung unter 14 (DSGVO Art. 8, in Österreich 14 Jahre). Schalter „eltern_zustimmung“.
 *
 * Gespeichert wird kein Geburtsdatum, nur die Antwort auf „Bist du mindestens 14?“ (user.mind14: null = noch nicht
 * gefragt). Wer unter 14 ist, kann alles ohne KI nutzen (lesen, Lernkarten, Gruppen). KI-Funktionen (Tutor, Hochladen,
 * KI-Übungen, Podcast …) gehen erst, wenn die Eltern über den Link in einer Mail zugestimmt haben (user.eltern_ok_am).
 * Gilt nur für Schüler:innen (Rolle „mitglied“). Ist der Schalter für eine Person aus, ändert sich für sie nichts.
 *
 * Der Link in der Mail enthält ein zufälliges Token; gespeichert wird nur sein sha256-Hash (wie bei Passwörtern:
 * wer die Datenbank liest, kann damit nicht zustimmen). Zugestimmt wird erst mit einem Knopf auf der Seite
 * /eltern/bestaetigen (POST), nicht schon beim Öffnen – Mail-Scanner öffnen Links von selbst.
 *
 * Kinderschutz (rechtliche Prüfung 12/2026):
 *   - Wer „unter 14“ angegeben hat, ist für die KI gesperrt, bis die Eltern zugestimmt haben – unabhängig vom Schalter
 *     (der Schalter regelt nur, ob Personen ohne Antwort zuerst gefragt werden und ob bei der Registrierung gleich eine
 *     Mail geht). Ein Häkchen „meine Eltern sind einverstanden“ o. Ä. hebt die Sperre nie auf: Alle KI-Wege fragen
 *     kiSperre / kiSperrGrund (auch die KI-Einwilligung im Tutor, app/konto/aktionen.ts kiEinwilligen).
 *   - „unter 14“ → „mindestens 14“ geht selbst nur, wenn die Eltern schon zugestimmt haben; sonst nur durch den Admin
 *     (mind14AdminSetzen). „noch nicht gefragt“ → Antwort und „mindestens 14“ → „unter 14“ gehen immer.
 *   - Jede Mail an die Eltern hat zusätzlich einen Widerrufs-Link (/eltern/widerrufen, eigenes Token, nur der Hash in
 *     user.eltern_widerruf_hash, ohne Ablauf). Widerruf → KI sofort wieder gesperrt, Angabe wieder „unter 14“, Protokoll.
 */

/** So lange gilt der Link in der Mail an die Eltern */
export const ELTERN_LINK_TAGE = 14;
/** Höchstens alle so viele Minuten eine Mail an die Eltern … */
const ELTERN_MAIL_ABSTAND_MINUTEN = 10;
/** … und höchstens so viele pro Tag */
const ELTERN_MAIL_PRO_TAG = 5;

export type ElternStand = {
  /** null = noch nicht gefragt */
  mind14: boolean | null;
  elternEmail: string | null;
  angefragtAm: Date | null;
  okAm: Date | null;
  /** gibt es einen noch gültigen Link (Mail verschickt, noch nicht benutzt)? */
  linkOffen: boolean;
};

/** Stand für die Anzeige im Browser (components/ElternBereich.tsx): Daten als Text */
export type ElternAnzeige = Omit<ElternStand, "angefragtAm" | "okAm"> & { angefragtAm: string | null; okAm: string | null };

export type KiSperre = {
  /** frage = „Bist du mindestens 14?“ noch nicht beantwortet; eltern = unter 14, Eltern haben noch nicht zugestimmt */
  art: "frage" | "eltern";
  text: string;
};

/** Wo man die Frage beantwortet und die Eltern-Adresse einträgt (Text zum Anzeigen) */
const KONTO_WEG = "Mein Konto → Alter und Eltern";

export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Stand der Person (Konto, Tutor, Admin) */
export async function elternStand(userId: string): Promise<ElternStand> {
  const [u] = await db
    .select({
      mind14: user.mind14,
      elternEmail: user.elternEmail,
      angefragtAm: user.elternAngefragtAm,
      okAm: user.elternOkAm,
      tokenHash: user.elternTokenHash,
      tokenBis: user.elternTokenBis,
    })
    .from(user)
    .where(eq(user.id, userId));
  return {
    mind14: u?.mind14 ?? null,
    elternEmail: u?.elternEmail ?? null,
    angefragtAm: u?.angefragtAm ?? null,
    okAm: u?.okAm ?? null,
    linkOffen: Boolean(u?.tokenHash && u.tokenBis && u.tokenBis > new Date()),
  };
}

export async function elternAnzeige(userId: string): Promise<ElternAnzeige> {
  const s = await elternStand(userId);
  return { ...s, angefragtAm: s.angefragtAm?.toISOString() ?? null, okAm: s.okAm?.toISOString() ?? null };
}

/**
 * Gilt die Eltern-Zustimmung überhaupt für diese Person? Schüler:in und Schalter an – oder kein ausdrückliches
 * „mindestens 14“ (noch nicht beantwortet oder „unter 14“): dann immer, weil die strengen KI-Funktionen (kiSperreStreng,
 * z. B. Hochladen) sie wie unter 14 behandeln – sie muss die Frage beantworten bzw. die Mail an die Eltern schicken können.
 */
export async function elternPflichtAn(ich: Pick<AktuellerNutzer, "id" | "rolle">): Promise<boolean> {
  if (ich.rolle !== "mitglied") return false;
  if (await schalterAn("eltern_zustimmung", ich)) return true;
  return (await elternStand(ich.id)).mind14 !== true;
}

/**
 * DIE gemeinsame Prüfung für alle KI-Funktionen von Schüler:innen (Tutor, Tutor-Sprache, Hochladen/Selbst bauen,
 * Stoff-Bau-Klär-Chat, Baukasten-KI, KI-Übungen, Podcast, Sprachen …). null = ja, sonst warum nicht (freundlicher Text).
 * Unter 14 ohne Eltern-OK: immer gesperrt (auch wenn der Schalter für die Person aus ist).
 */
export async function kiSperre(ich: Pick<AktuellerNutzer, "id" | "rolle">): Promise<KiSperre | null> {
  if (ich.rolle !== "mitglied") return null;
  const s = await elternStand(ich.id);
  if (s.mind14 === null) {
    if (!(await schalterAn("eltern_zustimmung", ich))) return null;
    return {
      art: "frage",
      text: `Bitte beantworte zuerst kurz eine Frage: Bist du mindestens 14 Jahre alt? Das geht direkt im Tutor oder unter ${KONTO_WEG}.`,
    };
  }
  if (s.mind14 === false && !s.okAm) {
    return {
      art: "eltern",
      text: s.linkOffen
        ? `Deine Eltern haben eine Mail von uns bekommen. Sobald sie zustimmen, kannst du die KI-Funktionen nutzen. Lernseiten, Lernkarten und Gruppen gehen schon jetzt. Mehr unter ${KONTO_WEG}.`
        : `Weil du unter 14 bist, müssen deine Eltern zustimmen, bevor du die KI-Funktionen nutzt. Trag ihre E-Mail-Adresse unter ${KONTO_WEG} ein – sie bekommen einen Link zum Zustimmen. Lernseiten, Lernkarten und Gruppen gehen schon jetzt.`,
    };
  }
  return null;
}

/**
 * Strenger Kinderschutz für neue KI-Funktionen (Lernen tiefer, 12/2026; auch Hochladen/Selbst bauen und Gruppen-Upload,
 * lib/selbst-bauen.ts, lib/schueler-upload.ts): Schüler:innen ohne ausdrückliches
 * „mindestens 14“ (mind14 false ODER noch nicht beantwortet) zählen wie unter 14 – KI erst mit Zustimmung der Eltern,
 * unabhängig vom Schalter „eltern_zustimmung“. Lehrkräfte und Admin: immer null.
 */
export async function kiSperreStreng(ich: Pick<AktuellerNutzer, "id" | "rolle">): Promise<KiSperre | null> {
  const normal = await kiSperre(ich);
  if (normal || ich.rolle !== "mitglied") return normal;
  const s = await elternStand(ich.id);
  if (s.mind14 === true || s.okAm) return null;
  return {
    art: "frage",
    text: `Diese KI-Funktion ist erst ab 14 oder mit Zustimmung deiner Eltern da. Gib unter ${KONTO_WEG} an, ob du mindestens 14 bist – sonst können deine Eltern dort zustimmen.`,
  };
}

/**
 * null = die Person darf KI-Funktionen (Tutor, Upload …) nutzen, sonst ein freundlicher Text.
 * (Wird auch beim Gruppen-Upload aufgerufen – Signatur nicht ändern.)
 */
export async function kiSperrGrund(ich: AktuellerNutzer): Promise<string | null> {
  return (await kiSperre(ich))?.text ?? null;
}

/**
 * „Bist du mindestens 14?“ ist Pflicht für Schüler:innen – beim Registrieren (app/registrieren/aktionen.ts), bei
 * „Fast fertig“ (Google/Apple, app/fast-fertig/aktionen.ts) und für ältere Konten ohne Antwort einmal als Fenster nach
 * dem Anmelden (components/AlterFrageFenster.tsx in app/layout.tsx). Grund: fast alles in Prepped ist KI.
 */
export const ALTER_FEHLT = "Bitte beantworte noch die Frage, ob du mindestens 14 Jahre alt bist.";

/** Text, wenn jemand selbst von „unter 14“ auf „mindestens 14“ wechseln will (Konto, Tutor) */
export const MIND14_WECHSEL_GESPERRT =
  "Du hast angegeben, dass du unter 14 bist. Das kannst du nicht selbst ändern, solange deine Eltern nicht zugestimmt haben. Bist du inzwischen 14? Dann bitte deine Eltern, über den Link in ihrer Mail zuzustimmen, oder sag deiner Lehrkraft Bescheid – sie kann uns bitten, die Angabe zu ändern.";

/**
 * Antwort auf „Bist du mindestens 14?“ speichern (die Person selbst). „unter 14“ → „mindestens 14“ nur, wenn die Eltern
 * schon zugestimmt haben – sonst könnte ein Kind die Eltern-Sperre mit einem Klick aufheben. Alles andere geht.
 */
export async function mind14Setzen(ich: Pick<AktuellerNutzer, "id" | "benutzername">, ja: boolean): Promise<{ ok: true } | { ok: false; text: string }> {
  if (ja) {
    const s = await elternStand(ich.id);
    if (s.mind14 === false && !s.okAm) {
      await protokollieren("warnung", "konten", `${ich.benutzername}: wollte „unter 14“ auf „mindestens 14“ ändern – ohne Eltern-Zustimmung abgelehnt`, { id: ich.id, name: ich.benutzername });
      return { ok: false, text: MIND14_WECHSEL_GESPERRT };
    }
  }
  await db.update(user).set({ mind14: ja, updatedAt: new Date() }).where(eq(user.id, ich.id));
  await protokollieren("info", "konten", `${ich.benutzername}: Alter angegeben (${ja ? "mindestens 14" : "unter 14"})`, { id: ich.id, name: ich.benutzername });
  return { ok: true };
}

/** Admin ändert die Altersangabe einer Schüler:in (z. B. nach Rückmeldung der Schule oder der Eltern) – mit Protokoll */
export async function mind14AdminSetzen(admin: Pick<AktuellerNutzer, "id" | "benutzername">, userId: string, ja: boolean): Promise<boolean> {
  const [u] = await db
    .update(user)
    .set({ mind14: ja, updatedAt: new Date() })
    .where(and(eq(user.id, userId), eq(user.role, "mitglied")))
    .returning({ name: user.username });
  if (!u) return false;
  await protokollieren("warnung", "konten", `Admin: Altersangabe von ${u.name ?? userId} auf „${ja ? "mindestens 14" : "unter 14"}“ gesetzt`, { id: admin.id, name: admin.benutzername }, { zielId: userId });
  return true;
}

const emailSchema = z.string().trim().toLowerCase().email("Bitte eine gültige E-Mail-Adresse angeben.").max(200);

/** Prüft die Eltern-Adresse (Registrieren, Konto). Gibt die Adresse oder einen Fehlertext zurück. */
export function elternEmailPruefen(roh: unknown, eigene: string | null): { email: string } | { fehler: string } {
  const g = emailSchema.safeParse(typeof roh === "string" ? roh : "");
  if (!g.success) return { fehler: g.error.issues[0].message };
  if (eigene && g.data === eigene.toLowerCase()) return { fehler: "Das ist deine eigene Adresse. Bitte die E-Mail-Adresse deiner Eltern eintragen." };
  return { email: g.data };
}

/**
 * Mail mit dem Zustimmungslink an die Eltern schicken (auch „erneut senden“, auch an eine neue Adresse).
 * Höchstens alle 10 Minuten und 5 pro Tag. Jede neue Mail macht den vorigen Link ungültig.
 */
export async function elternMailAnfordern(
  ich: Pick<AktuellerNutzer, "id" | "benutzername" | "vorname" | "email">,
  emailRoh: unknown,
): Promise<{ ok: boolean; text: string }> {
  const p = elternEmailPruefen(emailRoh, ich.email);
  if ("fehler" in p) return { ok: false, text: p.fehler };
  const s = await elternStand(ich.id);
  if (s.okAm) return { ok: true, text: "Deine Eltern haben schon zugestimmt." };
  if (s.angefragtAm && Date.now() - s.angefragtAm.getTime() < ELTERN_MAIL_ABSTAND_MINUTEN * 60_000) {
    const min = Math.max(1, Math.ceil((s.angefragtAm.getTime() + ELTERN_MAIL_ABSTAND_MINUTEN * 60_000 - Date.now()) / 60_000));
    return { ok: false, text: `Die Mail ist gerade erst verschickt worden. Eine neue geht in ${min} ${min === 1 ? "Minute" : "Minuten"}.` };
  }
  if (!(await mailBereit())) return { ok: false, text: "Der Mail-Versand ist gerade nicht eingerichtet. Bitte sag deiner Lehrkraft Bescheid." };
  if (!versuchErlaubt(`elternMail:${ich.id}`, ELTERN_MAIL_PRO_TAG, 24 * 60)) return { ok: false, text: "Heute sind schon genug Mails an deine Eltern gegangen. Morgen geht es wieder." };

  const token = randomBytes(32).toString("base64url");
  // eigenes Token zum Widerrufen: gilt ohne Ablauf (auch nach der Zustimmung), bis widerrufen oder eine neue Mail geht
  const widerrufToken = randomBytes(32).toString("base64url");
  const jetzt = new Date();
  const [anbieter, sprache] = await Promise.all([kiAnbieterLesen(), tutorSpracheBereit().catch(() => false)]);
  const [url, widerrufUrl] = await Promise.all([seitenUrl(`/eltern/bestaetigen?token=${token}`), seitenUrl(`/eltern/widerrufen?token=${widerrufToken}`)]);
  const kind = ich.vorname?.trim() || ich.benutzername;
  const ok = await mailEinreihen(p.email, mailElternZustimmung({ kind, benutzername: ich.benutzername, anbieter: anbieter.name, sprache, url, widerrufUrl, tage: ELTERN_LINK_TAGE }), "eltern");
  if (!ok) return { ok: false, text: "Die Mail konnte nicht verschickt werden. Bitte versuch es später nochmal." };
  await db
    .update(user)
    .set({
      elternEmail: p.email,
      elternTokenHash: tokenHash(token),
      elternTokenBis: new Date(jetzt.getTime() + ELTERN_LINK_TAGE * 86_400_000),
      elternWiderrufHash: tokenHash(widerrufToken),
      elternAngefragtAm: jetzt,
      updatedAt: jetzt,
    })
    .where(eq(user.id, ich.id));
  await protokollieren("info", "konten", `${ich.benutzername}: Mail zur Eltern-Zustimmung geschickt`, { id: ich.id, name: ich.benutzername });
  return { ok: true, text: `Die Mail an ${p.email} ist unterwegs. Sobald deine Eltern zustimmen, kannst du die KI-Funktionen nutzen.` };
}

/** Eltern-Adresse nur speichern, ohne Mail (beim Registrieren, wenn der Schalter für die Person aus ist) */
export async function elternEmailMerken(userId: string, email: string) {
  await db.update(user).set({ elternEmail: email, updatedAt: new Date() }).where(eq(user.id, userId));
}

export type ElternLink = { userId: string; kind: string; benutzername: string };

/** Wem gehört dieses Token? null = unbekannt, abgelaufen oder schon benutzt */
export async function elternLinkLesen(token: string): Promise<ElternLink | null> {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return null;
  const [u] = await db
    .select({ id: user.id, vorname: user.vorname, benutzername: user.displayUsername, username: user.username, name: user.name })
    .from(user)
    .where(and(eq(user.elternTokenHash, tokenHash(token)), gt(user.elternTokenBis, new Date()), isNull(user.elternOkAm)));
  if (!u) return null;
  const benutzername = u.benutzername || u.username || u.name;
  return { userId: u.id, kind: u.vorname?.trim() || benutzername, benutzername };
}

/** Eltern stimmen zu (Knopf auf /eltern/bestaetigen). Der Link gilt danach nicht mehr. */
export async function elternZustimmen(token: string): Promise<boolean> {
  const l = await elternLinkLesen(token);
  if (!l) return false;
  const [geaendert] = await db
    .update(user)
    .set({ elternOkAm: new Date(), elternTokenHash: null, elternTokenBis: null, updatedAt: new Date() })
    .where(and(eq(user.id, l.userId), eq(user.elternTokenHash, tokenHash(token))))
    .returning({ id: user.id });
  if (!geaendert) return false;
  await protokollieren("info", "konten", `Eltern von ${l.benutzername} haben der KI-Nutzung zugestimmt`, null, { zielId: l.userId });
  return true;
}

/** Eltern stimmen nicht zu: der Link gilt nicht mehr, KI bleibt gesperrt */
export async function elternAblehnen(token: string): Promise<boolean> {
  const l = await elternLinkLesen(token);
  if (!l) return false;
  await db.update(user).set({ elternTokenHash: null, elternTokenBis: null, updatedAt: new Date() }).where(eq(user.id, l.userId));
  await protokollieren("info", "konten", `Eltern von ${l.benutzername} haben der KI-Nutzung nicht zugestimmt`, null, { zielId: l.userId });
  return true;
}

/** Zustimmung zurücknehmen (Konto). Danach ist die KI wieder gesperrt, bis die Eltern erneut zustimmen. */
export async function elternWiderrufen(ich: Pick<AktuellerNutzer, "id" | "benutzername">) {
  await db.update(user).set({ elternOkAm: null, elternTokenHash: null, elternTokenBis: null, updatedAt: new Date() }).where(eq(user.id, ich.id));
  await protokollieren("info", "konten", `${ich.benutzername}: Eltern-Zustimmung zurückgenommen`, { id: ich.id, name: ich.benutzername });
}

/** Wem gehört dieser Widerrufs-Link? null = unbekannt oder schon benutzt. okAm: haben die Eltern gerade zugestimmt? */
export async function elternWiderrufLesen(token: string): Promise<(ElternLink & { okAm: Date | null }) | null> {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return null;
  const [u] = await db
    .select({ id: user.id, vorname: user.vorname, benutzername: user.displayUsername, username: user.username, name: user.name, okAm: user.elternOkAm, rolle: user.role })
    .from(user)
    .where(eq(user.elternWiderrufHash, tokenHash(token)));
  if (!u || u.rolle !== "mitglied") return null;
  const benutzername = u.benutzername || u.username || u.name;
  return { userId: u.id, kind: u.vorname?.trim() || benutzername, benutzername, okAm: u.okAm ?? null };
}

/**
 * Eltern widerrufen über den Link in ihrer Mail (Knopf auf /eltern/widerrufen, POST). Danach: keine Zustimmung mehr,
 * offener Zustimmungs-Link ungültig, Angabe wieder „unter 14“ (falls das Kind sie geändert hatte), KI sofort gesperrt.
 * Der Widerrufs-Link gilt danach nicht mehr; wann widerrufen wurde, bleibt als Nachweis (eltern_widerrufen_am).
 */
export async function elternWiderrufenPerLink(token: string): Promise<boolean> {
  const l = await elternWiderrufLesen(token);
  if (!l) return false;
  const jetzt = new Date();
  const [geaendert] = await db
    .update(user)
    .set({ elternOkAm: null, elternTokenHash: null, elternTokenBis: null, elternWiderrufHash: null, elternWiderrufenAm: jetzt, mind14: false, updatedAt: jetzt })
    .where(and(eq(user.id, l.userId), eq(user.elternWiderrufHash, tokenHash(token))))
    .returning({ id: user.id });
  if (!geaendert) return false;
  await protokollieren("warnung", "konten", `Eltern von ${l.benutzername} haben die Zustimmung zur KI-Nutzung widerrufen (Link in der Mail)`, null, { zielId: l.userId });
  return true;
}
