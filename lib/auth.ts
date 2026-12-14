/**
 * Login-Konfiguration mit der Bibliothek "Better Auth" (https://better-auth.com).
 *
 * Was hier eingestellt wird:
 * - Login mit Benutzername + Passwort (username-Plugin)
 * - Passwörter werden mit argon2id gehasht (nie im Klartext gespeichert)
 * - Sessions liegen in der Datenbank, der Browser bekommt nur ein httpOnly-Cookie
 * - Rollen "mitglied", "lehrkraft" und "admin", Sperren von Nutzern (admin-Plugin)
 * - Login-Limit gegen Brute Force: pro IP-Adresse UND pro Benutzername
 * - Etappe 9: Anmelden mit Google/Apple (socialProviders, nur mit Zugangsdaten in der Umgebung, lib/sozial-anbieter.ts),
 *   Konten verknüpfen (automatisch nur bei gleicher, auf beiden Seiten bestätigter Mail; sonst im Konto unter Sicherheit)
 */
import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getSessionFromCtx, isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, emailOTP, twoFactor, username } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { authSchema, loginFehlversuch, passkey as passkeyTabelle, session as sitzungTabelle, user } from "@/lib/db/schema";
import { anmeldeCodeMail, bestaetigungsMail, passwortGeaendertMail, passwortVergessenMail } from "@/lib/konto-mails";
import { BENUTZERNAME_MUSTER, benutzernameSchluessel, CODE_MINUTEN, MIN_PASSWORT_LAENGE, passwortHashen, passwortPruefen } from "@/lib/passwort";
import { protokollieren } from "@/lib/protokoll";
import { botPruefen } from "@/lib/botschutz";
import { mindestensWarten } from "@/lib/intern";
import { COOKIE_PRAEFIX, cookieDomain } from "@/lib/login-cookie";
import { kontoBeiSacreCoeur, scAbfrageAn } from "@/lib/sacre-coeur-abfrage";
import { ipAusHeadern } from "@/lib/versuchsbremse";
import { anbieterKonfiguriert, istSozialAnbieter, sozialProviders } from "@/lib/sozial-anbieter";
import { anbieterErlaubt } from "@/lib/sozial-login";

export { BENUTZERNAME_MUSTER, CODE_MINUTEN, MIN_PASSWORT_LAENGE, platzhalterEmail } from "@/lib/passwort";

// Login-Sperre pro Benutzername: nach 5 Fehlversuchen in 15 Minuten ist 15 Minuten Pause.
const MAX_FEHLVERSUCHE = 5;
const SPERRZEIT_MINUTEN = 15;

export const basisUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

/** Ist das Anmelden mit diesem Namen (Benutzername oder E-Mail, klein geschrieben) gerade gesperrt? Gilt für Passwort UND Code. */
export async function anmeldenGesperrt(name: string): Promise<boolean> {
  const seit = new Date(Date.now() - SPERRZEIT_MINUTEN * 60 * 1000);
  const [zeile] = await db
    .select({ anzahl: sql<number>`count(*)::int` })
    .from(loginFehlversuch)
    .where(and(eq(loginFehlversuch.benutzername, name), gt(loginFehlversuch.erstelltAm, seit)));
  return (zeile?.anzahl ?? 0) >= MAX_FEHLVERSUCHE;
}

/** Fehlversuch merken (falsches Passwort oder falscher Code); beim fünften ins Protokoll. */
export async function fehlversuchMerken(name: string, was = "falsche Passwörter") {
  await db.insert(loginFehlversuch).values({ benutzername: name });
  const seit = new Date(Date.now() - SPERRZEIT_MINUTEN * 60 * 1000);
  const [z] = await db
    .select({ anzahl: sql<number>`count(*)::int` })
    .from(loginFehlversuch)
    .where(and(eq(loginFehlversuch.benutzername, name), gt(loginFehlversuch.erstelltAm, seit)));
  if ((z?.anzahl ?? 0) === MAX_FEHLVERSUCHE) {
    await protokollieren("warnung", "anmeldung", `${name}: ${MAX_FEHLVERSUCHE} ${was}, ${SPERRZEIT_MINUTEN} Minuten gesperrt`);
  }
}

