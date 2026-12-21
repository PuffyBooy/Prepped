/**
 * Datenbank-Tabellen (Drizzle ORM).
 *
 * Teil 1: Tabellen, die die Login-Bibliothek "Better Auth" braucht
 *         (user, session, account, verification, rate_limit).
 * Teil 2: Unsere eigenen Tabellen für Einstellungen und Statistik.
 *
 * Wenn du hier etwas änderst: `npm run db:generate` erzeugt daraus eine neue
 * Migration im Ordner drizzle/. Die wird beim Deploy automatisch ausgeführt.
 *
 * Row-Level-Security steht NICHT hier, sondern in drizzle/0023_rls_persoenlich.sql (und lib/db/rls.ts).
 */
import {
  type AnyPgColumn,
  bigint,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { customType } from "drizzle-orm/pg-core";

/** Rohe Bytes (bytea) – für Vektoren der Bedeutungssuche (Float32, lib/bedeutung.ts) */
const bytes = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

const zeit = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

/* ------------------------------------------------------------------ */
/* Teil 1: Better Auth                                                 */
/* ------------------------------------------------------------------ */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  // Wir verwenden keine echten E-Mail-Adressen. Better Auth braucht aber eine,
  // daher wird automatisch "<benutzername>@nutzer.sacrelernen.invalid" eingetragen.
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: zeit("created_at").notNull().defaultNow(),
  updatedAt: zeit("updated_at").notNull().defaultNow(),
  // username-Plugin
  username: text("username").unique(),
  displayUsername: text("display_username"),
  // admin-Plugin
  role: text("role").notNull().default("mitglied"),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: zeit("ban_expires"),
  // eigenes Feld: wann zuletzt eingeloggt
  lastLoginAt: zeit("last_login_at"),
  // Vor- und Nachname (zum Finden beim Hinzufügen; Pflicht – ältere Accounts tragen ihn beim nächsten Login nach)
  vorname: text("vorname").notNull().default(""),
  nachname: text("nachname").notNull().default(""),
  // feste, eindeutige Nummer jeder Person (z. B. #1042) – ändert sich nie, auch wenn der Name sich ändert
  nummer: integer("nummer")
    .notNull()
    .unique()
    .default(sql`nextval('user_nummer_seq')`),
  // Demo zum Ausprobieren: Nummer der Demo-Welt (null = echter Account). Wird nach 2 Stunden gelöscht.
  /** bis wann das Postfach (Glocke) gelesen ist */
  postfachGelesenAm: zeit("postfach_gelesen_am"),
  /** Einführungs-Tour gesehen (null = neuer Account, Tour startet beim ersten Besuch der Startseite) */
  tourGesehenAm: zeit("tour_gesehen_am"),
  /** Kurz-Touren einzelner Seiten, die schon gezeigt wurden (ids, „*“ = alle – bestehende Accounts) */
  hinweiseGesehen: jsonb("hinweise_gesehen").$type<string[]>().notNull().default([]),
  /** „Was ist neu?“ bis hierher gelesen */
  neuigkeitenGesehenAm: zeit("neuigkeiten_gesehen_am"),
  demoWelt: integer("demo_welt"),
  // twoFactor-Plugin: Zwei-Faktor-Anmeldung (freiwillig, im Konto einschaltbar)
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  /** Schule, zu der die Person hauptsächlich gehört (null = ohne Schule). Neue Gruppen bekommen diese Schule. */
  hauptSchuleId: integer("haupt_schule_id").references((): AnyPgColumn => schule.id, { onDelete: "set null" }),
  /** Tester-Gruppe (Etappe 3c): sieht Funktionen auf „nur Tester“, ein Beta-Abzeichen und den Feedback-Knopf */
  tester: boolean("tester").notNull().default(false),
  /** Aktives Feedback (lib/umfragen.ts): „Keine Fragen mehr zeigen“ unter Mein Konto – die kleinen Umfrage-Karten kommen nicht mehr */
  umfragenAus: boolean("umfragen_aus").notNull().default(false),
  /**
   * Etappe 4 (lib/eltern.ts): „Bist du mindestens 14?“ – null = noch nicht gefragt, true = ja, false = nein.
   * Unter 14 braucht die KI-Verarbeitung die Zustimmung der Eltern (Mail mit Bestätigungslink). Kein Geburtsdatum.
   */
  mind14: boolean("mind14"),
  /** Mail-Adresse der Eltern (nur unter 14) */
  elternEmail: text("eltern_email"),
  /** Zustimmungslink: Hash des Tokens (sha256, hex) und Ablauf */
  elternTokenHash: text("eltern_token_hash"),
  elternTokenBis: zeit("eltern_token_bis"),
  elternAngefragtAm: zeit("eltern_angefragt_am"),
  /** wann die Eltern zugestimmt haben (null = noch nicht) */
  elternOkAm: zeit("eltern_ok_am"),
  /**
   * Widerrufs-Link für die Eltern (lib/eltern.ts elternWiderrufLesen): Hash des Tokens (sha256, hex). Steht in jeder
   * Mail an die Eltern, gilt ohne Ablauf, bis widerrufen oder eine neue Mail geschickt wurde.
   */
  elternWiderrufHash: text("eltern_widerruf_hash"),
  /** wann die Eltern zuletzt über den Widerrufs-Link widerrufen haben (Nachweis, null = nie) */
  elternWiderrufenAm: zeit("eltern_widerrufen_am"),
  /** Konto neu: Farbe des Profilbilds (Initialen, kein Foto) – Schlüssel aus lib/konto-bereiche.ts BILD_FARBEN, null = Standard */
  bildFarbe: text("bild_farbe"),
  /**
   * Etappe 5 (Schalter wer_lernt_was): in den eigenen Gruppen zeigen, welches Thema ich gerade lerne, und im Mini-Profil
   * die Lerntage. Vorgabe AUS, auch für bestehende Konten (drizzle/0062) – erst, wenn die Person es im Konto einschaltet.
   */
  lernenZeigen: boolean("lernen_zeigen").notNull().default(false),
  /**
   * Ausbau interaktiv (Schalter klassen_puls, lib/klassen-puls.ts): „Klassen-Puls“ im Konto ausgeschaltet – die Person
   * sieht die anonyme Zeile „12 aus deiner Klasse haben heute schon … geübt“ nicht mehr UND wird auch nicht mitgezählt.
   */
  klassenPulsAus: boolean("klassen_puls_aus").notNull().default(false),
  /** Etappe 15 (Schalter baukasten_modi): Baukasten „einfach“ oder „profi“; null = Vorgabe (Lehrkraft/Admin Profi, sonst Einfach) */
  baukastenModus: text("baukasten_modus"),
  /**
   * Schalter „schulform“ (lib/schulform.ts): selbst gewählte Schulform (ahs, htl, hak, bhs, ms, andere); null = keine Wahl –
   * dann gilt die Schulform der Hauptschule, ohne Schule ist alles neutral. Prepped sortiert danach nur vor.
   */
  schulform: text("schulform"),
  /** Mehrsprachigkeit Etappe 2 (lib/sprache.ts): Sprache der App und der Mails, "de" oder "en" */
  sprache: text("sprache").notNull().default("de"),
  /** Etappe 5 (Schalter einladungslinks): persönlicher Einladungscode für /e/<code> (wird beim ersten Anzeigen erzeugt) */
  einladeCode: text("einlade_code").unique(),
  /** Etappe 5: über wessen persönlichen Einladungslink sich die Person registriert hat */
  eingeladenVon: text("eingeladen_von").references((): AnyPgColumn => user.id, { onDelete: "set null" }),
  /** Etappe 8: öffentliche Kurz-ID (6 Zeichen, angezeigt als P-XXXXXX, lib/kurz-id.ts) – zufällig, nicht erratbar, ändert sich nie */
  kurzId: text("kurz_id").notNull().unique().default(sql`prepped_kurz_id()`),
  /** Etappe 8: Benutzername ohne Punkt/Unterstrich/Bindestrich (lena.maier = lena_maier = lenamaier) – gegen Verwechsler; null = alte Doppelte */
  benutzernameSchluessel: text("benutzername_schluessel").unique(),
  /** Etappe 8: wann der Benutzername zuletzt geändert wurde (Umbenennen höchstens 1× pro Monat) */
  benutzernameGeaendertAm: zeit("benutzername_geaendert_am"),
  /** Etappe 8: Avatar aus dem Baukasten (lib/avatar.ts), null = Initialen auf bildFarbe */
  avatar: jsonb("avatar").$type<Record<string, string>>(),
  /** Etappe 9 (Einladungs-Programm): Farbe des Profilrahmens (Schlüssel aus BILD_FARBEN) – ab Stufe 3 wählbar, null = Limette */
  profilRahmen: text("profil_rahmen"),
}, (t) => [
  // Leistung: Anmelden (lib/auth.ts kontoHier) und Admin-Suche vergleichen klein geschrieben; die Namensprüfung
  // (lib/benutzername.ts) vergleicht bei alten Konten ohne Schlüssel den plattgedrückten Namen – ohne Index las jede
  // dieser Abfragen die ganze Tabelle. Die Ausdrücke müssen genau so in den Abfragen stehen.
  index("user_username_lower_idx").on(sql`lower(${t.username})`),
  index("user_email_lower_idx").on(sql`lower(${t.email})`),
  index("user_username_platt_idx").on(sql`regexp_replace(lower(${t.username}), '[._-]', '', 'g')`),
]);

/** Passkeys (Better Auth, @better-auth/passkey): öffentlicher Schlüssel eines Geräts – das Geheimnis bleibt am Gerät */
export const passkey = pgTable(
  "passkey",
  {
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    credentialID: text("credential_id").notNull(),
    counter: integer("counter").notNull(),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    transports: text("transports"),
    createdAt: zeit("created_at"),
    aaguid: text("aaguid"),
  },
  (t) => [index("passkey_user_idx").on(t.userId), uniqueIndex("passkey_credential_idx").on(t.credentialID)],
);

