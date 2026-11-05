/**
 * Login-Konfiguration mit der Bibliothek "Better Auth" (https://better-auth.com).
 *
 * Was hier eingestellt wird:
 * - Login mit Benutzername + Passwort (username-Plugin)
 * - Passwörter werden mit argon2id gehasht (nie im Klartext gespeichert)
 * - Sessions liegen in der Datenbank, der Browser bekommt nur ein httpOnly-Cookie
 * - Rollen "mitglied" und "admin", Sperren von Nutzern (admin-Plugin)
 * - Login-Limit gegen Brute Force: pro IP-Adresse UND pro Benutzername
 */
import "server-only";
import { hash as argonHash, verify as argonVerify } from "@node-rs/argon2";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, username } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { authSchema, loginFehlversuch, user } from "@/lib/db/schema";

/** Benutzernamen: 3–30 Zeichen, nur Buchstaben a–z, Ziffern, Punkt, Unterstrich, Bindestrich. */
export const BENUTZERNAME_MUSTER = /^[a-z0-9._-]{3,30}$/;
export const MIN_PASSWORT_LAENGE = 8;

/** Aus dem Benutzernamen wird eine Platzhalter-Adresse (".invalid" ist eine reservierte Endung, die es nie gibt). */
export function platzhalterEmail(benutzername: string) {
  return `${benutzername.toLowerCase()}@nutzer.sacrelernen.invalid`;
}

// Login-Sperre pro Benutzername: nach 5 Fehlversuchen in 15 Minuten ist 15 Minuten Pause.
const MAX_FEHLVERSUCHE = 5;
const SPERRZEIT_MINUTEN = 15;

// argon2id-Einstellungen nach OWASP-Empfehlung (19 MiB Speicher, 2 Durchläufe).
// algorithm 2 = Argon2id (ist auch der Standard der Bibliothek).
const ARGON_OPTIONEN = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

const basisUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const auth = betterAuth({
  appName: "SacreLernen",
  baseURL: basisUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema: authSchema }),
  telemetry: { enabled: false },

  // Diese Wege sind über das Internet abgeschaltet. Registrieren läuft über unsere
  // eigene Server-Funktion (die prüft vorher den Klassen-Code), Login nur per Benutzername.
  disabledPaths: [
    "/sign-up/email",
    "/sign-in/email",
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
    password: {
      hash: (passwort) => argonHash(passwort, ARGON_OPTIONEN),
      verify: ({ hash, password }) => argonVerify(hash, password),
    },
  },

  user: {
    additionalFields: {
      lastLoginAt: { type: "date", required: false, input: false },
    },
  },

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
      if (ctx.path !== "/sign-in/username") return;
      const name = String(ctx.body?.username ?? "").toLowerCase();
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
      if (ctx.path !== "/sign-in/username") return;
      const name = String(ctx.body?.username ?? "").toLowerCase();
      if (!name) return;
      if (isAPIError(ctx.context.returned)) {
        await db.insert(loginFehlversuch).values({ benutzername: name });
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
          await db.update(user).set({ lastLoginAt: new Date() }).where(eq(user.id, neueSession.userId));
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
      roles: { admin: adminAc, mitglied: userAc },
      bannedUserMessage: "Dein Account ist gesperrt. Wende dich an den Admin.",
    }),
    // muss das letzte Plugin sein: setzt Cookies auch aus Server-Funktionen
    nextCookies(),
  ],
});

export type Sitzung = typeof auth.$Infer.Session;