export async function fehlversucheLoeschen(name: string) {
  await db.delete(loginFehlversuch).where(eq(loginFehlversuch.benutzername, name));
}

export const SPERRE_TEXT = `Zu viele falsche Versuche. Bitte warte ${SPERRZEIT_MINUTEN} Minuten.`;

// Gemeinsamer Login mit Sacré Coeur (lib/sacre-coeur-abfrage.ts): Mindestdauer dieses Schritts, ob gefragt wurde oder
// nicht – länger als die Antwort von Sacré Coeur (dort mind. 300 ms) samt Weg über das Docker-Netz.
const SC_SCHRITT_MS = 500;

/** Gibt es hier ein Konto (wie Better Auth beim Anmelden sucht: mit @ die E-Mail, sonst der Benutzername)? */
async function kontoHier(name: string) {
  const spalte = name.includes("@") ? user.email : user.username;
  const [z] = await db.select({ id: user.id }).from(user).where(sql`lower(${spalte}) = ${name}`).limit(1);
  return Boolean(z);
}

/**
 * Anmelden mit einem Namen, den es hier nicht gibt: Hat Sacré Coeur ihn, geht es dorthin (mit vorausgefülltem Namen,
 * app/login/LoginFormular.tsx) – statt „Passwort stimmt nicht“. Das Passwort wird dafür nicht angesehen.
 *
 * Abwägung (so gewollt, docs/server-zwei-installationen.md): Wer viele Namen durchprobiert, erfährt, welche es bei
 * Sacré Coeur gibt. Klein gehalten durch den Bot-Schutz vor jedem Versuch, die Bremse von Better Auth (30 pro IP in
 * 5 Minuten), eine eigene Bremse für diese Frage (10 pro IP, 200 gesamt in 15 Minuten, sonst „nein“) und die Bremse
 * bei Sacré Coeur. Ob es den Namen HIER gibt, verrät die Antwort weiterhin nicht: Für „gibt es nirgends“ und
 * „falsches Passwort“ ist sie gleich, und dieser Schritt dauert in beiden Fällen gleich lang (SC_SCHRITT_MS).
 */
async function sacreCoeurPruefen(name: string, kopf: Headers | undefined) {
  if (await nurBeiSacreCoeur(name, kopf)) throw new APIError("UNAUTHORIZED", { message: "Dein Konto ist bei Sacré Coeur – du wirst dorthin weitergeleitet.", code: "SACRE_COEUR" });
}

/**
 * Gibt es den Namen nur bei Sacré Coeur (nicht hier)? Dauert immer mindestens SC_SCHRITT_MS – auch für „Code per
 * Mail“ (app/login/aktionen.ts), damit die Antwortzeit nicht verrät, ob es den Namen hier gibt.
 */
export async function nurBeiSacreCoeur(name: string, kopf: Headers | undefined): Promise<boolean> {
  if (!scAbfrageAn() || !name || name.length > 200) return false;
  const beginn = Date.now();
  const da = !(await kontoHier(name)) && (await kontoBeiSacreCoeur(name, kopf ? ipAusHeadern(kopf) : "unbekannt"));
  if (!da) await mindestensWarten(beginn, SC_SCHRITT_MS);
  return da;
}

/**
 * Das Zwei-Faktor-Plugin fragt nur nach Passwort-Anmeldungen nach dem App-Code. Wer Zwei-Faktor an hat, soll auch nach
 * dem Code per Mail noch den App-Code eingeben – sonst wäre die Mail allein genug. Darum gilt sein Haken nach der
 * Anmeldung auch für „/sign-in/email-otp“. (Passkeys zählen schon als zwei Faktoren: Gerät + Fingerabdruck/PIN.)
 */