/** Zwei-Faktor-Anmeldung (Better Auth, twoFactor-Plugin): Geheimnis der Authenticator-App (verschlüsselt) und Ersatzcodes */
export const twoFactor = pgTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: zeit("locked_until"),
  },
  (t) => [index("two_factor_user_idx").on(t.userId), index("two_factor_secret_idx").on(t.secret)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: zeit("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: zeit("created_at").notNull().defaultNow(),
    updatedAt: zeit("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
    // Pflicht-2FA für große Admin-Aktionen (lib/grosse-aktion.ts): wann zuletzt frisch bestätigt (App-Code/Passkey),
    // und die offene Passkey-Aufgabe (Challenge) dafür
    bestaetigtAm: zeit("bestaetigt_am"),
    bestaetigungChallenge: text("bestaetigung_challenge"),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: zeit("access_token_expires_at"),
    refreshTokenExpiresAt: zeit("refresh_token_expires_at"),
    scope: text("scope"),
    // Passwort-Hash (argon2id), niemals das Passwort selbst
    password: text("password"),
    createdAt: zeit("created_at").notNull().defaultNow(),
    updatedAt: zeit("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: zeit("expires_at").notNull(),
    createdAt: zeit("created_at").notNull().defaultNow(),
    updatedAt: zeit("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/** Zähler für das Login-Limit (wie oft eine IP-Adresse es versucht hat). */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ------------------------------------------------------------------ */
/* Teil 2: eigene Tabellen                                             */
/* ------------------------------------------------------------------ */

/** Einfache Schlüssel/Wert-Einstellungen, z. B. Klassen-Code und Tageslimit. */
export const einstellung = pgTable("einstellung", {
  schluessel: text("schluessel").primaryKey(),
  wert: text("wert").notNull(),
  aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
});

/**
 * Admin-Schalter für die Sichtbarkeit eines Themas.
 * Gibt es hier keinen Eintrag, gilt "sichtbar" aus der meta.json.
 * thema_id hat die Form "fach/thema", z. B. "chemie/kohlenwasserstoffe-uebungen".
 */
export const themaSichtbarkeit = pgTable("thema_sichtbarkeit", {
  themaId: text("thema_id").primaryKey(),
  sichtbar: boolean("sichtbar").notNull(),
  aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
});

/** Ein Eintrag pro geöffneter Themen-Seite (für die Statistik). */
export const seitenaufruf = pgTable(
  "seitenaufruf",
  {
    id: serial("id").primaryKey(),
    // "set null": wird ein Nutzer gelöscht, bleiben die Zahlen pro Thema erhalten.
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    themaId: text("thema_id").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [
    index("seitenaufruf_user_idx").on(t.userId),
    index("seitenaufruf_thema_idx").on(t.themaId),
  ],
);

/** Ein Eintrag pro Frage an den KI-Tutor (für Tageslimit und Statistik). */
export const tutorFrage = pgTable(
  "tutor_frage",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    themaId: text("thema_id").notNull(),
    // Kalendertag in österreichischer Zeit (Europe/Vienna)
    tag: date("tag", { mode: "string" }).notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("tutor_frage_user_tag_idx").on(t.userId, t.tag)],
);

/**
 * Mehr Tutor-Fragen für einzelne Personen (vom Admin freigeschaltet).
 * eigenes_limit: dauerhaft eigenes Tageslimit statt des Klassen-Standards (null = Standard).
 * bonus + bonus_tag: zusätzliche Fragen nur an diesem einen Tag.
 */
export const tutorFreischaltung = pgTable("tutor_freischaltung", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  eigenesLimit: integer("eigenes_limit"),
  bonus: integer("bonus").notNull().default(0),
  bonusTag: date("bonus_tag", { mode: "string" }),
  aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
});

/**
 * Einwilligung in den KI-Tutor (Übermittlung der Fragen an den KI-Anbieter, derzeit in den USA).
 * Ohne Eintrag (oder mit älterer Version) fragt der Tutor vor der ersten Frage nach.
 * Widerruf = Eintrag löschen (unter „Mein Konto“).
 */
export const kiEinwilligung = pgTable("ki_einwilligung", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  version: text("version").notNull(),
  erteiltAm: zeit("erteilt_am").notNull().defaultNow(),
});

/**
 * Anfragen von der öffentlichen Startseite („Als Schule anfragen“).
 * Werden 12 Monate nach dem Eingang automatisch gelöscht (lib/aufraeumen.ts).
 */
export const schulAnfrage = pgTable(
  "schul_anfrage",
  {
    id: serial("id").primaryKey(),
    schule: text("schule").notNull(),
    ort: text("ort").notNull().default(""),
    name: text("name").notNull(),
    rolle: text("rolle").notNull(),
    email: text("email").notNull(),
    nachricht: text("nachricht").notNull().default(""),
    // "neu" | "in Kontakt" | "erledigt"
    status: text("status").notNull().default("neu"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("schul_anfrage_erstellt_idx").on(t.erstelltAm)],
);

/** Fehlgeschlagene Logins pro Benutzername (zusätzlicher Schutz gegen Passwort-Raten). */
export const loginFehlversuch = pgTable(
  "login_fehlversuch",
  {
    id: serial("id").primaryKey(),
    benutzername: text("benutzername").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("login_fehlversuch_name_idx").on(t.benutzername, t.erstelltAm)],
);

/**
 * Prüfungen (Schularbeit, Test, Stundenwiederholung …), die der Admin im Admin-Bereich anlegt.
 * Zusätzlich können Prüfungen auch in inhalte/<fach>/pruefungen.json stehen (siehe lib/pruefungen.ts).
 * "themen" sind die Ordnernamen der Themen im Fach, z. B. ["kohlenwasserstoffe"].
 */
export const pruefung = pgTable(
  "pruefung",
  {
    id: serial("id").primaryKey(),
    fach: text("fach").notNull(),
    art: text("art").notNull(),
    titel: text("titel").notNull(),
    datum: date("datum", { mode: "string" }).notNull(),
    themen: jsonb("themen").$type<string[]>().notNull().default([]),
    notiz: text("notiz").notNull().default(""),
    // gehört zu einem Kurs (sehen nur dessen Schüler); leer = für alle (wie früher)
    kursId: integer("kurs_id").references(() => kurs.id, { onDelete: "cascade" }),
    /**
     * Eigene Prüfung einer Schülerin/eines Schülers (/pruefungen → „Prüfung eintragen“): sieht NUR diese Person –
     * nicht Lehrkraft, Gruppe oder Admin. null = normale Prüfung (Kurs, Klasse oder für alle wie oben).
     */
    nurFuer: text("nur_fuer").references(() => user.id, { onDelete: "cascade" }),
    /** Etappe 14: Notenschlüssel der Lehrkraft – ab wie viel Prozent Note 1, 2, 3, 4 (null = Standard, lib/notenschluessel.ts) */
    notenschluessel: jsonb("notenschluessel").$type<number[]>(),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("pruefung_datum_idx").on(t.datum), index("pruefung_kurs_idx").on(t.kursId), index("pruefung_nur_fuer_idx").on(t.nurFuer)],
);

/**
 * Für welche Klassen eine Prüfung gilt (z. B. Kurs „Latein 8a/8b“, Test nur für 8a). Keine Zeile = für alle
 * (alle Klassen des Kurses bzw. alle mit dem Fach). Wird die Klasse gelöscht, verschwindet nur die Zuordnung.
 */
export const pruefungKlasse = pgTable(
  "pruefung_klasse",
  {
    pruefungId: integer("pruefung_id")
      .notNull()
      .references(() => pruefung.id, { onDelete: "cascade" }),
    klasseId: integer("klasse_id")
      .notNull()
      .references(() => klasse.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.pruefungId, t.klasseId] }), index("pruefung_klasse_klasse_idx").on(t.klasseId)],
);

/**
 * Stoff-Wünsche: Mitglieder schreiben rein, was noch fehlt („Bitte mehr Übungen zu Alkenen“).
 * fach/thema sind optional (null = allgemeiner Wunsch). status: "offen" oder "erledigt".
 * Wird ein Nutzer gelöscht, bleibt sein Wunsch ohne Namen erhalten.
 */
export const wunsch = pgTable(
  "wunsch",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    fach: text("fach"),
    thema: text("thema"),
    text: text("text").notNull(),
    status: text("status").notNull().default("offen"),
    antwort: text("antwort").notNull().default(""),
    /** an welchen Kurs (dessen Lehrkräfte sehen und beantworten den Wunsch); null = an den Admin */
    kursId: integer("kurs_id").references(() => kurs.id, { onDelete: "set null" }),
    /** in welcher Gruppe/Klasse geschrieben (nur deren Mitglieder sehen ihn); null = wie früher (allgemein bzw. Kurs) */
    klasseId: integer("klasse_id").references((): AnyPgColumn => klasse.id, { onDelete: "cascade" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    erledigtAm: zeit("erledigt_am"),
  },
  // kurs: offene Wünsche der eigenen Kurse (Postfach der Lehrkräfte, bei jedem Seitenaufruf)
  (t) => [index("wunsch_status_idx").on(t.status), index("wunsch_user_idx").on(t.userId, t.erstelltAm), index("wunsch_klasse_idx").on(t.klasseId), index("wunsch_kurs_idx").on(t.kursId, t.status)],
);

/** „Ich auch“-Stimmen zu einem Wunsch: pro Person und Wunsch höchstens eine. */
export const wunschStimme = pgTable(
  "wunsch_stimme",
  {
    wunschId: integer("wunsch_id")
      .notNull()
      .references(() => wunsch.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.wunschId, t.userId] })],
);

/**
 * Gespeicherte Tutor-Gespräche. Jede Person sieht nur ihre eigenen (auch der Admin sieht fremde nicht).
 * Werden nach der im Admin eingestellten Frist ohne neue Nachricht automatisch gelöscht (lib/aufraeumen.ts), und mit dem Account sowieso.
 * bereich = "fach/thema/bereich", wo das Gespräch begonnen hat.
 */
export const tutorChat = pgTable(
  "tutor_chat",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bereich: text("bereich").notNull(),
    titel: text("titel").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [index("tutor_chat_user_idx").on(t.userId, t.aktualisiertAm)],
);

/** Die Nachrichten eines Gesprächs. Fotos werden NICHT gespeichert, nur der Vermerk mitFoto. */
export const tutorNachricht = pgTable(
  "tutor_nachricht",
  {
    id: serial("id").primaryKey(),
    chatId: integer("chat_id")
      .notNull()
      .references(() => tutorChat.id, { onDelete: "cascade" }),
    rolle: text("rolle").notNull(), // "user" | "assistant"
    text: text("text").notNull(),
    mitFoto: boolean("mit_foto").notNull().default(false),
    /** Antwort mit Werkzeugen: Reihenfolge aus Text, „✓ Hat … nachgeschaut“ und Karten (lib/tutor-teile.ts). Ältere Antworten: null */
    teile: jsonb("teile"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("tutor_nachricht_chat_idx").on(t.chatId, t.id)],
);

/**
 * „Fragen für den Lehrer“: was jemand nicht versteht und in der nächsten Stunde fragen will.
 * Die Klasse sieht die Fragen ohne Namen, der Admin mit Namen. status: "offen" | "geklaert".
 */
export const lehrerFrage = pgTable(
  "lehrer_frage",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    fach: text("fach"),
    thema: text("thema"),
    text: text("text").notNull(),
    status: text("status").notNull().default("offen"),
    /** zu welchem Kurs (dessen Lehrkräfte sehen die Frage); null = allgemein */
    kursId: integer("kurs_id").references(() => kurs.id, { onDelete: "set null" }),
    /** in welcher Gruppe/Klasse gesammelt (nur deren Mitglieder sehen sie); null = wie früher */
    klasseId: integer("klasse_id").references((): AnyPgColumn => klasse.id, { onDelete: "cascade" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    geklaertAm: zeit("geklaert_am"),
  },
  // kurs: offene Fragen der eigenen Kurse (Postfach der Lehrkräfte, bei jedem Seitenaufruf)
  (t) => [
    index("lehrer_frage_status_idx").on(t.status),
    index("lehrer_frage_user_idx").on(t.userId, t.erstelltAm),
    index("lehrer_frage_klasse_idx").on(t.klasseId),
    index("lehrer_frage_kurs_idx").on(t.kursId, t.status),
  ],
);

/**
 * Hochgeladene Mitschriften (Fotos, PDF, Word, GoodNotes). Nur der Admin sieht und lädt sie herunter.
 * Die Datei selbst liegt im Upload-Ordner (Docker-Volume) unter dem Namen "datei".
 * status: "neu" | "verarbeitet".
 */
export const mitschrift = pgTable(
  "mitschrift",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    fach: text("fach"),
    thema: text("thema"),
    notiz: text("notiz").notNull().default(""),
    dateiname: text("dateiname").notNull(),
    datei: text("datei").notNull().unique(),
    groesse: integer("groesse").notNull(),
    typ: text("typ").notNull(),
    /** neu | verarbeitet (angenommen) | abgelehnt */
    status: text("status").notNull().default("neu"),
    /** an welchen Kurs (dessen Lehrkräfte prüfen die Einreichung); null = an den Admin */
    kursId: integer("kurs_id").references(() => kurs.id, { onDelete: "set null" }),
    /** Rückmeldung der Lehrkraft an die Person, die hochgeladen hat */
    antwort: text("antwort").notNull().default(""),
    geprueftVon: text("geprueft_von").references(() => user.id, { onDelete: "set null" }),
    geprueftAm: zeit("geprueft_am"),
    /** in einer Gruppe/Klasse geteilt (deren Mitglieder sehen und laden sie, RLS in drizzle/0043_gruppen.sql); null = privat wie früher */
    klasseId: integer("klasse_id").references((): AnyPgColumn => klasse.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [
    index("mitschrift_user_idx").on(t.userId, t.erstelltAm),
    index("mitschrift_status_idx").on(t.status),
    index("mitschrift_kurs_idx").on(t.kursId),
    index("mitschrift_klasse_idx").on(t.klasseId),
  ],
);

/* ------------------------------------------------------------------ */
/* Klassen und Abgaben (Phase 2)                                       */
/* ------------------------------------------------------------------ */

/**
 * Eine Schule (Etappe 1: nur die Tabelle; Schulverzeichnis, Schul-Admins und RLS kommen in Etappe 2).
 * Klassen, Gruppen und Kurse ohne Schule haben schule_id = null („ohne Schule“).
 */
export const schule = pgTable("schule", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  ort: text("ort").notNull().default(""),
  plz: text("plz").notNull().default(""),
  bundesland: text("bundesland").notNull().default(""),
  /** Schulkennzahl (null bei inoffiziellen Schulen) */
  skz: text("skz").unique(),
  /** AHS | BHS | MS | … */
  schultyp: text("schultyp").notNull().default(""),
  /** verzeichnis | inoffiziell | aktiv | pilot | partner | zahlend */
  status: text("status").notNull().default("inoffiziell"),
  offiziell: boolean("offiziell").notNull().default(false),
  /** nur bei offiziellen Schulen */
  subdomain: text("subdomain").unique(),
  logo: text("logo"),
  mailDomains: text("mail_domains").array().notNull().default(sql`'{}'::text[]`),
  verzeichnisStand: date("verzeichnis_stand", { mode: "string" }),
  /** Löschfristen, KI an/aus, Upload-Limits, AVV-Modus, Verantwortliche/Impressum */
  einstellungen: jsonb("einstellungen").$type<SchulEinstellungen>().notNull().default({}),
  erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  /** Etappe 2: eigene Akzentfarbe (#rrggbb, nur offizielle Schulen; null = Standard) */
  akzentfarbe: text("akzentfarbe"),
  /** Etappe 2: Adresse und Webseite aus dem Schulverzeichnis */
  strasse: text("strasse").notNull().default(""),
  webseite: text("webseite").notNull().default(""),
  /** Schulart laut Verzeichnis (Rohwert, z. B. „Allgemeinbildende höhere Schule“) */
  schulart: text("schulart").notNull().default(""),
  /** im Verzeichnis nicht mehr enthalten (aufgelassen) – wird nie gelöscht, solange sie benutzt wird */
  aufgelassenAm: date("aufgelassen_am", { mode: "string" }),
  /** Schul-Code: damit bestätigen Schüler und Lehrkräfte, dass sie an dieser Schule sind (null = keiner) */
  code: text("code").unique(),
  /** Etappe 8: öffentliche Kurz-ID (S-XXXXXX, lib/kurz-id.ts) */
  kurzId: text("kurz_id").notNull().unique().default(sql`prepped_kurz_id()`),
  /** Stichtag des BEV-Adressregisters, aus dem Straße und PLZ stammen (null = von Hand oder keine; dann nie überschrieben) */
  adresseStand: date("adresse_stand", { mode: "string" }),
});

/** Einstellungen einer Schule (vom Schul-Admin bzw. Plattform-Admin; fehlt ein Wert, gilt die Vorgabe der Plattform) */
export type SchulEinstellungen = {
  /** KI für Personen dieser Schule an (Vorgabe) oder aus */
  ki?: boolean;
  /** größte Datei beim Hochladen in MB (null = Vorgabe der Plattform) */
  uploadMaxMb?: number | null;
  /** Etappe 3: eigenes KI-Monatsbudget der Schule in Dollar (Kostenbremse pro Schule; null/fehlt = keins) */
  kiBudgetDollar?: number | null;
  /** Löschfristen in Monaten (null = Vorgabe) */
  loeschfristMonate?: { mitschriften?: number | null; abgaben?: number | null; tutorChats?: number | null };
  /** AVV-Modus: Schule ist Verantwortliche, Prepped Auftragsverarbeiter */
  avv?: boolean;
  /** Verantwortliche/Impressum der Schule (nur offizielle Schulen) */
  verantwortlich?: string;
};

/**
 * Wer gehört zu welcher Schule (Etappe 2). Eine Person kann an mehreren Schulen sein.
 * rolle: schueler | lehrkraft | schul_admin | botschafter.
 * bestaetigtDurch: mail_domain | code | lehrkraft | admin | null (= nur selbst angegeben, unbestätigt).
 */
export const schulMitglied = pgTable(
  "schul_mitglied",
  {
    schuleId: integer("schule_id")
      .notNull()
      .references(() => schule.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    rolle: text("rolle").notNull().default("schueler"),
    bestaetigtDurch: text("bestaetigt_durch"),
    bestaetigtAm: zeit("bestaetigt_am"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.schuleId, t.userId] }), index("schul_mitglied_user_idx").on(t.userId)],
);

/** Protokoll der Importe des Schulverzeichnisses (scripts/schulverzeichnis.ts) */
export const schulverzeichnisImport = pgTable("schulverzeichnis_import", {
  id: serial("id").primaryKey(),
  quelle: text("quelle").notNull(),
  stand: date("stand", { mode: "string" }),
  am: zeit("am").notNull().defaultNow(),
  neu: integer("neu").notNull().default(0),
  geaendert: integer("geaendert").notNull().default(0),
  aufgelassen: integer("aufgelassen").notNull().default(0),
  unveraendert: integer("unveraendert").notNull().default(0),
  hinweis: text("hinweis").notNull().default(""),
});

/** Was die Mitglieder einer Gruppe dürfen (der Gruppen-Admin darf immer alles). Fehlt ein Eintrag, gilt „alle“. */
export type GruppenRechteEinstellung = { einladen?: "alle" | "admins"; pruefungen?: "alle" | "admins" };

/**
 * Eine Klasse (z. B. "7B", Schuljahr "2026/27") – oder eine Gruppe (art = "gruppe"): von Schülern selbst angelegt,
 * ohne Lehrkraft. Mit dem Code treten Schüler selbst bei. Mitglieder, Codes, Einladungen, Prüfungen pro Klasse
 * funktionieren für beide; Kurse, Abgaben und Freigaben gibt es nur für art = "klasse".
 */
export const klasse = pgTable(
  "klasse",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    schuljahr: text("schuljahr").notNull().default(""),
    code: text("code").notNull().unique(),
    /** Schulstufe (8a → 8). Wird aus dem Namen erkannt, der Admin kann sie ändern. null = unbekannt. */
    stufe: integer("stufe"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    /** gehört zu einer Demo-Welt (wird mit ihr gelöscht, für echte Nutzer unsichtbar) */
    demoWelt: integer("demo_welt"),
    /** "klasse" (offiziell, mit Lehrkraft) | "gruppe" (von Schülern angelegt) */
    art: text("art").notNull().default("klasse"),
    /** Schule (null = ohne Schule) */
    schuleId: integer("schule_id").references(() => schule.id, { onDelete: "set null" }),
    /** Gruppe: wer sie angelegt hat */
    besitzerId: text("besitzer_id").references(() => user.id, { onDelete: "set null" }),
    /** Gruppe: was normale Mitglieder dürfen (lib/gruppen.ts) */
    rechte: jsonb("rechte").$type<GruppenRechteEinstellung>().notNull().default({}),
    /** Gruppe: mit dieser offiziellen Klasse verknüpft (die Inhalte bleiben in der Gruppe) */
    verknuepftMitKlasseId: integer("verknuepft_mit_klasse_id").references((): AnyPgColumn => klasse.id, { onDelete: "set null" }),
    /** Etappe 5: Gruppe wurde vom vorigen Jahrgang übernommen (Weitergabe-Link) – von dieser Gruppe */
    vorgaengerId: integer("vorgaenger_id").references((): AnyPgColumn => klasse.id, { onDelete: "set null" }),
    /** Etappe 8: öffentliche Kurz-ID (G-XXXXXX, lib/kurz-id.ts) */
    kurzId: text("kurz_id").notNull().unique().default(sql`prepped_kurz_id()`),
  },
  (t) => [index("klasse_art_idx").on(t.art), index("klasse_schule_idx").on(t.schuleId)],
);

/** Wer in welcher Klasse/Gruppe ist. rolle: "schueler" | "lehrkraft" | "gruppen_admin" (nur in Gruppen). */
export const klassenMitglied = pgTable(
  "klassen_mitglied",
  {
    klasseId: integer("klasse_id")
      .notNull()
      .references(() => klasse.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    rolle: text("rolle").notNull(),
    // true, wenn die Lehrkraft den Account selbst angelegt hat (nur dann darf sie das Passwort zurücksetzen)
    vonLehrkraftAngelegt: boolean("von_lehrkraft_angelegt").notNull().default(false),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.klasseId, t.userId] }), index("klassen_mitglied_user_idx").on(t.userId)],
);

