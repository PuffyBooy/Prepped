/**
 * Login-Konfiguration mit der Bibliothek "Better Auth" (https://better-auth.com).
 *
 * Was hier eingestellt wird:
 * - Login mit Benutzername + Passwort (username-Plugin)
 * - Passwörter werden mit argon2id gehasht (nie im Klartext gespeichert)
 * - Sessions liegen in der Datenbank, der Browser bekommt nur ein httpOnly-Cookie
 * - Rollen "mitglied", "lehrkraft" und "admin", Sperren von Nutzern (admin-Plugin)
 * - Login-Limit gegen Brute Force: pro IP-Adresse UND pro Benutzername
 */
import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, twoFactor, username } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { authSchema, loginFehlversuch, user } from "@/lib/db/schema";
import { bestaetigungsMail, passwortGeaendertMail, passwortVergessenMail } from "@/lib/konto-mails";
import { BENUTZERNAME_MUSTER, MIN_PASSWORT_LAENGE, passwortHashen, passwortPruefen } from "@/lib/passwort";
import { protokollieren } from "@/lib/protokoll";
import { botPruefen } from "@/lib/botschutz";
import { mindestensWarten } from "@/lib/intern";
import { COOKIE_PRAEFIX } from "@/lib/login-cookie";
import { kontoBeiSacreCoeur, scAbfrageAn } from "@/lib/sacre-coeur-abfrage";
import { ipAusHeadern } from "@/lib/versuchsbremse";

export { BENUTZERNAME_MUSTER, MIN_PASSWORT_LAENGE, platzhalterEmail } from "@/lib/passwort";

// Login-Sperre pro Benutzername: nach 5 Fehlversuchen in 15 Minuten ist 15 Minuten Pause.
const MAX_FEHLVERSUCHE = 5;
const SPERRZEIT_MINUTEN = 15;

const basisUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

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
  if (!scAbfrageAn() || !name || name.length > 200) return;
  const beginn = Date.now();
  const da = !(await kontoHier(name)) && (await kontoBeiSacreCoeur(name, kopf ? ipAusHeadern(kopf) : "unbekannt"));
  if (da) throw new APIError("UNAUTHORIZED", { message: "Dein Konto ist bei Sacré Coeur – du wirst dorthin weitergeleitet.", code: "SACRE_COEUR" });
  await mindestensWarten(beginn, SC_SCHRITT_MS);
}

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
  ],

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
    sendOnSignUp: true,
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
    },
  },

  advanced: {
    // Cookies nur über HTTPS schicken, wenn die Seite über HTTPS läuft (auf dem Server immer – dann auch mit __Secure-Präfix).
    useSecureCookies: basisUrl.startsWith("https://"),
    // Ausdrücklich: Sitzungs-Cookies sind für JavaScript im Browser unsichtbar und gehen nicht mit fremden Formularen mit
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
    // „prepped.session_token“ statt „better-auth.…“ – nie verwechselbar mit dem Cookie von Sacré Coeur (lib/login-cookie.ts)
    cookiePrefix: COOKIE_PRAEFIX,
    ipAddress: {
      // Caddy trägt die echte IP des Besuchers hier ein.
      ipAddressHeaders: ["x-forwarded-for"],
    },
  },

  hooks: {
    // Vor jedem Login: ist dieser Benutzername gerade gesperrt?
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/username" && ctx.path !== "/sign-in/email") return;
      // Bot-Schutz für Logins über das Internet (lib/botschutz.ts). Interne Aufrufe am Server (z. B. Demo) haben keinen ctx.request.
      if (ctx.request) {
        const fehler = botPruefen({ aufgabe: ctx.headers?.get("x-bot-aufgabe"), loesung: ctx.headers?.get("x-bot-loesung") });
        if (fehler) throw new APIError("BAD_REQUEST", { message: fehler, code: "BOT_SCHUTZ" });
      }
      const name = String(ctx.body?.username ?? ctx.body?.email ?? "").toLowerCase();
      if (!name) return;
      const seit = new Date(Date.now() - SPERRZEIT_MINUTEN * 60 * 1000);
      const [zeile] = await db
        .select({ anzahl: sql<number>`count(*)::int` })
        .from(loginFehlversuch)
        .where(and(eq(loginFehlversuch.benutzername, name), gt(loginFehlversuch.erstelltAm, seit)));
      if ((zeile?.anzahl ?? 0) >= MAX_FEHLVERSUCHE) {
        throw new APIError("TOO_MANY_REQUESTS", {
          message: `Zu viele falsche Versuche. Bitte warte ${SPERRZEIT_MINUTEN} Minuten.`,
        });
      }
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
      if (ctx.path !== "/sign-in/username" && ctx.path !== "/sign-in/email") return;
      const name = String(ctx.body?.username ?? ctx.body?.email ?? "").toLowerCase();
      if (!name) return;
      if (isAPIError(ctx.context.returned)) {
        await db.insert(loginFehlversuch).values({ benutzername: name });
        const seit = new Date(Date.now() - SPERRZEIT_MINUTEN * 60 * 1000);
        const [z] = await db
          .select({ anzahl: sql<number>`count(*)::int` })
          .from(loginFehlversuch)
          .where(and(eq(loginFehlversuch.benutzername, name), gt(loginFehlversuch.erstelltAm, seit)));
        if ((z?.anzahl ?? 0) === MAX_FEHLVERSUCHE) {
          await protokollieren("warnung", "anmeldung", `${name}: ${MAX_FEHLVERSUCHE} falsche Passwörter, ${SPERRZEIT_MINUTEN} Minuten gesperrt`);
        }
      } else {
        await db.delete(loginFehlversuch).where(eq(loginFehlversuch.benutzername, name));
      }
    }),
  },

  databaseHooks: {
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
    twoFactor({
      issuer: "Prepped",
      backupCodeOptions: { amount: 10, length: 10 },
      accountLockout: { enabled: true, maxFailedAttempts: 5, durationSeconds: 15 * 60 },
    }),
    // muss das letzte Plugin sein: setzt Cookies auch aus Server-Funktionen
    nextCookies(),
  ],
});

export type Sitzung = typeof auth.$Infer.Session;