function zweiFaktorAuchNachCode<T extends ReturnType<typeof twoFactor>>(plugin: T): T {
  const wege = new Set(["/sign-in/email", "/sign-in/username", "/sign-in/phone-number", "/sign-in/email-otp"]);
  for (const h of plugin.hooks?.after ?? []) h.matcher = (c: { path?: string }) => wege.has(c.path ?? "");
  return plugin;
}

/** Gleiche Minuten wie BESTAETIGT_MINUTEN in lib/grosse-aktion.ts (hier ohne Import, sonst Kreis) */
const BESTAETIGT_MS = 10 * 60_000;

/**
 * Admin legt einen Passkey an: Hat er noch gar keinen zweiten Faktor, immer (erstes Einrichten). Sonst nur, wenn diese
 * Sitzung gerade frisch bestätigt ist (lib/grosse-aktion.ts). Notfall-Aus ADMIN_2FA_PFLICHT=aus gilt auch hier.
 */
async function passkeyAnlegenErlaubt(userId: string, sitzungId: string) {
  if ((process.env.ADMIN_2FA_PFLICHT ?? "").trim().toLowerCase() === "aus") return true;
  const [u] = await db
    .select({ totp: user.twoFactorEnabled, pk: sql<number>`(select count(*)::int from ${passkeyTabelle} where ${passkeyTabelle.userId} = ${user.id})` })
    .from(user)
    .where(eq(user.id, userId));
  if (!u?.totp && !Number(u?.pk ?? 0)) return true;
  const [z] = await db
    .select({ id: sitzungTabelle.id })
    .from(sitzungTabelle)
    .where(and(eq(sitzungTabelle.id, sitzungId), gt(sitzungTabelle.bestaetigtAm, new Date(Date.now() - BESTAETIGT_MS))));
  return Boolean(z);
}

/** Die Token-Felder, die in den Daten vorkommen, auf null (siehe databaseHooks.account) */
function ohneTokens(daten: Record<string, unknown>) {
  const leer: { accessToken?: null; refreshToken?: null; idToken?: null } = {};
  for (const k of ["accessToken", "refreshToken", "idToken"] as const) if (daten[k] != null) leer[k] = null;
  return leer;
}

/** Schul-Installation Sacré Coeur: Basis-Domain für das Login-Cookie (lib/login-cookie.ts), sonst null */
const cookieBasis = cookieDomain();

