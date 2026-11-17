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
import { admin, username } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { authSchema, loginFehlversuch, user } from "@/lib/db/schema";
import { bestaetigungsMail, passwortGeaendertMail, passwortVergessenMail } from "@/lib/konto-mails";
import { BENUTZERNAME_MUSTER, MIN_PASSWORT_LAENGE, passwortHashen, passwortPruefen } from "@/lib/passwort";
import { protokollieren } from "@/lib/protokoll";

export { BENUTZERNAME_MUSTER, MIN_PASSWORT_LAENGE, platzhalterEmail } from "@/lib/passwort";

// Login-Sperre pro Benutzername: nach 5 Fehlversuchen in 15 Minuten ist 15 Minuten Pause.
const MAX_FEHLVERSUCHE = 5;
const SPERRZEIT_MINUTEN = 15;

const basisUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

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

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 Tage eingeloggt bleiben
    updateAge: 60 * 60 * 24, // Ablaufdatum höchstens einmal pro Tag verlängern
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
    },
  },

  advanced: {
    // Cookies nur über HTTPS schicken, wenn die Seite über HTTPS läuft (auf dem Server immer).
    useSecureCookies: basisUrl.startsWith("https://"),
    ipAddress: {
      // Caddy trägt die echte IP des Besuchers hier ein.
      ipAddressHeaders: ["x-forwarded-for"],
    },
  },

  hooks: {
    // Vor jedem Login: ist dieser Benutzername gerade gesperrt?
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/username" && ctx.path !== "/sign-in/email") return;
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
    }),
    // Nach jedem Login: Fehlversuch merken oder bei Erfolg die Fehlversuche löschen.
    after: createAuthMiddleware(async (ctx) => {
      // Passwort im Konto geändert → Hinweis-Mail
      if (ctx.path === "/change-password" && !isAPIError(ctx.context.returned) && ctx.context.session?.user) {
        await passwortGeaendertMail(ctx.context.session.user);
        return;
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
    // muss das letzte Plugin sein: setzt Cookies auch aus Server-Funktionen
    nextCookies(),
  ],
});

export type Sitzung = typeof auth.$Infer.Session;
