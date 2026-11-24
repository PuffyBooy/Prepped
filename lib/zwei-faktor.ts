import "server-only";
import { and, count, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { twoFactor, user } from "@/lib/db/schema";

/** Zwei-Faktor-Anmeldung (Better Auth, twoFactor-Plugin) – freiwillig; hier nur Lesen und das Zurücksetzen durch den Admin */

export async function zweiFaktorAn(userId: string) {
  const [u] = await db.select({ an: user.twoFactorEnabled }).from(user).where(eq(user.id, userId));
  return Boolean(u?.an);
}

/** Admin: Handy verloren und keine Ersatzcodes → Zwei-Faktor für diese Person ausschalten */
export async function zweiFaktorZuruecksetzen(userId: string) {
  await db.delete(twoFactor).where(eq(twoFactor.userId, userId));
  await db.update(user).set({ twoFactorEnabled: false }).where(eq(user.id, userId));
}

/** Für die Sicherheits-Ampel: wie viele Admins und Lehrkräfte haben es eingeschaltet? */
export async function zweiFaktorStand() {
  const zeilen = await db
    .select({ rolle: user.role, an: user.twoFactorEnabled, n: count() })
    .from(user)
    .where(and(inArray(user.role, ["admin", "lehrkraft"])))
    .groupBy(user.role, user.twoFactorEnabled);
  const zahl = (rolle: string, an?: boolean) => zeilen.filter((z) => z.rolle === rolle && (an === undefined || z.an === an)).reduce((s, z) => s + z.n, 0);
  return { admins: zahl("admin"), adminsAn: zahl("admin", true), lehrkraefte: zahl("lehrkraft"), lehrkraefteAn: zahl("lehrkraft", true) };
}