export const auth = betterAuth({
  appName: "Prepped",
  baseURL: basisUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema: authSchema }),
  telemetry: { enabled: false },

  // Diese Wege sind über das Internet abgeschaltet. Registrieren läuft über unsere
  // eigene Server-Funktion (die prüft vorher den Klassen-Code), Login nur per Benutzername.
  // „Passwort vergessen“ und „E-Mail bestätigen“ laufen über eigene Seiten (/passwort-vergessen, /passwort-neu,
  // /email-bestaetigen), die Better Auth am Server aufrufen. Login geht mit Benutzername ODER E-Mail.
  disabledPaths: [
    "/sign-up/email",
    "/update-user",
    "/change-email",
    "/delete-user",
    "/request-password-reset",
    "/reset-password",
    "/send-verification-email",
    "/verify-email",
    // Code per Mail: nur über unsere Server-Funktionen (Bot-Schutz, Bremse, Sperre wie beim Passwort)
    "/email-otp/send-verification-otp",
    "/email-otp/check-verification-otp",
    "/email-otp/verify-email",
    "/sign-in/email-otp",
    "/email-otp/request-password-reset",
    "/forget-password/email-otp",
    "/email-otp/reset-password",
    "/email-otp/request-email-change",
    "/email-otp/change-email",
  ],

  // Etappe 9: Google/Apple – nur die Anbieter, deren Zugangsdaten gesetzt sind (lib/sozial-anbieter.ts)
  socialProviders: sozialProviders(),
  ...(anbieterKonfiguriert("apple") ? { trustedOrigins: ["https://appleid.apple.com"] } : {}),
  account: {
    accountLinking: {
      enabled: true,
      // automatisch verknüpft wird nur, wenn der Anbieter die Mail bestätigt UND sie bei uns bestätigt ist
      // (kein Anbieter gilt „von sich aus“ als vertrauenswürdig)
      trustedProviders: [],
      requireLocalEmailVerified: true,
      // bewusst im Konto verbinden (angemeldet): das Google-Konto darf eine andere Mail haben als das Prepped-Konto
      allowDifferentEmails: true,
      // der letzte Anmeldeweg lässt sich nicht trennen
      allowUnlinkingAll: false,
    },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORT_LAENGE,
    maxPasswordLength: 128,
    autoSignIn: true,
    // Link aus „Passwort vergessen“ (1 Stunde gültig) – die Mail baut lib/konto-mails.ts
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user: u, token }) => {
      await passwortVergessenMail(u, token);
    },
    onPasswordReset: async ({ user: u }) => {
      await passwortGeaendertMail(u);
    },
    password: {
      hash: passwortHashen,
      verify: ({ hash, password }) => passwortPruefen(hash, password),
    },
  },

  emailVerification: {
    // die Willkommens-Mail (mit Code und Link) schickt app/registrieren/aktionen.ts selbst
    sendOnSignUp: false,
    autoSignInAfterVerification: false,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user: u, token }) => {
      await bestaetigungsMail(u, token);
    },
  },

  user: {
    additionalFields: {
      lastLoginAt: { type: "date", required: false, input: false },
      vorname: { type: "string", required: false, defaultValue: "", input: true },
      nachname: { type: "string", required: false, defaultValue: "", input: true },
      // vergibt die Datenbank (fortlaufend) – nie von außen setzbar
      nummer: { type: "number", required: false, input: false },
      demoWelt: { type: "number", required: false, input: false },
      // Etappe 8: Benutzername ohne . _ - (lib/benutzername.ts) – setzt der Haken unten (databaseHooks.user), nie von außen
      benutzernameSchluessel: { type: "string", required: false, input: false, returned: false },
    },
  },

  // Tokens für „Passwort vergessen“ u. Ä. nur als SHA-256 speichern (ältere Klartext-Einträge findet Better Auth weiterhin)
  verification: { storeIdentifier: "hashed" },

  // Wer 14 Tage nicht da war, ist abgemeldet (wird bei Nutzung höchstens einmal am Tag verlängert).
  // Zusätzlich gilt eine Höchstdauer ab dem Login – siehe SITZUNG_HOECHSTENS in lib/session.ts.
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
  },

  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      // Großzügig pro IP, weil im Schul-WLAN viele dieselbe IP haben.
      // Den eigentlichen Schutz pro Account macht die Sperre pro Benutzername (siehe hooks unten).
      "/sign-in/username": { window: 300, max: 30 },
      "/sign-in/email": { window: 300, max: 30 },
      "/change-password": { window: 300, max: 10 },
      // Zwei-Faktor: Das Plugin erlaubt sonst nur 3 Anfragen pro 10 Sekunden und IP – im Schul-WLAN zu knapp.
      // Geschützt wird pro Account (5 falsche Codes → 15 Minuten Pause, accountLockout unten) und per fail2ban.
      "/two-factor/*": { window: 300, max: 60 },
      // Passkeys: Anmelden und Anlegen (Schul-WLAN wie oben)
      "/passkey/*": { window: 300, max: 60 },
    },
  },

  advanced: {
    // Cookies nur über HTTPS schicken, wenn die Seite über HTTPS läuft (auf dem Server immer – dann auch mit __Secure-Präfix).
    useSecureCookies: basisUrl.startsWith("https://"),
    // Ausdrücklich: Sitzungs-Cookies sind für JavaScript im Browser unsichtbar und gehen nicht mit fremden Formularen mit
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
    // „prepped.session_token“ statt „better-auth.…“ – nie verwechselbar mit dem Cookie von Sacré Coeur (lib/login-cookie.ts)
    cookiePrefix: COOKIE_PRAEFIX,
    // Schul-Installation Sacré Coeur: Cookie für die ganze Basis-Domain wie bisher dort (COOKIE_DOMAIN, lib/login-cookie.ts).
    // prepped.at setzt das nie – dort gilt das Cookie nur für den eigenen Host.
    ...(cookieBasis ? { crossSubDomainCookies: { enabled: true, domain: cookieBasis } } : {}),
    ipAddress: {
      // Die Weiche setzt X-Real-IP und X-Forwarded-For bei jeder Anfrage neu auf die echte IP des Besuchers
      // (weiche/ziel-vorlage, Audit K4/SEC-03) – wie lib/versuchsbremse.ts ipAusHeadern zuerst X-Real-IP.
      ipAddressHeaders: ["x-real-ip", "x-forwarded-for"],
    },
  },

  hooks: {
    // Vor jedem Login: ist dieser Benutzername gerade gesperrt?
    before: createAuthMiddleware(async (ctx) => {
      // Etappe 9: Google/Apple nur, wenn konfiguriert und der Schalter nicht auf „Aus“ steht (lib/sozial-login.ts)
      if (ctx.path === "/sign-in/social" || ctx.path === "/link-social") {
        const a = ctx.body?.provider;
        if (!istSozialAnbieter(a) || !(await anbieterErlaubt(a))) throw new APIError("FORBIDDEN", { message: "Diese Anmeldung ist gerade nicht möglich.", code: "ANBIETER_AUS" });
        return;
      }
      // Pflicht-2FA (lib/grosse-aktion.ts): Die Admin-Wege von Better Auth (Rolle, Sperren, Löschen, Passwort setzen,
      // Als Nutzer ansehen …) gehen nur über unsere Server-Funktionen, die vorher die frische Bestätigung prüfen – nie
      // direkt aus dem Browser. Ausnahme: „Ansicht beenden“.
      if (ctx.request && ctx.path.startsWith("/admin/") && ctx.path !== "/admin/stop-impersonating") {
        throw new APIError("FORBIDDEN", { message: "Das geht nur über den Admin-Bereich.", code: "NUR_UEBER_ADMIN" });
      }
      // Admins mit Zwei-Faktor: einen weiteren Passkey anlegen nur frisch bestätigt – sonst könnte, wer nur die Sitzung
      // (das Cookie) hat, sich selbst einen Passkey anlegen und damit die Pflicht-Bestätigung umgehen.
      if (ctx.request && ctx.path === "/passkey/generate-register-options") {
        const s = await getSessionFromCtx(ctx).catch(() => null);
        const ich = s?.user as { id: string; role?: string | null } | undefined;
        if (s && ich?.role === "admin" && !(await passkeyAnlegenErlaubt(ich.id, s.session.id))) {
          throw new APIError("FORBIDDEN", { message: "Bitte bestätige zuerst im Admin mit deinem Zwei-Faktor-Code (gilt 10 Minuten).", code: "BESTAETIGUNG_FEHLT" });
        }
      }
      if (ctx.path !== "/sign-in/username" && ctx.path !== "/sign-in/email") return;
      // Bot-Schutz für Logins über das Internet (lib/botschutz.ts). Interne Aufrufe am Server (z. B. Demo) haben keinen ctx.request.
      if (ctx.request) {
        const fehler = botPruefen({ aufgabe: ctx.headers?.get("x-bot-aufgabe"), loesung: ctx.headers?.get("x-bot-loesung") });
        if (fehler) throw new APIError("BAD_REQUEST", { message: fehler, code: "BOT_SCHUTZ" });
      }
      const name = String(ctx.body?.username ?? ctx.body?.email ?? "").toLowerCase();
      if (!name) return;
      if (await anmeldenGesperrt(name)) throw new APIError("TOO_MANY_REQUESTS", { message: SPERRE_TEXT });
      // nur Anmeldungen aus dem Browser (nicht z. B. die Demo am Server)
      if (ctx.request) await sacreCoeurPruefen(name, ctx.headers);
    }),
    // Nach jedem Login: Fehlversuch merken oder bei Erfolg die Fehlversuche löschen.
    after: createAuthMiddleware(async (ctx) => {
      // Passwort im Konto geändert → Hinweis-Mail
      if (ctx.path === "/change-password" && !isAPIError(ctx.context.returned) && ctx.context.session?.user) {
        await passwortGeaendertMail(ctx.context.session.user);
        return;
      }
      // Zwei-Faktor-Anmeldung eingeschaltet (Bestätigung mit dem ersten Code) / ausgeschaltet / Ersatzcodes neu
      const ich = ctx.context.session?.user as { id: string; username?: string | null; twoFactorEnabled?: boolean } | undefined;
      if (ich && !isAPIError(ctx.context.returned)) {
        const wer = { id: ich.id, name: ich.username ?? "" };
        if (ctx.path === "/two-factor/verify-totp" && !ich.twoFactorEnabled) await protokollieren("info", "konten", `${wer.name}: Zwei-Faktor-Anmeldung eingeschaltet`, wer);
        if (ctx.path === "/two-factor/disable") await protokollieren("warnung", "konten", `${wer.name}: Zwei-Faktor-Anmeldung ausgeschaltet`, wer);
        if (ctx.path === "/two-factor/generate-backup-codes") await protokollieren("info", "konten", `${wer.name}: neue Ersatzcodes für die Zwei-Faktor-Anmeldung`, wer);
      }
      // Etappe 9: Google/Apple im Konto getrennt
      if (ctx.path === "/unlink-account" && ich && !isAPIError(ctx.context.returned)) {
        await protokollieren("info", "konten", `${ich.username ?? "?"}: Google/Apple getrennt`, { id: ich.id, name: ich.username ?? "" });
        return;
      }
      if (ctx.path !== "/sign-in/username" && ctx.path !== "/sign-in/email") return;
      const name = String(ctx.body?.username ?? ctx.body?.email ?? "").toLowerCase();
      if (!name) return;
      if (isAPIError(ctx.context.returned)) await fehlversuchMerken(name);
      else await fehlversucheLoeschen(name);
    }),
  },

  databaseHooks: {
    // Etappe 8: Bei jedem neuen Konto (Registrieren, später Google) und jeder Namensänderung über Better Auth den
    // Schlüssel gegen Verwechsler mitspeichern (lena.maier = lena_maier, lib/benutzername.ts). Die Regeln selbst
    // (frei? reserviert? Schimpfwort?) prüft die aufrufende Server-Funktion vorher mit benutzernamePruefen – der
    // Validator des username-Plugins bleibt bewusst nur die Form (er gilt auch beim Anmelden, z. B. für „admin“).
    // Ist der Schlüssel doch schon vergeben, scheitert das Speichern am eindeutigen Index.
    user: {
      create: {
        before: async (neu) => {
          const name = (neu as { username?: string | null }).username;
          if (name) return { data: { ...neu, benutzernameSchluessel: benutzernameSchluessel(name) } };
          // Etappe 9: ohne Benutzernamen kommt ein Konto nur über Google/Apple. Neue Konten gehen dort nur, wenn das
          // Registrieren ohne Code offen ist (sonst würde der Klassen-Code umgangen). Den Namen gibt es danach auf
          // „Fast fertig“ (app/FastFertig.tsx).
          const { offeneRegistrierungLesen } = await import("@/lib/schulwahl");
          if (!(await offeneRegistrierungLesen())) {
            throw new APIError("FORBIDDEN", { message: "Neue Konten gehen gerade nur mit einem Code.", code: "NUR_MIT_CODE" });
          }
          return undefined;
        },
      },
      update: {
        before: async (daten) => {
          const name = (daten as { username?: string | null }).username;
          return name ? { data: { ...daten, benutzernameSchluessel: benutzernameSchluessel(name) } } : undefined;
        },
      },
    },
    // Google/Apple: Prepped braucht die Tokens der Anbieter (access_token, refresh_token, id_token) nach dem Login nie –
    // wir rufen keine Google-/Apple-Dienste im Namen der Person auf. Darum werden sie gar nicht erst gespeichert
    // (Datenminimierung; ein Datenbank-Leck verrät dann keine Tokens). Better Auth braucht sie beim Login nur aus der
    // Antwort des Anbieters, nicht aus der Datenbank. Alte Zeilen leert drizzle/0061_oauth_tokens.sql.
    // (account.encryptOAuthTokens wäre die Alternative, verschlüsselt aber nur access/refresh, nicht den id_token.)
    account: {
      create: {
        before: async (neu) => ({ data: { ...neu, ...ohneTokens(neu) } }),
      },
      update: {
        before: async (daten) => {
          const leer = ohneTokens(daten);
          return Object.keys(leer).length ? { data: { ...daten, ...leer } } : undefined;
        },
      },
    },
    session: {
      create: {
        // Jede neue Session = ein Login. Wir merken uns den Zeitpunkt für die Nutzerliste.
        after: async (neueSession) => {
          // „Als Nutzer ansehen“ ist kein Login dieser Person (wird beim Admin protokolliert)
          if ((neueSession as { impersonatedBy?: string | null }).impersonatedBy) return;
          const [u] = await db
            .update(user)
            .set({ lastLoginAt: new Date() })
            .where(eq(user.id, neueSession.userId))
            .returning({ name: user.username, demo: user.demoWelt });
          // Demo-Besuche nicht ins Protokoll (sonst steht es voll damit)
          if (u?.demo) return;
          await protokollieren("info", "anmeldung", `${u?.name ?? "?"} angemeldet`, { id: neueSession.userId, name: u?.name ?? "" });
        },
      },
    },
  },

  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 30,
      usernameValidator: (name) => BENUTZERNAME_MUSTER.test(name.toLowerCase()),
    }),
    admin({
      defaultRole: "mitglied",
      adminRoles: ["admin"],
      roles: { admin: adminAc, lehrkraft: userAc, mitglied: userAc },
      bannedUserMessage: "Dein Account ist gesperrt. Wende dich an den Admin.",
      // „Als Nutzer ansehen“ endet nach 30 Minuten von selbst
      impersonationSessionDuration: 30 * 60,
    }),
    // Zwei-Faktor-Anmeldung, freiwillig (Konto → Sicherheit): App-Code (TOTP) oder einmaliger Ersatzcode.
    // Das Geheimnis liegt verschlüsselt in two_factor; nach 5 falschen Codes 15 Minuten Pause.
    zweiFaktorAuchNachCode(
      twoFactor({
        issuer: "Prepped",
        backupCodeOptions: { amount: 10, length: 10 },
        accountLockout: { enabled: true, maxFailedAttempts: 5, durationSeconds: 15 * 60 },
      }),
    ),
    // Anmelden mit einem 6-stelligen Code per Mail (app/login/aktionen.ts) und E-Mail bestätigen mit Code nach dem
    // Registrieren. Nur über unsere Server-Funktionen (Wege oben in disabledPaths gesperrt); nie ein neues Konto.
    emailOTP({
      otpLength: 6,
      expiresIn: CODE_MINUTEN * 60,
      allowedAttempts: 3,
      disableSignUp: true,
      storeOTP: "hashed",
      sendVerificationOTP: async ({ email, otp, type }) => {
        await anmeldeCodeMail(email, otp, type === "email-verification" ? "bestaetigen" : "anmelden");
      },
    }),
    // Passkeys (Face ID, Fingerabdruck, Windows Hello): im Konto anlegen, dann ohne Passwort anmelden
    passkey({
      rpID: new URL(basisUrl).hostname,
      rpName: "Prepped",
      origin: new URL(basisUrl).origin,
    }),
    // muss das letzte Plugin sein: setzt Cookies auch aus Server-Funktionen
    nextCookies(),
  ],
});

export type Sitzung = typeof auth.$Infer.Session;
