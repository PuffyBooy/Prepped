import "server-only";
import { cookies } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { avatarLesen, initialenVon, type PersonBild } from "@/lib/avatar";
import { BILD_FARBEN } from "@/lib/konto-bereiche";
import { BENUTZERNAME_MUSTER } from "@/lib/passwort";

/**
 * Etappe 8 · „Willkommen zurück, Lena“: NUR wenn man beim Anmelden „Auf diesem Gerät merken“ anhakt (Opt-in, Vorgabe
 * aus – app/login/LoginFormular.tsx), merkt sich DIESES Gerät Benutzername, Vorname und Avatar (Cookie prepped_geraet,
 * 180 Tage, httpOnly). Die Login-Seite zeigt dann oben den Avatar und füllt den Namen vor; „Nicht du?“ löscht es,
 * ebenso der Haken „Auf diesem Gerät vergessen“ beim Abmelden, Konto → Sicherheit → Geräte und ein Anmelden ohne
 * Häkchen. Ist das Cookie schon da, frischen Anmelden (mit Häkchen), neuer Avatar und neuer Benutzername es auf.
 * Anmelden mit Google/Apple setzt es nie (dort gibt es kein Häkchen).
 *
 * Datenschutz: Nur was im Cookie dieses Geräts steht, wird gezeigt. Der Server holt NIE den Avatar zu einem
 * eingetippten Namen – sonst könnte jeder durch Ausprobieren Profilbilder und Vornamen sehen.
 * Kein Passwort, kein Token: Das Cookie meldet niemanden an. Keine Statistik. Mitgelesen wird es nur noch beim
 * Registrieren über einen Einladungslink (lib/einladen-programm.ts: gleiches Gerät wie die einladende Person?) – ohne
 * Cookie entfällt dieser Abgleich einfach.
 */

export const GERAET_COOKIE = "prepped_geraet";
const TAGE = 180;

export type GemerktesGeraet = { benutzername: string; vorname: string; bild: PersonBild };

type Inhalt = { n: string; v: string; a?: unknown; f?: string | null };

/** Cookie lesen (und streng prüfen – es kommt vom Browser) */
export async function geraetLesen(): Promise<GemerktesGeraet | null> {
  const roh = (await cookies()).get(GERAET_COOKIE)?.value;
  if (!roh || roh.length > 1200) return null;
  try {
    const d = JSON.parse(Buffer.from(roh, "base64url").toString("utf8")) as Inhalt;
    const n = String(d.n ?? "");
    const v = String(d.v ?? "").slice(0, 60);
    if (!BENUTZERNAME_MUSTER.test(n) || !/^[\p{L}\p{M} .'-]*$/u.test(v)) return null;
    const f = typeof d.f === "string" && d.f in BILD_FARBEN ? d.f : null;
    return { benutzername: n, vorname: v, bild: { avatar: avatarLesen(d.a), initialen: initialenVon({ vorname: v, benutzername: n }), farbe: f } };
  } catch {
    return null;
  }
}

/** Nach dem Anmelden: dieses Gerät merkt sich die Person (Demo und „Als Nutzer ansehen“ nicht) */
export async function geraetMerken(userId: string) {
  const [u] = await db
    .select({ n: sql<string>`coalesce(${user.displayUsername}, ${user.username})`, v: user.vorname, a: user.avatar, f: user.bildFarbe })
    .from(user)
    .where(eq(user.id, userId));
  if (!u?.n || !BENUTZERNAME_MUSTER.test(u.n)) return;
  const inhalt: Inhalt = { n: u.n, v: u.v.trim().split(/\s+/)[0] ?? "", ...(avatarLesen(u.a) ? { a: u.a } : {}), f: u.f };
  (await cookies()).set(GERAET_COOKIE, Buffer.from(JSON.stringify(inhalt)).toString("base64url"), {
    maxAge: TAGE * 86_400,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: (process.env.BETTER_AUTH_URL ?? "").startsWith("https://"),
  });
}

export async function geraetVergessen() {
  (await cookies()).delete(GERAET_COOKIE);
}