/** Ein Beispiel auf einem Aufgabenblatt: Nummer und (optional) Unterpunkte, z. B. { id: "2.16", teile: ["a", "b"] }. */
export type Beispiel = { id: string; teile: string[] };
/** Freiwillige Beispiele mit Belohnung (z. B. „Plus“): verdient, wenn alle abgehakt sind. Zählen nicht zur Schwelle. */
export type BonusGruppe = { belohnung: string; eingabe: string; beispiele: Beispiel[] };

/**
 * Ein Aufgabenblatt ("Hausübung bis Freitag: 2.16a-d 2.18 3.1-3.4").
 * nachFrist: "verspaetet" (abhaken geht noch, wird markiert) oder "sperren".
 * schwelle: wie viel Prozent der Beispiele gemacht sein müssen (Standard 80).
 */
export const aufgabenblatt = pgTable(
  "aufgabenblatt",
  {
    id: serial("id").primaryKey(),
    // ältere Blätter hängen direkt an einer Klasse, neue an einem Kurs
    klasseId: integer("klasse_id").references(() => klasse.id, { onDelete: "cascade" }),
    kursId: integer("kurs_id").references(() => kurs.id, { onDelete: "cascade" }),
    titel: text("titel").notNull(),
    eingabe: text("eingabe").notNull(),
    beispiele: jsonb("beispiele").$type<Beispiel[]>().notNull(),
    frist: zeit("frist"),
    nachFrist: text("nach_frist").notNull().default("verspaetet"),
    schwelle: integer("schwelle").notNull().default(80),
    // Schüler können Fotos/Dateien ihrer Ausarbeitung hochladen
    dateiAbgabe: boolean("datei_abgabe").notNull().default(false),
    // freiwillige Bonus-Beispiele (z. B. für ein Plus) – zählen nicht zur Schwelle
    bonus: jsonb("bonus").$type<BonusGruppe[]>().notNull().default([]),
    // nach dem Schuljahreswechsel: nicht mehr in den offenen Abgaben
    archiviert: boolean("archiviert").notNull().default(false),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("aufgabenblatt_klasse_idx").on(t.klasseId), index("aufgabenblatt_kurs_idx").on(t.kursId)],
);

/** Ein abgehaktes Beispiel. */
export const abgabe = pgTable(
  "abgabe",
  {
    blattId: integer("blatt_id")
      .notNull()
      .references(() => aufgabenblatt.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    beispiel: text("beispiel").notNull(),
    verspaetet: boolean("verspaetet").notNull().default(false),
    erledigtAm: zeit("erledigt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.blattId, t.userId, t.beispiel] })],
);

/** "Bei diesem Beispiel habe ich eine Frage" – sieht nur die Lehrkraft der Klasse. */
export const abgabeFrage = pgTable(
  "abgabe_frage",
  {
    blattId: integer("blatt_id")
      .notNull()
      .references(() => aufgabenblatt.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    beispiel: text("beispiel").notNull(),
    text: text("text").notNull().default(""),
    beantwortet: boolean("beantwortet").notNull().default(false),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.blattId, t.userId, t.beispiel] })],
);

/** Ein Kommentar zum ganzen Blatt (z. B. "war krank am Mittwoch"). */
export const abgabeKommentar = pgTable(
  "abgabe_kommentar",
  {
    blattId: integer("blatt_id")
      .notNull()
      .references(() => aufgabenblatt.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.blattId, t.userId] })],
);

/**
 * Einladungslink (z. B. für Lehrkräfte): /einladung/<token>. Wer ihn öffnet, kann sich ohne Klassen-Code
 * registrieren und bekommt gleich die Rolle und (falls gesetzt) die Klasse.
 * maxNutzungen 0 = beliebig oft (bis gueltigBis).
 */
export const einladung = pgTable(
  "einladung",
  {
    id: serial("id").primaryKey(),
    /** der Link-Token, verschlüsselt (nur zum Anzeigen/Kopieren für die Person, die eingeladen hat) */
    token: text("token").notNull(),
    /** SHA-256 des Tokens – damit wird nachgeschlagen */
    tokenHash: text("token_hash").notNull().unique(),
    /** Zugangscode zum Eintippen (nur Großbuchstaben und Ziffern, z. B. K7PQ4XZ9 oder MATHE8A) – gleiche Wirkung wie der Link */
    code: text("code").unique(),
    rolle: text("rolle").notNull(),
    klasseId: integer("klasse_id").references(() => klasse.id, { onDelete: "set null" }),
    email: text("email"),
    notiz: text("notiz").notNull().default(""),
    maxNutzungen: integer("max_nutzungen").notNull().default(1),
    nutzungen: integer("nutzungen").notNull().default(0),
    gueltigBis: zeit("gueltig_bis").notNull(),
    widerrufen: boolean("widerrufen").notNull().default(false),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    zuletztGenutzt: zeit("zuletzt_genutzt"),
  },
  (t) => [index("einladung_erstellt_idx").on(t.erstelltAm)],
);

/**
 * Protokoll für den Admin: was passiert (Anmeldungen, Einladungen, Rollen, Passwörter, Einstellungen, E-Mails, Fehler).
 * stufe: "info" | "warnung" | "fehler". Wird 1 Jahr aufgehoben, IP-Adressen nur gekürzt.
 */
export const protokoll = pgTable(
  "protokoll",
  {
    id: serial("id").primaryKey(),
    zeit: zeit("zeit").notNull().defaultNow(),
    stufe: text("stufe").notNull(),
    bereich: text("bereich").notNull(),
    text: text("text").notNull(),
    werId: text("wer_id").references(() => user.id, { onDelete: "set null" }),
    wer: text("wer").notNull().default(""),
    ip: text("ip").notNull().default(""),
    /** Etappe 3c: betroffene Schule und Person (zum Filtern „alles zu dieser Schule/Person“) */
    schuleId: integer("schule_id"),
    zielId: text("ziel_id"),
  },
  (t) => [
    index("protokoll_zeit_idx").on(t.zeit),
    index("protokoll_bereich_idx").on(t.bereich, t.zeit),
    index("protokoll_schule_idx").on(t.schuleId, t.zeit),
    index("protokoll_ziel_idx").on(t.zielId, t.zeit),
    index("protokoll_wer_idx").on(t.werId, t.zeit),
  ],
);

/**
 * Ausgehende E-Mails (Warteschlange). Was nicht gleich klappt, wird später erneut versucht
 * (bis zu 5-mal, nach 5, 10, 20 … Minuten). Verschickte Mails werden nach 30 Tagen gelöscht.
 */
export const mailAusgang = pgTable(
  "mail_ausgang",
  {
    id: serial("id").primaryKey(),
    an: text("an").notNull(),
    betreff: text("betreff").notNull(),
    html: text("html").notNull(),
    text: text("text").notNull(),
    art: text("art").notNull().default(""),
    antwortAn: text("antwort_an"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    gesendetAm: zeit("gesendet_am"),
    versuche: integer("versuche").notNull().default(0),
    fehler: text("fehler").notNull().default(""),
    gesperrtBis: zeit("gesperrt_bis").notNull().defaultNow(),
  },
  (t) => [index("mail_ausgang_offen_idx").on(t.gesendetAm, t.gesperrtBis)],
);

/**
 * Messwerte für Admin → Überwachung (lib/messung.ts): je Minute und Name zusammengefasst, nach 2 Tagen zu Stunden.
 * art: anfrage (Seiten und API, name = Gruppe wie /admin/…), extern (KI, ElevenLabs …, name = Adresse), system (name = ram, platte, last …)
 */
export const messwert = pgTable(
  "messwert",
  {
    id: serial("id").primaryKey(),
    zeit: zeit("zeit").notNull(),
    /** minute | stunde */
    stufe: text("stufe").notNull().default("minute"),
    art: text("art").notNull(),
    name: text("name").notNull(),
    anzahl: integer("anzahl").notNull().default(0),
    fehler: integer("fehler").notNull().default(0),
    summeMs: bigint("summe_ms", { mode: "number" }).notNull().default(0),
    maxMs: integer("max_ms").notNull().default(0),
    p95Ms: integer("p95_ms").notNull().default(0),
    /** für system: der gemessene Wert (Prozent, Last …) */
    wert: doublePrecision("wert"),
  },
  (t) => [uniqueIndex("messwert_eindeutig_idx").on(t.zeit, t.stufe, t.art, t.name), index("messwert_art_zeit_idx").on(t.art, t.zeit)],
);

/**
 * Bedeutungssuche (lib/bedeutung.ts): Abschnitte der Lernseiten mit ihrem Vektor (384 Zahlen, lokal berechnet).
 * href = Adresse des Bereichs; hash = Fingerabdruck des Abschnitts (unverändert → nicht neu rechnen).
 */
export const einbettung = pgTable(
  "einbettung",
  {
    id: serial("id").primaryKey(),
    href: text("href").notNull(),
    teil: integer("teil").notNull(),
    titel: text("titel").notNull(),
    unter: text("unter").notNull().default(""),
    text: text("text").notNull(),
    hash: text("hash").notNull(),
    modell: text("modell").notNull(),
    vektor: bytes("vektor").notNull(),
    aktualisiert: zeit("aktualisiert").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("einbettung_href_teil_idx").on(t.href, t.teil)],
);

/**
 * Warteschlange für Hintergrund-Arbeit (Transkripte, PDF-Aufbereitung, KI-Seitenbau, Podcasts …), siehe lib/jobs.ts.
 * Ein laufender Job hält eine Sperre (gesperrt_bis), die er jede Minute verlängert. Stürzt der Server ab, läuft
 * die Sperre aus und der Job startet nach dem Neustart wieder. Vorübergehende Fehler werden später wiederholt.
 */
export const job = pgTable(
  "job",
  {
    id: serial("id").primaryKey(),
    art: text("art").notNull(),
    /** gleiche Arbeit nicht doppelt einreihen, z. B. „transkript:42“ */
    schluessel: text("schluessel"),
    daten: jsonb("daten").notNull().default({}),
    /** wartet | laeuft | fertig | fehler | abgebrochen */
    status: text("status").notNull().default("wartet"),
    /** kleiner = früher */
    prioritaet: integer("prioritaet").notNull().default(5),
    versuche: integer("versuche").notNull().default(0),
    maxVersuche: integer("max_versuche").notNull().default(3),
    faelligAm: zeit("faellig_am").notNull().defaultNow(),
    gesperrtBis: zeit("gesperrt_bis"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    gestartetAm: zeit("gestartet_am"),
    fertigAm: zeit("fertig_am"),
    fehler: text("fehler").notNull().default(""),
    /** wer den Job ausgelöst hat (für die Admin-Ansicht) */
    userId: text("user_id"),
  },
  (t) => [
    index("job_offen_idx").on(t.status, t.faelligAm),
    uniqueIndex("job_schluessel_offen_idx").on(t.schluessel).where(sql`status in ('wartet', 'laeuft')`),
  ],
);

/**
 * Ein Kurs = Fach × Klasse(n) × Lehrkraft(en), z. B. „Mathematik 8a“ bei Lehrkraft A.
 * „Mathematik 8c“ ist ein eigener Kurs (kann eine andere Lehrkraft haben). Ein Kurs kann mehrere Klassen
 * umfassen (z. B. Latein-Gruppe aus 8a und 8b). Schüler eines Kurses = Schüler seiner Klassen.
 */
export const kurs = pgTable("kurs", {
  id: serial("id").primaryKey(),
  /** Fach-Kürzel wie im Ordner inhalte/ (z. B. "mathematik") */
  fach: text("fach").notNull(),
  /** eigener Name; leer = „<Fach> <Klassen>“ */
  name: text("name").notNull().default(""),
  erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
  erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  /** gehört zu einer Demo-Welt (wird mit ihr gelöscht, für echte Nutzer unsichtbar) */
  demoWelt: integer("demo_welt"),
  /** Schule (null = ohne Schule) */
  schuleId: integer("schule_id").references(() => schule.id, { onDelete: "set null" }),
});

export const kursKlasse = pgTable(
  "kurs_klasse",
  {
    kursId: integer("kurs_id")
      .notNull()
      .references(() => kurs.id, { onDelete: "cascade" }),
    klasseId: integer("klasse_id")
      .notNull()
      .references(() => klasse.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.kursId, t.klasseId] }), index("kurs_klasse_klasse_idx").on(t.klasseId)],
);

export const kursLehrkraft = pgTable(
  "kurs_lehrkraft",
  {
    kursId: integer("kurs_id")
      .notNull()
      .references(() => kurs.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.kursId, t.userId] }), index("kurs_lehrkraft_user_idx").on(t.userId)],
);

/** Welcher Stoff (Thema, "fach/thema") welchem Kurs zugewiesen ist. */
export const kursThema = pgTable(
  "kurs_thema",
  {
    kursId: integer("kurs_id")
      .notNull()
      .references(() => kurs.id, { onDelete: "cascade" }),
    themaId: text("thema_id").notNull(),
    zugewiesenAm: zeit("zugewiesen_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.kursId, t.themaId] }), index("kurs_thema_thema_idx").on(t.themaId)],
);

/**
 * Wem ein Thema gehört (Lehrkraft) und ob es alle sehen dürfen.
 * Themen ohne Eintrag und ohne Kurs bleiben für alle sichtbar (so wie vor den Kursen).
 */
export const themaInfo = pgTable("thema_info", {
  themaId: text("thema_id").primaryKey(),
  besitzerId: text("besitzer_id").references(() => user.id, { onDelete: "set null" }),
  fuerAlle: boolean("fuer_alle").notNull().default(false),
  /** Allgemeiner Stoff: für welche Schulstufe (alle Klassen dieser Stufe sehen ihn, spätere Stufen zum Wiederholen) */
  stufe: integer("stufe"),
  /** optional: wofür der Stoff ist, z. B. „2. Schularbeit“ */
  wofuer: text("wofuer").notNull().default(""),
  /**
   * Etappe 4: Stoff einer Gruppe (aus dem Schüler-Upload) – nur die Mitglieder dieser Gruppe sehen ihn. besitzerId ist
   * dabei die Person, die hochgeladen hat (so bleibt der Stoff verborgen, auch wenn die Gruppe gelöscht wird).
   */
  klasseId: integer("klasse_id").references((): AnyPgColumn => klasse.id, { onDelete: "set null" }),
  /** Etappe 4: von der KI erstellt → Hinweis „Von KI erstellt – kann Fehler enthalten“ */
  ki: boolean("ki").notNull().default(false),
  /**
   * Etappe 5 (Schalter teilen): wer Gruppen-Stoff sieht – "gruppe" (nur die Gruppe) | "parallel" (dazu alle Gruppen und
   * Klassen derselben Schule und Schulstufe, nur lesen). Nur der Gruppen-Admin gibt frei.
   */
  /**
   * Selbst bauen (Schalter „selbst_bauen“): Stoff, den eine Schülerin/ein Schüler über „+ Hochladen“ nur für sich gebaut
   * hat. Sieht nur besitzerId, der Admin und die Lehrkräfte ihrer Kurse im selben Fach – bis der Admin ihn für alle oder
   * eine Klasse freigibt (dann privat = false). Gilt vor den Stufen-/Kurs-Regeln (lib/zugang.ts).
   */
  privat: boolean("privat").notNull().default(false),
  teilen: text("teilen").notNull().default("gruppe"),
  geteiltVon: text("geteilt_von").references(() => user.id, { onDelete: "set null" }),
  geteiltAm: zeit("geteilt_am"),
  /** Etappe 5: Kopie aus diesem Thema (Weitergabe an den nächsten Jahrgang) */
  herkunftThemaId: text("herkunft_thema_id"),
  /**
   * Schalter „klasse_teilen“ (lib/klasse-teilen.ts): Die Besitzerin/der Besitzer hat eigenen Stoff selbst mit der eigenen
   * Klasse geteilt – ohne Freigabe, auf eigene Verantwortung (privat = false, klasseId = offizielle Klasse). Gesetzt =
   * selbst geteilt (kann zurückgezogen werden); null = privat oder vom Admin freigegeben.
   */
  selbstGeteiltAm: zeit("selbst_geteilt_am"),
  aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
});

/**
 * Vorschlag einer Lehrkraft, allgemeinen Stoff zu ändern. Gilt erst, wenn der Admin ihn freigibt.
 * seiteId gesetzt = neue Fassung einer Lernseite (bloecke), sonst nur ein Hinweis (text).
 * status: "offen" | "angenommen" | "abgelehnt"
 */
export const stoffVorschlag = pgTable(
  "stoff_vorschlag",
  {
    id: serial("id").primaryKey(),
    themaId: text("thema_id").notNull(),
    seiteId: integer("seite_id").references(() => stoffSeite.id, { onDelete: "cascade" }),
    vonId: text("von_id").references(() => user.id, { onDelete: "set null" }),
    text: text("text").notNull().default(""),
    bloecke: jsonb("bloecke"),
    status: text("status").notNull().default("offen"),
    antwort: text("antwort").notNull().default(""),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    erledigtAm: zeit("erledigt_am"),
  },
  // von: Antworten auf eigene Vorschläge (Postfach der Lehrkräfte, bei jedem Seitenaufruf)
  (t) => [index("stoff_vorschlag_status_idx").on(t.status), index("stoff_vorschlag_von_idx").on(t.vonId, t.erledigtAm)],
);

/** Hochgeladene Ausarbeitung (Foto/PDF) zu einem Aufgabenblatt. Die Datei liegt im Upload-Ordner. */
export const abgabeDatei = pgTable(
  "abgabe_datei",
  {
    id: serial("id").primaryKey(),
    blattId: integer("blatt_id")
      .notNull()
      .references(() => aufgabenblatt.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    dateiname: text("dateiname").notNull(),
    datei: text("datei").notNull().unique(),
    groesse: integer("groesse").notNull(),
    typ: text("typ").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("abgabe_datei_blatt_idx").on(t.blattId, t.userId)],
);

/* ------------------------------------------------------------------ */
/* Block 2: Stoff im Browser (Baukasten), Material, KI-Seitenbau       */
/* ------------------------------------------------------------------ */

/** Fächer, die im Browser angelegt wurden (Fächer aus dem Ordner inhalte/ stehen hier nicht). */
export const fachInfo = pgTable("fach_info", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
  erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
});

/** Ein im Browser angelegtes Thema (Adresse /fach/slug). Themen aus dem Ordner inhalte/ stehen hier nicht. */
export const stoffThema = pgTable(
  "stoff_thema",
  {
    id: serial("id").primaryKey(),
    fach: text("fach").notNull(),
    slug: text("slug").notNull(),
    titel: text("titel").notNull(),
    /** JJJJ-MM-TT: wann das Thema drankommt (Sortierung) */
    datum: text("datum").notNull(),
    beschreibung: text("beschreibung").notNull().default(""),
    /** false = Entwurf (nur Lehrkraft und Admin sehen es) */
    sichtbar: boolean("sichtbar").notNull().default(false),
    nachschlagen: boolean("nachschlagen").notNull().default(false),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
    /** Etappe 8: öffentliche Kurz-ID (T-XXXXXX, lib/kurz-id.ts) */
    kurzId: text("kurz_id").notNull().unique().default(sql`prepped_kurz_id()`),
  },
  (t) => [uniqueIndex("stoff_thema_fach_slug_idx").on(t.fach, t.slug)],
);

/**
 * Eine Lernseite aus Bausteinen (lib/bloecke.ts). Hängt an einem Thema ("fach/thema") – das kann ein
 * Thema aus dem Ordner inhalte/ oder ein Thema aus stoff_thema sein.
 */
export const stoffSeite = pgTable(
  "stoff_seite",
  {
    id: serial("id").primaryKey(),
    themaId: text("thema_id").notNull(),
    slug: text("slug").notNull(),
    titel: text("titel").notNull(),
    beschreibung: text("beschreibung").notNull().default(""),
    /** Unterordner im Thema (z. B. „Übungen“), leer = ohne Ordner */
    ordner: text("ordner").notNull().default(""),
    reihenfolge: integer("reihenfolge").notNull().default(100),
    sichtbar: boolean("sichtbar").notNull().default(false),
    bloecke: jsonb("bloecke").notNull().default([]),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    aktualisiertVon: text("aktualisiert_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
    /** Etappe 8: öffentliche Kurz-ID (L-XXXXXX, lib/kurz-id.ts) */
    kurzId: text("kurz_id").notNull().unique().default(sql`prepped_kurz_id()`),
    /** Etappe 10: Start-Ansicht, die die KI beim Bauen vorschlägt (spickzettel | kapitel | zeitstrahl, lib/ansichten.ts); null = keine */
    ansichtVorschlag: text("ansicht_vorschlag"),
  },
  (t) => [uniqueIndex("stoff_seite_thema_idx").on(t.themaId, t.slug)],
);

/**
 * Etappe 10: Ansicht, die eine Person für eine Lernseite gewählt hat (Spickzettel, Kapitel, Zeitstrahl –
 * Schalter lernseiten_ansichten). Eine Zeile pro Person und Seite.
 */
export const seitenAnsicht = pgTable(
  "seiten_ansicht",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    seiteId: integer("seite_id")
      .notNull()
      .references(() => stoffSeite.id, { onDelete: "cascade" }),
    ansicht: text("ansicht").notNull(),
    geaendertAm: zeit("geaendert_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.seiteId] })],
);

/**
 * Etappe 10: Fach-Typ (sprache | mathe_naturwiss | informatik | text_gesellschaft | sonstiges, lib/fach-typ.ts), vom Admin oder
 * einer Lehrkraft gesetzt. Fehlt die Zeile, wird der Typ aus dem Fachnamen abgeleitet. Gilt für Fächer aus der
 * Datenbank und aus dem Ordner inhalte/ (darum nur der Slug, kein Fremdschlüssel).
 */
export const fachTyp = pgTable("fach_typ", {
  slug: text("slug").primaryKey(),
  typ: text("typ").notNull(),
  geaendertVon: text("geaendert_von").references(() => user.id, { onDelete: "set null" }),
  geaendertAm: zeit("geaendert_am").notNull().defaultNow(),
});

/** Frühere Fassungen einer Seite (zum Zurückholen, z. B. nach einer KI-Änderung) */
export const stoffSeiteVersion = pgTable(
  "stoff_seite_version",
  {
    id: serial("id").primaryKey(),
    seiteId: integer("seite_id")
      .notNull()
      .references(() => stoffSeite.id, { onDelete: "cascade" }),
    titel: text("titel").notNull(),
    bloecke: jsonb("bloecke").notNull(),
    grund: text("grund").notNull().default(""),
    von: text("von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("stoff_seite_version_idx").on(t.seiteId, t.erstelltAm)],
);

/** Material einer Lehrkraft: Dateien (PDF, Fotos, Word, PowerPoint, GoodNotes, Videos) und Video-Links. */
export const material = pgTable(
  "material",
  {
    id: serial("id").primaryKey(),
    besitzerId: text("besitzer_id").references(() => user.id, { onDelete: "set null" }),
    /** "fach/thema", zu dem das Material gehört (null = noch keinem Thema zugeordnet) */
    themaId: text("thema_id"),
    /** datei | video | link */
    art: text("art").notNull(),
    titel: text("titel").notNull(),
    dateiname: text("dateiname").notNull().default(""),
    /** interner Dateiname im Upload-Ordner (leer bei Links) */
    datei: text("datei").notNull().default(""),
    typ: text("typ").notNull().default(""),
    groesse: bigint("groesse", { mode: "number" }).notNull().default(0),
    url: text("url").notNull().default(""),
    /** ausgelesener Text (Word, PowerPoint, Text) für die KI; null = noch nicht/nicht möglich */
    text: text("text"),
    urheberrechtBestaetigt: boolean("urheberrecht_bestaetigt").notNull().default(false),
    /** aus welcher Schüler-Einreichung es übernommen wurde */
    herkunftMitschriftId: integer("herkunft_mitschrift_id"),
    /**
     * Transkript eines Videos (oder bei Links von Hand eingefügt): Abschnitte „[12:34] Text …“, eine Zeile je Abschnitt.
     * Status: "" (keins) | wartet | laeuft | fertig | fehler (lib/transkript.ts)
     */
    transkript: text("transkript"),
    transkriptStatus: text("transkript_status").notNull().default(""),
    transkriptFehler: text("transkript_fehler"),
    /** auto (ElevenLabs) | hand (eingefügt oder korrigiert) */
    transkriptQuelle: text("transkript_quelle"),
    transkriptAm: zeit("transkript_am"),
    /** Länge des Videos in Sekunden (für Video-Stellen) */
    dauerSek: integer("dauer_sek"),
    /** Mitschrift aus dem Unterricht: hat beim KI-Seitenbau Vorrang vor Buch & Co. */
    mitschrift: boolean("mitschrift").notNull().default(false),
    mitschriftDatum: date("mitschrift_datum", { mode: "string" }),
    /**
     * Große PDFs (zu groß oder zu viele Seiten für eine KI-Anfrage): einmal in Teilen von der KI abgeschrieben (lib/pdf-auszug.ts).
     * Status: "" | wartet | laeuft | fertig | fehler
     */
    auszug: text("auszug"),
    auszugStatus: text("auszug_status").notNull().default(""),
    auszugFehler: text("auszug_fehler"),
    auszugAm: zeit("auszug_am"),
    /** Zwischenstand beim Aufbereiten: bis zu dieser Seite ist der Auszug schon fertig (erste Seiten zuerst; Weitermachen nach Abbruch) */
    auszugBis: integer("auszug_bis"),
    /** Seitenzahl eines PDFs */
    seiten: integer("seiten"),
    /**
     * Fingerabdruck (SHA-256) der Datei, wie sie hochgeladen wurde – bleibt auch nach dem Verkleinern gleich.
     * Gleicher Fingerabdruck = gleiche Datei: wird beim Hochladen wiederverwendet bzw. in der Mediathek zusammengelegt.
     * Mehrere Einträge können sich so eine Datei („datei“) teilen; gelöscht wird sie erst mit dem letzten.
     */
    sha256: text("sha256"),
    /** Verkleinern (lib/verkleinern.ts): "" | wartet | laeuft | fertig | unnoetig | fehler */
    verkleinernStatus: text("verkleinern_status").notNull().default(""),
    /** Größe vor dem Verkleinern (Bytes) – für „von … auf … verkleinert“ und die Ersparnis */
    verkleinernVorher: bigint("verkleinern_vorher", { mode: "number" }),
    verkleinernFehler: text("verkleinern_fehler"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [
    index("material_besitzer_idx").on(t.besitzerId, t.erstelltAm),
    index("material_thema_idx").on(t.themaId),
    // Etappe 3c (Medienablage): „neueste zuerst“ und Fach-Ordner (thema_id LIKE 'fach/%')
    index("material_erstellt_idx").on(t.erstelltAm, t.id), // rückwärts gelesen = neueste zuerst
    index("material_thema_muster_idx").on(t.themaId.op("text_pattern_ops")),
    index("material_sha256_idx").on(t.sha256),
    index("material_datei_idx").on(t.datei),
  ],
);

/** Jede KI-Anfrage beim Seitenbau mit ihren Kosten (für das Monatsbudget pro Lehrkraft) */
export const kiNutzung = pgTable(
  "ki_nutzung",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    zweck: text("zweck").notNull(),
    modell: text("modell").notNull(),
    eingabeTokens: integer("eingabe_tokens").notNull().default(0),
    ausgabeTokens: integer("ausgabe_tokens").notNull().default(0),
    /** Kosten in Millionstel US-Dollar */
    kostenMikro: bigint("kosten_mikro", { mode: "number" }).notNull().default(0),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("ki_nutzung_user_idx").on(t.userId, t.erstelltAm)],
);

/** Ein KI-Auftrag (Seite bauen oder ändern). Läuft im Hintergrund, die Seite fragt den Stand ab. */
/**
 * „Stoff hochladen → mach daraus Stoff“ (Admin): die KI ordnet das Material in Themen, plant passende Seiten
 * (Zusammenfassung, Übungen, Lernkarten, Probetest …) und baut sie als Entwurf. Erst „Übernehmen“ macht sie sichtbar.
 * status: plant | baut | fertig | uebernommen | verworfen | fehler
 * plan: { hinweis, themen: [{ themaId, titel, neu, seiten: [{ vorlage, schwerpunkt, auftragId, seiteId }] }] }
 */
export const stoffBau = pgTable(
  "stoff_bau",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    /** null = die KI erkennt das Fach (pro Thema, auch mehrere Fächer in einem Stapel) */
    fach: text("fach"),
    stufe: integer("stufe"),
    wofuer: text("wofuer").notNull().default(""),
    pruefungId: integer("pruefung_id").references(() => pruefung.id, { onDelete: "set null" }),
    /** Lehrkraft: optionaler Kurs, dem die freigegebenen Themen zugewiesen werden */
    kursId: integer("kurs_id").references(() => kurs.id, { onDelete: "set null" }),
    /** Etappe 4: Schüler-Upload in dieser Gruppe – freigegebene Themen gehören der Gruppe (thema_info.klasse_id) */
    klasseId: integer("klasse_id").references((): AnyPgColumn => klasse.id, { onDelete: "cascade" }),
    /** Selbst bauen (Schalter „selbst_bauen“): Schüler-Stapel „nur für mich“ über „+ Hochladen“ – Themen werden privat (thema_info.privat) und gleich freigegeben */
    privat: boolean("privat").notNull().default(false),
    /** Etappe 4: Ergebnis der Vorprüfung (lib/vorpruefung.ts): { ok, unsicher, grund, dateien: [{ id, ok, grund }] } */
    vorpruefung: jsonb("vorpruefung"),
    /** Kosten des Stapels in Millionstel Dollar (Plan-Aufrufe + Seiten) */
    kostenMikro: bigint("kosten_mikro", { mode: "number" }).notNull().default(0),
    hinweis: text("hinweis").notNull().default(""),
    materialIds: jsonb("material_ids").notNull().default([]),
    status: text("status").notNull().default("plant"),
    plan: jsonb("plan"),
    /** Gespräch vor dem Bauen (Status denkt/klaert): [{ von: "ki" | "ich", text, fragen?, zeit }] */
    chat: jsonb("chat").notNull().default([]),
    /** letzter Vorschlag der KI im Gespräch ({ themen, hinweis, wuensche, bereit }) – „Jetzt bauen“ setzt ihn ohne neuen Plan-Aufruf um */
    vorschlag: jsonb("vorschlag"),
    fehler: text("fehler"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    fertigAm: zeit("fertig_am"),
  },
  (t) => [index("stoff_bau_user_idx").on(t.userId, t.erstelltAm)],
);

export const kiAuftrag = pgTable(
  "ki_auftrag",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    /** neu | aendern */
    art: text("art").notNull(),
    themaId: text("thema_id").notNull(),
    seiteId: integer("seite_id").references(() => stoffSeite.id, { onDelete: "cascade" }),
    /** Seitenart (stoff, lernkarten, uebungen, probetest, eigen) */
    vorlage: text("vorlage").notNull().default("eigen"),
    auftrag: text("auftrag").notNull().default(""),
    materialIds: jsonb("material_ids").notNull().default([]),
    /** wartet | laeuft | fertig | fehler | uebernommen | verworfen */
    status: text("status").notNull().default("wartet"),
    ergebnis: jsonb("ergebnis"),
    fehler: text("fehler"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    fertigAm: zeit("fertig_am"),
  },
  (t) => [index("ki_auftrag_user_idx").on(t.userId, t.erstelltAm), index("ki_auftrag_seite_idx").on(t.seiteId)],
);

/* ------------------------------------------------------------------ */
/* Block 3: Termine und Erinnerungen                                   */
/* ------------------------------------------------------------------ */

/** Welche Erinnerung schon an wen ging (damit jede nur einmal verschickt wird) */
export const erinnerungVersand = pgTable(
  "erinnerung_versand",
  {
    id: serial("id").primaryKey(),
    /** pruefung | abgabe | lehrkraft | admin */
    art: text("art").notNull(),
    /** id der Prüfung bzw. des Aufgabenblatts */
    bezugId: integer("bezug_id").notNull(),
    /** Empfänger (bei admin: leer) */
    userId: text("user_id").notNull().default(""),
    /** Stufe, z. B. "7" (Tage vorher) */
    stufe: text("stufe").notNull(),
    gesendetAm: zeit("gesendet_am").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("erinnerung_versand_idx").on(t.art, t.bezugId, t.userId, t.stufe)],
);

/** Erinnerungen, die eine Person abbestellt hat (pruefung | abgabe | lehrkraft) */
export const mailAbmeldung = pgTable(
  "mail_abmeldung",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    art: text("art").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.art] })],
);

/* ------------------------------------------------------------------ */
/* Block 6: Kalender-Abo, Mitteilungen                                 */
/* ------------------------------------------------------------------ */

/** Geheimer Link für das Kalender-Abo (Prüfungen und Abgabefristen im Handy-Kalender) */
export const kalenderToken = pgTable("kalender_token", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** der Link-Token, verschlüsselt (nur zum Anzeigen im Konto) */
  token: text("token").notNull(),
  /** SHA-256 des Tokens – damit wird nachgeschlagen */
  tokenHash: text("token_hash").notNull().unique(),
  erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  zuletztAbgerufen: zeit("zuletzt_abgerufen"),
});

/** Mitteilung einer Lehrkraft an alle Schüler eines Kurses („Morgen Taschenrechner mitnehmen“) */
export const kursMitteilung = pgTable(
  "kurs_mitteilung",
  {
    id: serial("id").primaryKey(),
    kursId: integer("kurs_id")
      .notNull()
      .references(() => kurs.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    vonId: text("von_id").references(() => user.id, { onDelete: "set null" }),
    perMail: boolean("per_mail").notNull().default(false),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("kurs_mitteilung_kurs_idx").on(t.kursId, t.erstelltAm)],
);

export const authSchema = { user, session, account, verification, rateLimit, twoFactor, passkey };

/**
 * Besucherstatistik – nur mit Einwilligung („Statistik“ im Cookie-Banner).
 * Keine IP-Adresse; „besucher“ ist eine Zufallszahl aus dem Cookie prepped_besucher.
 * Wird nach 14 Monaten gelöscht (lib/aufraeumen.ts).
 */
export const besuch = pgTable(
  "besuch",
  {
    id: serial("id").primaryKey(),
    tag: text("tag").notNull(),
    pfad: text("pfad").notNull(),
    besucher: text("besucher").notNull(),
    neu: boolean("neu").notNull().default(false),
    quelle: text("quelle").notNull().default(""),
    geraet: text("geraet").notNull().default(""),
    angemeldet: boolean("angemeldet").notNull().default(false),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("besuch_tag_idx").on(t.tag)],
);

/**
 * Demo zum Ausprobieren (/demo): jede Demo ist eine eigene kleine Welt mit Lehrkraft, Schüler:in, Mitschülern,
 * Klasse und Kurs. Nach 2 Stunden wird alles gelöscht (lib/demo.ts). Das Passwort gilt nur für den Rollenwechsel.
 */
export const demoWelt = pgTable("demo_welt", {
  id: serial("id").primaryKey(),
  lehrerId: text("lehrer_id").notNull(),
  schuelerId: text("schueler_id").notNull(),
  passwort: text("passwort").notNull(),
  bis: zeit("bis").notNull(),
  erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  /** Beispielkurs einer echten Lehrkraft (lehrerId): bleibt, bis sie ihn löscht; zählt nicht als Demo */
  beispiel: boolean("beispiel").notNull().default(false),
});

/* ------------------------------------------------------------------ */
/* Eigene Übungen der Schüler:innen (Übungssets, Versuche, Fehlerheft)  */
/* ------------------------------------------------------------------ */

/**
 * Ein Übungsset, das sich jemand aus dem Stoff bauen lässt (KI). Gehört nur der Person (RLS).
 * status: wartet → laeuft → fertig | fehler. bloecke = Bausteine wie auf einer Lernseite.
 */
export const uebungsset = pgTable(
  "uebungsset",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    titel: text("titel").notNull(),
    fach: text("fach").notNull(),
    /** Themen als "fach/thema" */
    themen: jsonb("themen").$type<string[]>().notNull().default([]),
    /** gewünschte Übungsarten (Baustein-Typen) */
    arten: jsonb("arten").$type<string[]>().notNull().default([]),
    schwierigkeit: text("schwierigkeit").notNull().default("gemischt"),
    anzahl: integer("anzahl").notNull().default(15),
    /** optional: für diese Prüfung (Hinweis an die KI, Anzeige) */
    pruefungId: integer("pruefung_id").references(() => pruefung.id, { onDelete: "set null" }),
    /** null = aus dem Stoff; "fehler" = Probe-Schularbeit aus dem Fehlerheft; "fehlerart:<Name>" = gezielt üben; "zusammenfassung" = Text statt Übungen */
    fokus: text("fokus"),
    bloecke: jsonb("bloecke").notNull().default([]),
    status: text("status").notNull().default("wartet"),
    fehler: text("fehler"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [index("uebungsset_user_idx").on(t.userId, t.aktualisiertAm)],
);

/** Ein Durchgang durch ein Set (Üben oder Prüfungsmodus) mit Ergebnis */
export const uebungsVersuch = pgTable(
  "uebungs_versuch",
  {
    id: serial("id").primaryKey(),
    setId: integer("set_id")
      .notNull()
      .references(() => uebungsset.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    modus: text("modus").notNull(),
    richtig: integer("richtig").notNull(),
    gesamt: integer("gesamt").notNull(),
    /** Note 1–5 (nur Prüfungsmodus) */
    note: integer("note"),
    dauerSek: integer("dauer_sek"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("uebungs_versuch_set_idx").on(t.setId)],
);

/**
 * Fehlerheft: jede falsch beantwortete Aufgabe (aus einem Set oder von einer Lernseite) als einzelner Baustein,
 * damit man genau sie später wieder üben kann. schluessel verhindert Doppelte (Quelle + Block + Nummer).
 */
export const fehlerheft = pgTable(
  "fehlerheft",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    schluessel: text("schluessel").notNull(),
    /** woher: "set:12" oder "seite:45" */
    quelle: text("quelle").notNull(),
    /** "fach/thema" (für die Gruppierung), falls bekannt */
    themaId: text("thema_id"),
    /** Etappe 14: Fach (Slug) – auch für Aufgaben ohne Thema (Matura, Probeschularbeit), damit das Fehlerheft für alle Fächer filtert */
    fach: text("fach"),
    titel: text("titel").notNull().default(""),
    frage: text("frage").notNull(),
    deine: text("deine").notNull().default(""),
    loesung: text("loesung").notNull().default(""),
    /** die Aufgabe als einzelner Baustein (zum Wiederholen) */
    block: jsonb("block").notNull(),
    /** typischer Fehler (z. B. „Vorzeichen“, „Akzente“) – für „Deine typischen Fehler“, lib/fehlerarten.ts */
    fehlerart: text("fehlerart"),
    /** wie viele Tipps beim letzten Versuch nötig waren */
    tipps: integer("tipps").notNull().default(0),
    wieOft: integer("wie_oft").notNull().default(1),
    /** Fehler-Training (Schalter „fehler_training“): Wiederholungs-Stufe 0–4 (Leitner-Kästen: 1, 3, 7, 14 Tage) */
    stufe: integer("stufe").notNull().default(0),
    /** wann der Eintrag wieder zum Üben dran ist (null = sofort) */
    faelligAm: zeit("faellig_am"),
    /** wie oft hintereinander richtig geübt */
    richtigSerie: integer("richtig_serie").notNull().default(0),
    geuebtAm: zeit("geuebt_am"),
    erledigt: boolean("erledigt").notNull().default(false),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("fehlerheft_schluessel_idx").on(t.userId, t.schluessel), index("fehlerheft_user_idx").on(t.userId, t.erledigt)],
);

/**
 * Schreibaufgabe (Baustein „schreiben“): Text einer Schülerin/eines Schülers mit der Korrektur der KI.
 * Sieht die Person selbst, der Admin und – über die App (lib/schreiben.ts) – die Lehrkraft, der die Lernseite gehört.
 */
export const schreibversuch = pgTable(
  "schreibversuch",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** "seite:45" oder "set:12" */
    quelle: text("quelle").notNull(),
    /** Lernseite (für die Ansicht der Lehrkraft), sonst null */
    seiteId: integer("seite_id"),
    blockId: text("block_id").notNull(),
    text: text("text").notNull(),
    /** Korrektur: Kriterien mit Punkten, markierte Fehler, Gesamteindruck */
    ergebnis: jsonb("ergebnis").notNull(),
    punkte: integer("punkte").notNull().default(0),
    maxPunkte: integer("max_punkte").notNull().default(0),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("schreibversuch_user_idx").on(t.userId, t.erstelltAm), index("schreibversuch_seite_idx").on(t.seiteId, t.erstelltAm)],
);

/**
 * Podcast zu einem Thema: ein Gespräch (Skript von der KI, gesprochen von ElevenLabs), einmal pro Thema für alle,
 * die das Thema sehen. datei liegt in uploads/podcasts. status: wartet → laeuft → fertig | fehler.
 * skript: [{ kapitel, sprecher: "A" | "B", text, start }] (start in Sekunden, zum Mitlesen und Springen).
 */
export const podcast = pgTable(
  "podcast",
  {
    id: serial("id").primaryKey(),
    /** "fach/thema" */
    themaId: text("thema_id").notNull(),
    /** 0 = Podcast zum ganzen Thema, sonst die Hörfassung dieser Lernseite (stoff_seite.id) */
    seiteId: integer("seite_id").notNull().default(0),
    titel: text("titel").notNull().default(""),
    status: text("status").notNull().default("wartet"),
    fehler: text("fehler"),
    skript: jsonb("skript").notNull().default([]),
    datei: text("datei"),
    dauerSek: integer("dauer_sek"),
    /** Fingerabdruck des Lernstoffs beim Erzeugen – ändert sich der Stoff, ist der Podcast „veraltet“ */
    stoffHash: text("stoff_hash"),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("podcast_thema_seite_idx").on(t.themaId, t.seiteId)],
);

/* ------------------------------------------------------------------ */
/* Etappe 3: Pläne, Einlösecodes, KI-Kostenbremse (lib/plaene.ts)      */
/* ------------------------------------------------------------------ */

/**
 * Ein Plan (Gratis, Plus, Schul-Plan …). Was er darf, steht in flags (Funktion → an/aus) und limits (Grenze → Zahl);
 * welche KI-Modelle er nutzt, in modelle (Aufgabe → Modell, leer = Vorgabe aus Admin → KI). Alles im Admin änderbar.
 * art: person | schule. rang: der höhere Rang gewinnt, wenn jemand mehrere Pläne hat.
 */
export const plan = pgTable("plan", {
  id: serial("id").primaryKey(),
  schluessel: text("schluessel").notNull().unique(),
  name: text("name").notNull(),
  beschreibung: text("beschreibung").notNull().default(""),
  art: text("art").notNull().default("person"),
  rang: integer("rang").notNull().default(0),
  flags: jsonb("flags").$type<Record<string, boolean>>().notNull().default({}),
  limits: jsonb("limits").$type<Record<string, number>>().notNull().default({}),
  modelle: jsonb("modelle").$type<Record<string, string>>().notNull().default({}),
  aktiv: boolean("aktiv").notNull().default(true),
  erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
});

/**
 * Wer welchen Plan hat (zusätzlich zu Gratis). ziel_art: person | klasse | schule; ziel_id = user.id bzw. Zahl als Text.
 * grund: manuell | code | gruender | kauf (kauf: später der Zahlungsanbieter, extern_id = seine Nummer).
 * bis = null: ohne Ende.
 */
export const planZuweisung = pgTable(
  "plan_zuweisung",
  {
    id: serial("id").primaryKey(),
    planId: integer("plan_id")
      .notNull()
      .references(() => plan.id, { onDelete: "cascade" }),
    zielArt: text("ziel_art").notNull(),
    zielId: text("ziel_id").notNull(),
    von: zeit("von").notNull().defaultNow(),
    bis: zeit("bis"),
    grund: text("grund").notNull().default("manuell"),
    notiz: text("notiz").notNull().default(""),
    codeId: integer("code_id"),
    externId: text("extern_id"),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("plan_zuweisung_ziel_idx").on(t.zielArt, t.zielId)],
);

/** Einlösecode für einen Plan (vom Admin erzeugt). laufzeit_tage = wie lange der Plan nach dem Einlösen gilt. */
export const einloeseCode = pgTable("einloese_code", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  planId: integer("plan_id")
    .notNull()
    .references(() => plan.id, { onDelete: "cascade" }),
  laufzeitTage: integer("laufzeit_tage").notNull().default(30),
  maxEinloesungen: integer("max_einloesungen").notNull().default(1),
  eingeloest: integer("eingeloest").notNull().default(0),
  /** bis wann der Code eingelöst werden kann (null = ohne Ende) */
  gueltigBis: date("gueltig_bis", { mode: "string" }),
  notiz: text("notiz").notNull().default(""),
  aktiv: boolean("aktiv").notNull().default(true),
  erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
  erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
});

/** Wer welchen Code eingelöst hat (jede Person einen Code nur einmal) */
export const einloesung = pgTable(
  "einloesung",
  {
    codeId: integer("code_id")
      .notNull()
      .references(() => einloeseCode.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    am: zeit("am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.codeId, t.userId] })],
);

/**
 * KI-Kostenbremse pro Monat: gesamt (ziel_id = '') oder pro Schule (ziel_id = schule.id).
 * Merkt sich, ob die 80-%-Mail schon raus ist und ob gerade gedrosselt wird. monat = 'YYYY-MM' (Wiener Zeit).
 */
export const kiBudget = pgTable(
  "ki_budget",
  {
    zielArt: text("ziel_art").notNull(),
    zielId: text("ziel_id").notNull().default(""),
    monat: text("monat").notNull(),
    gewarnt80: boolean("gewarnt_80").notNull().default(false),
    gedrosselt: boolean("gedrosselt").notNull().default(false),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.zielArt, t.zielId, t.monat] })],
);

/**
 * Feature-Schalter (Etappe 3c, lib/schalter.ts): für jede neue Funktion, wer sie sieht.
 * stufe: aus | tester | schule (nur schule_id, plus Tester) | alle. Welche Schalter es gibt, steht im Code (SCHALTER).
 */
export const funktionSchalter = pgTable("funktion_schalter", {
  schluessel: text("schluessel").primaryKey(),
  stufe: text("stufe").notNull().default("aus"),
  schuleId: integer("schule_id").references(() => schule.id, { onDelete: "set null" }),
  geaendertAm: zeit("geaendert_am").notNull().defaultNow(),
  geaendertVon: text("geaendert_von").references(() => user.id, { onDelete: "set null" }),
});

/**
 * Feedback (Etappe 3c, lib/feedback.ts): Text + automatisch Seite, Gerät/Browser, optional ein Bild.
 * status: neu | arbeit | erledigt. Die Antwort geht als Mitteilung (und Mail, wenn vorhanden) an die Person.
 */
export const feedback = pgTable(
  "feedback",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    text: text("text").notNull(),
    /** Pfad der Seite, auf der der Knopf gedrückt wurde (ohne Abfrage) */
    seite: text("seite").notNull().default(""),
    /** Funktion/Bereich, aus dem Pfad abgeleitet (zum Gruppieren) */
    funktion: text("funktion").notNull().default(""),
    /** kurz: Gerät · Browser · Bildschirm */
    geraet: text("geraet").notNull().default(""),
    /** Bild im Upload-Ordner (feedback/…), leer = keins */
    bild: text("bild").notNull().default(""),
    /** Etappe 6: Nachricht über das Kontaktformular (/kontakt) ohne Konto – Name und Adresse für die Antwort */
    kontaktName: text("kontakt_name").notNull().default(""),
    kontaktEmail: text("kontakt_email").notNull().default(""),
    status: text("status").notNull().default("neu"),
    antwort: text("antwort").notNull().default(""),
    beantwortetAm: zeit("beantwortet_am"),
    beantwortetVon: text("beantwortet_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  // user: Antworten auf eigenes Feedback (Postfach, bei jedem Seitenaufruf)
  (t) => [index("feedback_status_idx").on(t.status, t.erstelltAm), index("feedback_funktion_idx").on(t.funktion), index("feedback_user_idx").on(t.userId, t.beantwortetAm)],
);

/**
 * Etappe 4: „Fehler melden“ (lib/meldungen.ts) – Meldungen zu Stoff (meist von der KI erstellt) und automatische
 * Meldungen der Vorprüfung. Warteschlange im Admin (Postfach → Meldungen).
 * Kinderschutz (DSA Art. 16/17, drizzle/0072_melden_blockieren.sql): auch Meldungen zu Personen, Gruppen und Gruppeninhalten.
 *   art:    seite | person | gruppe | datei | frage | einladung
 *   grund:  falsch | unpassend | urheberrecht | anderes | vorpruefung (Seiten) · belaestigung | unangemessen | spam | urheberrecht | anderes (sonst)
 *   quelle: person | vorpruefung
 *   status: neu | ausgeblendet (bei Personen/Gruppen/Inhalten: „entfernt“) | erledigt | abgelehnt
 */
export const meldung = pgTable(
  "meldung",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    themaId: text("thema_id").notNull(),
    seiteId: integer("seite_id").references(() => stoffSeite.id, { onDelete: "set null" }),
    /** Gruppe, wenn der Stoff einer Gruppe gehört */
    klasseId: integer("klasse_id").references((): AnyPgColumn => klasse.id, { onDelete: "set null" }),
    stoffBauId: integer("stoff_bau_id").references(() => stoffBau.id, { onDelete: "set null" }),
    /** „Bild melden“ (Schalter freie_bilder): das gemeldete Webbild (Material mit Zeile in webbild) */
    materialId: integer("material_id").references((): AnyPgColumn => material.id, { onDelete: "set null" }),
    grund: text("grund").notNull().default("falsch"),
    quelle: text("quelle").notNull().default("person"),
    text: text("text").notNull().default(""),
    /** Pfad der Seite, auf der gemeldet wurde */
    pfad: text("pfad").notNull().default(""),
    status: text("status").notNull().default("neu"),
    antwort: text("antwort").notNull().default(""),
    bearbeitetAm: zeit("bearbeitet_am"),
    bearbeitetVon: text("bearbeitet_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    /** Was gemeldet ist (seite = Lernseite wie bisher) */
    art: text("art").notNull().default("seite"),
    /** Betroffene Person (gemeldete Person, Urheber:in des Inhalts, Absender:in der Einladung) – bekommt bei Entfernung die Begründung */
    zielUserId: text("ziel_user_id").references(() => user.id, { onDelete: "set null" }),
    /** id des gemeldeten Inhalts (mitschrift.id, lehrer_frage.id, gruppen_anfrage.id) */
    objektId: integer("objekt_id"),
    /** Was zum Zeitpunkt der Meldung zu sehen war (Name, Dateiname, Text) – für die Prüfung, auch wenn es danach weg ist */
    objektText: text("objekt_text").notNull().default(""),
  },
  // user: Antworten auf eigene Meldungen (Postfach, bei jedem Seitenaufruf); ziel: Entscheidungen für Betroffene
  (t) => [
    index("meldung_status_idx").on(t.status, t.erstelltAm),
    index("meldung_thema_idx").on(t.themaId),
    index("meldung_user_idx").on(t.userId, t.bearbeitetAm),
    index("meldung_ziel_idx").on(t.zielUserId, t.bearbeitetAm),
  ],
);

/**
 * Kinderschutz (lib/blockieren.ts): Person A (user_id) hat Person B (blockiert_id) blockiert. Dann gibt es zwischen
 * beiden keine Einladungen per Name, B sieht das Mini-Profil von A nicht, offene Einladungen zwischen beiden fallen weg.
 * Geht beim Löschen eines der beiden Konten mit (cascade).
 */
export const blockierung = pgTable(
  "blockierung",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    blockiertId: text("blockiert_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.blockiertId] }), index("blockierung_blockiert_idx").on(t.blockiertId)],
);

/**
 * Etappe 5 (Schalter teilen): Weitergabe einer Gruppe an den nächsten Jahrgang. Der Gruppen-Admin erzeugt einen Link
 * (/gruppen/weitergabe/<token>); wer ihn öffnet, legt eine neue Gruppe an (oder wählt eine eigene) und bekommt eine
 * KOPIE der Themen – ohne Mitglieder, Fortschritt und Prüfungen. Einmal einlösbar, 60 Tage gültig.
 */
export const weitergabe = pgTable(
  "weitergabe",
  {
    id: serial("id").primaryKey(),
    vonKlasseId: integer("von_klasse_id")
      .notNull()
      .references(() => klasse.id, { onDelete: "cascade" }),
    /** SHA-256 des Tokens (hex) – der Token selbst wird nur einmal angezeigt */
    tokenHash: text("token_hash").notNull().unique(),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    gueltigBis: zeit("gueltig_bis").notNull(),
    eingeloestKlasseId: integer("eingeloest_klasse_id").references(() => klasse.id, { onDelete: "set null" }),
    eingeloestVon: text("eingeloest_von").references(() => user.id, { onDelete: "set null" }),
    eingeloestAm: zeit("eingeloest_am"),
  },
  (t) => [index("weitergabe_klasse_idx").on(t.vonKlasseId)],
);

/**
 * Etappe 5 (Schalter challenges): ein Probetest, den eine Gruppe bis zu einem Datum gemeinsam macht. Rangliste nur mit
 * Personen, die mitgemacht haben. Keine Preise (Gewinnspiele erst mit eigenen Teilnahmebedingungen, Etappe 7).
 */
export const challenge = pgTable(
  "challenge",
  {
    id: serial("id").primaryKey(),
    klasseId: integer("klasse_id")
      .notNull()
      .references(() => klasse.id, { onDelete: "cascade" }),
    themaId: text("thema_id").notNull(),
    /** die Probetest-Seite */
    seiteId: integer("seite_id").references(() => stoffSeite.id, { onDelete: "cascade" }),
    titel: text("titel").notNull().default(""),
    /** letzter Tag (Wien), an dem Ergebnisse zählen */
    bis: date("bis", { mode: "string" }).notNull(),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("challenge_klasse_idx").on(t.klasseId, t.bis)],
);

/** Bestes Ergebnis einer Person in einer Challenge (punkte von maxPunkte), mit Zahl der Versuche */
export const challengeErgebnis = pgTable(
  "challenge_ergebnis",
  {
    challengeId: integer("challenge_id")
      .notNull()
      .references(() => challenge.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    punkte: doublePrecision("punkte").notNull().default(0),
    maxPunkte: doublePrecision("max_punkte").notNull().default(0),
    versuche: integer("versuche").notNull().default(1),
    erledigtAm: zeit("erledigt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.challengeId, t.userId] })],
);

/**
 * Etappe 8: frühere Benutzernamen. Bleiben 90 Tage reserviert (niemand anderer bekommt sie) und leiten /@alt weiter.
 * schluessel = Name ohne . _ - (wie user.benutzername_schluessel).
 */
export const benutzernameVerlauf = pgTable(
  "benutzername_verlauf",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    schluessel: text("schluessel").notNull(),
    /** bis wann der alte Name reserviert bleibt */
    reserviertBis: zeit("reserviert_bis").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("benutzername_verlauf_schluessel_idx").on(t.schluessel), index("benutzername_verlauf_user_idx").on(t.userId)],
);

/**
 * Etappe 8: Einladung in eine Gruppe über den genauen Benutzernamen. Die eingeladene Person muss annehmen.
 * status: "offen" | "angenommen" | "abgelehnt" | "zurueckgezogen"
 */
export const gruppenAnfrage = pgTable(
  "gruppen_anfrage",
  {
    id: serial("id").primaryKey(),
    klasseId: integer("klasse_id")
      .notNull()
      .references(() => klasse.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    vonId: text("von_id").references(() => user.id, { onDelete: "set null" }),
    status: text("status").notNull().default("offen"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    beantwortetAm: zeit("beantwortet_am"),
  },
  (t) => [
    uniqueIndex("gruppen_anfrage_offen_idx").on(t.klasseId, t.userId).where(sql`status = 'offen'`),
    index("gruppen_anfrage_user_idx").on(t.userId),
  ],
);

/* ------------------------------------------------------------------ */
/* Etappe 9: Einladungs-Programm (lib/einladen-programm.ts)            */
/* ------------------------------------------------------------------ */

/**
 * Bewertung einer Einladung über den persönlichen Link (user.eingeladen_von). Eine Zeile pro eingeladener Person,
 * angelegt beim Registrieren (ältere Einladungen ohne Zeile gelten als „ok“).
 * status: "ok" | "verdacht" (zählt erst nach Freigabe) | "frei" (Admin hat freigegeben) | "gesperrt" (zählt nie)
 * echtAm: wann die Person „echt dabei“ war (Mail bestätigt + 3 Lerntage in 14 Tagen); gezaehltMonat: in welchem Monat
 * sie bei der einladenden Person gezählt wurde (Obergrenze pro Monat).
 */
export const einladungWertung = pgTable(
  "einladung_wertung",
  {
    eingeladenerId: text("eingeladener_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    einladerId: text("einlader_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("ok"),
    /** Grund für den Verdacht (Gerät, Wegwerf-Mail, gleiche Mail …), sonst null */
    verdacht: text("verdacht"),
    echtAm: zeit("echt_am"),
    gezaehltMonat: text("gezaehlt_monat"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    geprueftVon: text("geprueft_von"),
    geprueftAm: zeit("geprueft_am"),
  },
  (t) => [index("einladung_wertung_einlader_idx").on(t.einladerId)],
);

/** Erreichte Stufen der Einladungs-Leiter (1, 3, 5, 10) – bleiben, auch wenn später eine Einladung gesperrt wird */
export const einladeBelohnung = pgTable(
  "einlade_belohnung",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stufe: integer("stufe").notNull(),
    erreichtAm: zeit("erreicht_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stufe] })],
);

/**
 * Plus-Guthaben (Tage). Wird nur gesammelt und angezeigt – einlösbar erst nach der Startphase (lib/plaene.ts,
 * Vorgabe ab 1.9.2027); bis dahin ist ohnehin alles gratis. quelle macht jede Gutschrift eindeutig (z. B. „stufe:3“).
 */
export const plusGuthaben = pgTable(
  "plus_guthaben",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tage: integer("tage").notNull(),
    grund: text("grund").notNull(),
    quelle: text("quelle").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    eingeloestAm: zeit("eingeloest_am"),
  },
  (t) => [uniqueIndex("plus_guthaben_quelle_idx").on(t.userId, t.quelle)],
);

/* ------------------------------------------------------------------ */
/* Etappe 11: Sprachen – Vokabeltrainer und Konjugation (Schalter sprachen_trainer, lib/sprachen.ts)   */
/* ------------------------------------------------------------------ */

/** Ein Eintrag einer Vokabelliste: wort = Fremdsprache, uebersetzung = Deutsch; id bleibt beim Bearbeiten gleich (Lernstand) */
export type VokabelEintrag = { id: string; wort: string; uebersetzung: string };

/**
 * Vokabelliste zu einem Thema ("fach/thema"). Eigene Listen sieht nur, wer sie angelegt hat; geteilte Listen (von
 * Lehrkraft/Admin, die das Thema bearbeiten dürfen) sehen alle, die das Thema sehen.
 * quelle: "eingabe" (getippt bzw. eingefügt) | "ki" (aus den Lernseiten erzeugt).
 */
export const vokabelListe = pgTable(
  "vokabel_liste",
  {
    id: serial("id").primaryKey(),
    themaId: text("thema_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    geteilt: boolean("geteilt").notNull().default(false),
    titel: text("titel").notNull(),
    quelle: text("quelle").notNull().default("eingabe"),
    /** Artikel (el/la, der/die/das …) beim Prüfen nicht verlangen */
    artikelOptional: boolean("artikel_optional").notNull().default(true),
    eintraege: jsonb("eintraege").$type<VokabelEintrag[]>().notNull().default([]),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [index("vokabel_liste_thema_idx").on(t.themaId), index("vokabel_liste_user_idx").on(t.userId)],
);

/**
 * Lernstand pro Person, Wort und Richtung (Leitner-System mit 5 Fächern, lib/sprachen.ts → LEITNER_TAGE).
 * richtung: "hin" (Fremdsprache → Deutsch) | "zurueck" (Deutsch → Fremdsprache).
 */
export const vokabelStand = pgTable(
  "vokabel_stand",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    listeId: integer("liste_id")
      .notNull()
      .references(() => vokabelListe.id, { onDelete: "cascade" }),
    eintragId: text("eintrag_id").notNull(),
    richtung: text("richtung").notNull(),
    fach: integer("fach").notNull().default(1),
    faelligAm: zeit("faellig_am").notNull().defaultNow(),
    richtig: integer("richtig").notNull().default(0),
    falsch: integer("falsch").notNull().default(0),
    geuebtAm: zeit("geuebt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.listeId, t.eintragId, t.richtung] }), index("vokabel_stand_faellig_idx").on(t.userId, t.faelligAm)],
);

/** Eine Zeit einer Verb-Tabelle: formen in der Reihenfolge der personen; regel = ein Satz zur Bildung (optional) */
export type VerbZeit = { name: string; formen: string[]; regel?: string };

/** Verb-Tabelle (Person × Zeit) zu einem Thema – Sichtbarkeit wie bei vokabel_liste. quelle: "eingabe" | "ki" */
export const verbTabelle = pgTable(
  "verb_tabelle",
  {
    id: serial("id").primaryKey(),
    themaId: text("thema_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    geteilt: boolean("geteilt").notNull().default(false),
    verb: text("verb").notNull(),
    bedeutung: text("bedeutung").notNull().default(""),
    personen: jsonb("personen").$type<string[]>().notNull().default([]),
    zeiten: jsonb("zeiten").$type<VerbZeit[]>().notNull().default([]),
    quelle: text("quelle").notNull().default("eingabe"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("verb_tabelle_thema_idx").on(t.themaId)],
);

/* ------------------------------------------------------------------ */
/* Etappe 14: Probeschularbeit, Notenrechner, Dranbleiben             */
/* Alle vier Tabellen gehören nur der Person selbst (RLS, drizzle/0059). */
/* ------------------------------------------------------------------ */

/**
 * Probeschularbeit: ein Übungsset (fokus „probeschularbeit“, Bausteine dort) plus Dauer, Notenschlüssel und Punkte je Aufgabe.
 * aufgaben: [{ blockId, titel, typ, punkte }] – die Punkte vergibt der Server (lib/probeschularbeit.ts), nicht die KI.
 * status: offen → abgegeben. ergebnis: Punkte je Aufgabe, Bewertung offener Antworten (wie Schreibversuch), verlorene Punkte.
 */
export const probeschularbeit = pgTable(
  "probeschularbeit",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    setId: integer("set_id")
      .notNull()
      .references(() => uebungsset.id, { onDelete: "cascade" }),
    fach: text("fach").notNull(),
    minuten: integer("minuten").notNull(),
    /** Prüfung aus dem Kalender („12“ oder „d-chemie-0“, wie lib/pruefungen.ts), sonst null */
    pruefungRef: text("pruefung_ref"),
    /** „schularbeit“ oder „matura“ (Probe-Matura, Schalter „probe_matura“, lib/probe-matura.ts) */
    art: text("art").notNull().default("schularbeit"),
    /** Probe-Matura: Matura-Fach aus lib/matura.ts (z. B. „mathe-ahs“) */
    maturaFach: text("matura_fach"),
    /** ab wie viel Prozent Note 1, 2, 3, 4 */
    schluessel: jsonb("schluessel").$type<number[]>().notNull(),
    aufgaben: jsonb("aufgaben").notNull().default([]),
    maxPunkte: integer("max_punkte").notNull().default(0),
    status: text("status").notNull().default("offen"),
    gestartetAm: zeit("gestartet_am"),
    abgegebenAm: zeit("abgegeben_am"),
    punkte: integer("punkte"),
    note: integer("note"),
    dauerSek: integer("dauer_sek"),
    ergebnis: jsonb("ergebnis"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("probeschularbeit_user_idx").on(t.userId, t.erstelltAm), uniqueIndex("probeschularbeit_set_idx").on(t.setId)],
);

/**
 * Notenrechner „Was brauche ich für den Zweier?“: pro Person und Fach die bisherigen Noten (eintraege), Gewichtung je Art,
 * Zielnote und der eigene Notenschlüssel (für die Probeschularbeit; null = Standard).
 */
export const notenrechner = pgTable(
  "notenrechner",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    fach: text("fach").notNull(),
    eintraege: jsonb("eintraege").notNull().default([]),
    gewichte: jsonb("gewichte"),
    ziel: integer("ziel").notNull().default(2),
    schluessel: jsonb("schluessel").$type<number[]>(),
    aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.fach] })],
);

/**
 * Dranbleiben: ein Eintrag pro Person und Tag (Wiener Datum) – gelöste Aufgaben und Lernzeit in Sekunden.
 * erreicht wird gesetzt, sobald das Tagesziel an diesem Tag geschafft ist (bleibt, auch wenn man das Ziel später ändert).
 */
export const lernTag = pgTable(
  "lern_tag",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tag: date("tag", { mode: "string" }).notNull(),
    aufgaben: integer("aufgaben").notNull().default(0),
    sekunden: integer("sekunden").notNull().default(0),
    erreicht: boolean("erreicht").notNull().default(false),
    letzteAktivitaet: zeit("letzte_aktivitaet"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tag] })],
);

/**
 * Persönliche Einstellungen fürs Dranbleiben: Tagesziel (art „minuten“ oder „aufgaben“, menge) und die Lernpläne
 * rückwärts ab einer Prüfung (lernplaene: [{ pruefungRef, titel, fach, datum, tage: [{ datum, punkte, wiederholen, erledigt }] }]).
 */
export const dranbleiben = pgTable("dranbleiben", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  zielArt: text("ziel_art").notNull().default("minuten"),
  zielMenge: integer("ziel_menge").notNull().default(10),
  lernplaene: jsonb("lernplaene").notNull().default([]),
  /** Schalter „wochenziel“ (lib/wochenziel.ts): Lerntage pro Woche (3, 4 oder 5), im Konto wählbar */
  wochenZiel: integer("wochen_ziel").notNull().default(5),
  aktualisiertAm: zeit("aktualisiert_am").notNull().defaultNow(),
});

/**
 * Aktives Feedback (In-App-Mikro-Umfragen, lib/umfragen.ts): eine Zeile pro Antwort.
 *   stelle: übung | tutor | abgabe | lernkarten | probe | ki_freigabe | tour | empfehlung (UMFRAGE_STELLEN)
 *   wert:   Gesichter 1 (schlecht) · 2 · 3 (gut); Tutor-Daumen 1 (👎) · 3 (👍); Empfehlung 0–10
 *   gruende: angetippte Chips (Schlüssel, mit Komma), text: freiwilliger Satz (unter 14 nie)
 *   bezug:  worauf sich die Antwort bezieht (z. B. Übungs-Set-ID, Tutor-Nachricht-ID), leer = allgemein
 * Pro Person, Stelle und Bezug höchstens eine Antwort (eine neue ersetzt die alte, z. B. Daumen umentschieden).
 */
export const umfrageAntwort = pgTable(
  "umfrage_antwort",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    stelle: text("stelle").notNull(),
    wert: integer("wert").notNull(),
    gruende: text("gruende").notNull().default(""),
    text: text("text").notNull().default(""),
    bezug: text("bezug").notNull().default(""),
    fach: text("fach").notNull().default(""),
    seite: text("seite").notNull().default(""),
    rolle: text("rolle").notNull().default(""),
    schuleId: integer("schule_id").references(() => schule.id, { onDelete: "set null" }),
    /** Text zusätzlich ins Feedback-Postfach gelegt (zum Antworten) */
    feedbackId: integer("feedback_id").references(() => feedback.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [
    index("umfrage_antwort_stelle_idx").on(t.stelle, t.erstelltAm),
    uniqueIndex("umfrage_antwort_einmal_idx").on(t.userId, t.stelle, t.bezug),
  ],
);

/**
 * Aktives Feedback: wann wurde eine Person an einer Stelle zuletzt gefragt (für „nicht nerven“, lib/umfragen.ts).
 * weg = Karte weggeklickt (30 Tage Ruhe an der Stelle, beim zweiten Mal dort ganz aus).
 */
export const umfrageGezeigt = pgTable(
  "umfrage_gezeigt",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stelle: text("stelle").notNull(),
    zuletztAm: zeit("zuletzt_am").notNull().defaultNow(),
    anzahl: integer("anzahl").notNull().default(0),
    wegAm: zeit("weg_am"),
    wegAnzahl: integer("weg_anzahl").notNull().default(0),
    beantwortetAm: zeit("beantwortet_am"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stelle] }), index("umfrage_gezeigt_zeit_idx").on(t.userId, t.zuletztAm)],
);

/* ------------------------------------------------------------------ */
/* Bezahlen für Plus (Schalter bezahlen, lib/zahlung-dienst.ts, lib/zahlung-stripe.ts, docs/bezahlen.md) */
/* ------------------------------------------------------------------ */

/**
 * Bitte an die Eltern, Plus für ihr Kind zu bezahlen (Mail mit Link /eltern/plus?t=<token>). Gespeichert wird nur
 * der sha256-Hash des Tokens (wie bei der Eltern-Zustimmung). stand: offen | bezahlt (abgelaufen = token_bis vorbei).
 */
export const zahlungElternAnfrage = pgTable(
  "zahlung_eltern_anfrage",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    plan: text("plan").notNull().default("plus"),
    tokenHash: text("token_hash").notNull().unique(),
    tokenBis: zeit("token_bis").notNull(),
    stand: text("stand").notNull().default("offen"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    bezahltAm: zeit("bezahlt_am"),
  },
  (t) => [index("zahlung_eltern_anfrage_user_idx").on(t.userId, t.erstelltAm)],
);

/**
 * Ein Abo bei Stripe (eine Zeile pro Kasse). status: kasse (Kasse begonnen, noch nicht bezahlt) | aktiv | gekuendigt
 * (läuft zum Laufzeitende aus) | zahlung_offen | beendet. bis = Ende der bezahlten Laufzeit. Plus selbst steht in
 * plan_zuweisung (grund „kauf“, extern_id = stripe_abo); zuweisung_id zeigt darauf.
 * Zustimmungen vor der Kasse (FAGG § 18 Abs 1 Z 11): sofort_zustimmung_am, widerruf_verzicht_am.
 * verwalten_token_hash: Hash des Links /eltern/plus/verwalten?t=… aus der Bestätigungsmail an die Eltern.
 */
export const zahlungAbo = pgTable(
  "zahlung_abo",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    plan: text("plan").notNull().default("plus"),
    status: text("status").notNull().default("kasse"),
    stripeKunde: text("stripe_kunde"),
    stripeAbo: text("stripe_abo").unique(),
    stripeKasse: text("stripe_kasse").unique(),
    bis: zeit("bis"),
    endetAmLaufzeitende: boolean("endet_am_laufzeitende").notNull().default(false),
    zahler: text("zahler").notNull().default("selbst"),
    zahlerEmail: text("zahler_email"),
    anfrageId: integer("anfrage_id").references(() => zahlungElternAnfrage.id, { onDelete: "set null" }),
    verwaltenTokenHash: text("verwalten_token_hash").unique(),
    zuweisungId: integer("zuweisung_id").references(() => planZuweisung.id, { onDelete: "set null" }),
    testmodus: boolean("testmodus").notNull().default(true),
    sofortZustimmungAm: zeit("sofort_zustimmung_am"),
    widerrufVerzichtAm: zeit("widerruf_verzicht_am"),
    /** Schüler:in zahlt selbst: wann „ich bin mindestens 18“ bestätigt wurde (Nachweis; Lehrkräfte und Eltern: null) */
    volljaehrigAm: zeit("volljaehrig_am"),
    /**
     * Doppel-Abo: Die Person hatte beim Bezahlen schon ein laufendes Plus-Abo (z. B. Eltern und Kind zahlen gleichzeitig).
     * Dieses Abo wurde sofort beendet und die Zahlung erstattet (lib/zahlung-stripe.ts → doppeltesAboBeenden).
     */
    doppeltAm: zeit("doppelt_am"),
    bestaetigtAm: zeit("bestaetigt_am"),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    geaendertAm: zeit("geaendert_am").notNull().defaultNow(),
  },
  (t) => [index("zahlung_abo_user_idx").on(t.userId, t.erstelltAm)],
);

/** Meldungen von Stripe (Webhook), einmal je Ereignis-ID – gegen doppelte Verarbeitung; ok = fertig verarbeitet */
export const zahlungEreignis = pgTable(
  "zahlung_ereignis",
  {
    id: text("id").primaryKey(),
    art: text("art").notNull(),
    am: zeit("am").notNull().defaultNow(),
    ok: boolean("ok").notNull().default(false),
    text: text("text").notNull().default(""),
  },
  (t) => [index("zahlung_ereignis_am_idx").on(t.am)],
);

/**
 * Freie Bilder aus dem Internet (Schalter freie_bilder, lib/freie-bilder.ts): Lizenz-Schnappschuss zu einem Material, das
 * der Server aus einer freien Quelle (Wikimedia Commons, NASA, Openverse) auf den eigenen Server kopiert hat. Lizenz und
 * Urheber stammen aus den Metadaten der Quelle (nie von der KI). gesperrt = vom Admin entfernt (wird nicht mehr gezeigt).
 */
export const webbild = pgTable(
  "webbild",
  {
    id: serial("id").primaryKey(),
    materialId: integer("material_id")
      .notNull()
      .references(() => material.id, { onDelete: "cascade" }),
    /** commons | nasa | openverse */
    quelle: text("quelle").notNull(),
    /** Anzeigename der Quelle, z. B. „Wikimedia Commons“, „NASA“, „Smithsonian (über Openverse)“ */
    quelleName: text("quelle_name").notNull().default(""),
    /** Schlüssel bei der Quelle (z. B. „commons:File:Zelle.jpg“) – zum erneuten Nachsehen */
    schluessel: text("schluessel").notNull(),
    /** Seite der Datei bei der Quelle (Link in der Bildzeile) */
    dateiSeite: text("datei_seite").notNull().default(""),
    titel: text("titel").notNull().default(""),
    urheber: text("urheber").notNull().default(""),
    /** Kurzname der Lizenz, z. B. „CC BY-SA 4.0“, „Public Domain“ */
    lizenz: text("lizenz").notNull(),
    lizenzUrl: text("lizenz_url").notNull().default(""),
    /** pd | cc0 | by | by-sa */
    lizenzArt: text("lizenz_art").notNull(),
    /** Adresse, von der die Datei geholt wurde */
    originalUrl: text("original_url").notNull().default(""),
    /** SHA-256 der geholten Datei (vor dem Verkleinern) */
    sha256: text("sha256").notNull().default(""),
    /** Suchbegriff, mit dem das Bild gefunden wurde (für „Anderes Bild suchen“) */
    suche: text("suche").notNull().default(""),
    /** Ergebnis der Bild-Prüfung durch die KI: { ok, grund, modell } */
    pruefung: jsonb("pruefung"),
    gesperrt: boolean("gesperrt").notNull().default(false),
    gesperrtGrund: text("gesperrt_grund").notNull().default(""),
    abgerufenAm: zeit("abgerufen_am").notNull().defaultNow(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("webbild_material_idx").on(t.materialId), index("webbild_schluessel_idx").on(t.schluessel)],
);

/**
 * „Erklär's mir zurück“ (Schalter „erklaer_zurueck“, lib/erklaer-zurueck.ts): Schüler:innen erklären ein Thema in eigenen
 * Worten, die KI vergleicht mit dem Lernstoff und zeigt, was sitzt und wo Lücken sind. Nur die Person selbst (RLS).
 * Der eigene Text wird nach 6 Monaten gelöscht (lib/aufraeumen.ts), die Abdeckung bleibt für die Wissenslandkarte.
 */
export const erklaerVersuch = pgTable(
  "erklaer_versuch",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** "fach/thema" */
    themaId: text("thema_id").notNull(),
    fach: text("fach").notNull(),
    text: text("text").notNull().default(""),
    /** 0–100: wie viel vom Wichtigen die Erklärung abdeckt */
    abdeckung: integer("abdeckung").notNull().default(0),
    /** { sitzt: string[], luecken: {punkt, tipp}[], fehler: {aussage, richtig}[], frage: string } */
    ergebnis: jsonb("ergebnis").notNull().default({}),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("erklaer_versuch_user_idx").on(t.userId, t.themaId, t.erstelltAm)],
);

/**
 * Wissenslandkarte (Schalter „wissenslandkarte“, lib/wissenslandkarte.ts): welches Thema vorher sitzen muss.
 * thema_id braucht braucht_id (beide "fach/thema"). Setzen dürfen Admin und Lehrkräfte, die das Thema bearbeiten dürfen.
 */
export const themaVoraussetzung = pgTable(
  "thema_voraussetzung",
  {
    themaId: text("thema_id").notNull(),
    brauchtId: text("braucht_id").notNull(),
    /** „hand“ (von einer Person) oder „ki“ (KI-Vorschlag, von einer Person übernommen) */
    herkunft: text("herkunft").notNull().default("hand"),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.themaId, t.brauchtId] }), index("thema_voraussetzung_braucht_idx").on(t.brauchtId)],
);

/**
 * Ausbau interaktiv (Schalter lehrer_live und stolperstellen, lib/aufgaben-antworten.ts): eine Zeile pro Person und
 * Aufgabe einer Übung (quelle "seite:45" oder "set:12", Baustein, Nummer). richtig/fehlerart = ERSTER Versuch (der sagt
 * der Lehrkraft am meisten), zuletztAm = letzter Versuch (für „arbeiten gerade“). Kein Antworttext.
 * Lehrkräfte sehen davon nur Zahlen ab 5 Antworten ohne Namen (lib/stolperstellen.ts). RLS: nur die Person selbst;
 * die Auswertung liest nach der Rechteprüfung mit alsSystem(). Nach 120 Tagen gelöscht (lib/aufraeumen.ts).
 */
export const aufgabeAntwort = pgTable(
  "aufgabe_antwort",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    quelle: text("quelle").notNull(),
    blockId: text("block_id").notNull(),
    nr: integer("nr").notNull().default(0),
    /** "fach/thema" der Übung (falls bekannt) und das Fach */
    themaId: text("thema_id"),
    fach: text("fach"),
    richtig: boolean("richtig").notNull(),
    /** typischer Fehler beim ersten Versuch (lib/fehler-diagnose.ts DiagnoseArt), null = keiner erkannt */
    fehlerart: text("fehlerart"),
    versuche: integer("versuche").notNull().default(1),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    zuletztAm: zeit("zuletzt_am").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("aufgabe_antwort_eindeutig_idx").on(t.userId, t.quelle, t.blockId, t.nr),
    index("aufgabe_antwort_quelle_idx").on(t.quelle),
    index("aufgabe_antwort_zuletzt_idx").on(t.zuletztAm),
  ],
);

/**
 * „Gemeinsam lernen“ (Schalter „gemeinsam_lernen“, lib/lernraum.ts): ein Lernraum zu einem Thema für 2–4 Personen,
 * 24 Stunden gültig. Beitreten nur per Code (XXX-XXX), Link /r/<code> oder QR; der Ersteller lässt jede Person selbst
 * herein. Andere sehen nur den Vornamen. inhalt = von der KI einmal je Modus erzeugt (alle sehen dasselbe),
 * zustand = gemeinsamer Stand des Modus (Runde, Kette, Phase …), version zählt jede Änderung (für die Abfrage alle 2,5 s).
 * RLS (drizzle/0077_gemeinsam_lernen.sql): Ersteller und Personen im Raum. Gelöscht 24 h nach Ablauf (lib/aufraeumen.ts).
 */
export const lernraum = pgTable(
  "lernraum",
  {
    id: serial("id").primaryKey(),
    /** 6 Zeichen ohne Bindestrich (angezeigt als XXX-XXX), ohne 0/O/1/I */
    code: text("code").notNull(),
    erstellerId: text("ersteller_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** "fach/thema" */
    themaId: text("thema_id").notNull(),
    fach: text("fach").notNull(),
    /** kopf | fehler | team | probe */
    modus: text("modus").notNull(),
    /** warten (Warteraum) | laeuft | fertig */
    status: text("status").notNull().default("warten"),
    /** { [modus]: { status: "baut" | "fertig" | "fehler", fehler?, daten? } } */
    inhalt: jsonb("inhalt").notNull().default({}),
    zustand: jsonb("zustand").notNull().default({}),
    version: integer("version").notNull().default(1),
    gueltigBis: zeit("gueltig_bis").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("lernraum_code_idx").on(t.code), index("lernraum_gueltig_idx").on(t.gueltigBis)],
);

/**
 * Wer ist im Lernraum? status: klopft | drin | abgelehnt | entfernt | verlassen. vorname = Schnappschuss beim
 * Anklopfen (nur der Vorname, nie Nachname, Benutzername oder Schule). niveau 1–5 (Kopf an Kopf), punkte und siege
 * (Runden gewonnen), ki = darf die KI die Antworten dieser Person bewerten (Eltern-Zustimmung, beim Anklopfen geprüft).
 */
export const lernraumMitglied = pgTable(
  "lernraum_mitglied",
  {
    id: serial("id").primaryKey(),
    raumId: integer("raum_id")
      .notNull()
      .references(() => lernraum.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    vorname: text("vorname").notNull().default(""),
    status: text("status").notNull().default("klopft"),
    niveau: integer("niveau").notNull().default(2),
    punkte: integer("punkte").notNull().default(0),
    siege: integer("siege").notNull().default(0),
    ki: boolean("ki").notNull().default(false),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("lernraum_mitglied_eindeutig_idx").on(t.raumId, t.userId), index("lernraum_mitglied_user_idx").on(t.userId)],
);

/**
 * Antworten im Lernraum (je Person und Schritt, z. B. "kopf:1:3" = Runde 1, Frage 3). Freie Antworten sehen die anderen
 * erst bei der gemeinsamen Auswertung. RLS: nur die Person selbst; die Auswertung liest nach der Rechteprüfung mit alsSystem().
 */
export const lernraumAntwort = pgTable(
  "lernraum_antwort",
  {
    id: serial("id").primaryKey(),
    raumId: integer("raum_id")
      .notNull()
      .references(() => lernraum.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    schritt: text("schritt").notNull(),
    antwort: jsonb("antwort").notNull().default({}),
    richtig: boolean("richtig"),
    punkte: integer("punkte").notNull().default(0),
    zeitMs: integer("zeit_ms").notNull().default(0),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("lernraum_antwort_eindeutig_idx").on(t.raumId, t.userId, t.schritt)],
);

/** Eigene Duell-Ergebnisse (Kopf an Kopf) für das Startniveau beim nächsten Mal – höchstens 30 Tage, RLS: nur die Person selbst */
export const lernraumErgebnis = pgTable(
  "lernraum_ergebnis",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    themaId: text("thema_id").notNull(),
    modus: text("modus").notNull(),
    niveau: integer("niveau").notNull(),
    richtig: integer("richtig").notNull().default(0),
    gesamt: integer("gesamt").notNull().default(0),
    punkte: integer("punkte").notNull().default(0),
    gewonnen: boolean("gewonnen").notNull().default(false),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [index("lernraum_ergebnis_user_idx").on(t.userId, t.themaId, t.erstelltAm)],
);

/**
 * „Unklar?“ markieren (Schalter unklar_markieren, lib/unklar.ts): eine Zeile pro Person, Lernseite und Baustein, den sie
 * als unklar markiert hat. Kein Text. RLS: nur die Person selbst; Bearbeiter:innen der Seite sehen im Baukasten nur die
 * Anzahl (ohne Namen) und können sie mit „Erledigt“ zurücksetzen – beides nach der Rechteprüfung mit alsSystem().
 * Nach 12 Monaten gelöscht (lib/aufraeumen.ts).
 */
export const unklarMarkierung = pgTable(
  "unklar_markierung",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    seiteId: integer("seite_id")
      .notNull()
      .references(() => stoffSeite.id, { onDelete: "cascade" }),
    blockId: text("block_id").notNull(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("unklar_markierung_eindeutig").on(t.userId, t.seiteId, t.blockId), index("unklar_markierung_seite_idx").on(t.seiteId, t.blockId)],
);

/* ------------------------------------------------------------------ */
/* Schnittstelle zum HQ (team.prepped.at), lib/hq/*, docs/hq-schnittstelle.md */
/* ------------------------------------------------------------------ */

/**
 * Schlüssel des HQ (Admin → Sicherheit). Gespeichert wird nur der SHA-256-Hash; der Klartext wird genau einmal beim
 * Ausstellen angezeigt. `praefix` sind die ersten Zeichen zum Wiedererkennen in der Liste. Gesperrt = sofort ungültig.
 */
export const hqSchluessel = pgTable(
  "hq_schluessel",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    praefix: text("praefix").notNull(),
    hash: text("hash").notNull().unique(),
    erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
    erstelltVon: text("erstellt_von").references(() => user.id, { onDelete: "set null" }),
    gesperrtAm: zeit("gesperrt_am"),
    gesperrtVon: text("gesperrt_von").references(() => user.id, { onDelete: "set null" }),
    zuletztBenutztAm: zeit("zuletzt_benutzt_am"),
  },
  (t) => [index("hq_schluessel_gesperrt_idx").on(t.gesperrtAm)],
);

/**
 * Notfall-Einsicht (nur Owner im HQ, mit Grund, befristet): Prepped hält Grund, Akteur und Frist fest und gilt nach `bis`
 * nicht mehr als aktiv. Das HQ bekommt nie Inhalte, nur den Verweis auf den Prepped-Admin und die Frist.
 */
export const hqEinsicht = pgTable(
  "hq_einsicht",
  {
    id: serial("id").primaryKey(),
    kontoId: text("konto_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    grund: text("grund").notNull(),
    akteur: text("akteur").notNull().default(""),
    akteurRolle: text("akteur_rolle").notNull().default(""),
    dauerMin: integer("dauer_min").notNull(),
    von: zeit("von").notNull().defaultNow(),
    bis: zeit("bis").notNull(),
    beendetAm: zeit("beendet_am"),
  },
  (t) => [index("hq_einsicht_konto_idx").on(t.kontoId, t.bis)],
);

/** Schutz gegen Doppelausführung: gleiche `x-hq-anfrage` = gleiche Antwort (Aktionen des HQ) */
export const hqAktionAnfrage = pgTable("hq_aktion_anfrage", {
  anfrage: text("anfrage").primaryKey(),
  aktion: text("aktion").notNull(),
  status: integer("status").notNull(),
  antwort: jsonb("antwort").notNull(),
  erstelltAm: zeit("erstellt_am").notNull().defaultNow(),
});
