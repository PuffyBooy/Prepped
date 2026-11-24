/**
 * Schlüsselwechsel: schlüsselt alles in der Datenbank vom alten auf den neuen Hauptschlüssel (BETTER_AUTH_SECRET) um.
 * Wird von scripts/schluessel-wechseln.sh im App-Container gestartet – nicht von Hand.
 *
 * Die beiden Schlüssel kommen über stdin (erste Zeile alt, zweite neu), damit sie nirgends in Prozesslisten stehen.
 *
 * Umgeschlüsselt wird in EINER Transaktion – klappt etwas nicht, bleibt alles, wie es war:
 *   - alle Werte im Format „v1:…“ (lib/geheim.ts: Einstellungen wie KI-Key und Mail-Passwort, Kalender-Links,
 *     Einladungen, Mails in der Warteschlange) – in jeder Textspalte, damit auch künftige Felder dabei sind
 *   - Zwei-Faktor: Schlüssel und Ersatzcodes (verschlüsselt von Better Auth)
 *   - alle Sitzungen werden beendet (die Cookies sind mit dem alten Schlüssel unterschrieben)
 * Werte, die sich mit dem alten Schlüssel nicht öffnen lassen (z. B. Text, der zufällig mit „v1:“ beginnt), bleiben unverändert.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { Pool } from "pg";

const schluessel = (g: string) => createHash("sha256").update(`prepped-einstellungen:${g}`).digest();

function auf(wert: string, key: Buffer): string | null {
  const [v, iv, tag, daten] = wert.split(":");
  if (v !== "v1" || !iv || !tag || daten === undefined) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
    d.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(daten, "base64")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}
function zu(klartext: string, key: Buffer): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const daten = Buffer.concat([c.update(klartext, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), daten.toString("base64")].join(":");
}

async function stdinLesen(): Promise<string[]> {
  let s = "";
  for await (const teil of process.stdin) s += teil;
  return s.split("\n").map((z) => z.trim());
}

async function main() {
  const [alt, neu] = await stdinLesen();
  if (!alt || !neu || alt === neu || neu.length < 32) throw new Error("Zwei verschiedene Schlüssel nötig (der neue mit mindestens 32 Zeichen).");
  const kAlt = schluessel(alt);
  const kNeu = schluessel(neu);
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = await pool.connect();
  const zaehler: Record<string, number> = {};
  let nichtLesbar = 0;
  try {
    await db.query("begin");
    // alle Textspalten, in denen „v1:…“ vorkommt – je Tabelle zusammen, damit jede Zeile nur einmal geändert wird
    const { rows: spalten } = await db.query<{ tabelle: string; spalte: string }>(
      `select c.table_name as tabelle, c.column_name as spalte from information_schema.columns c
       join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
       where c.table_schema = 'public' and c.data_type in ('text', 'character varying') order by c.table_name, c.ordinal_position`,
    );
    const jeTabelle = new Map<string, string[]>();
    for (const s of spalten) jeTabelle.set(s.tabelle, [...(jeTabelle.get(s.tabelle) ?? []), s.spalte]);
    const q = (n: string) => `"${n.replace(/"/g, '""')}"`;
    for (const [tabelle, liste] of jeTabelle) {
      const wo = liste.map((s) => `${q(s)} like 'v1:%'`).join(" or ");
      const { rows } = await db.query(`select ctid::text as zeile, ${liste.map(q).join(", ")} from public.${q(tabelle)} where ${wo}`);
      for (const r of rows) {
        const neueWerte: [string, string][] = [];
        for (const s of liste) {
          const w = r[s];
          if (typeof w !== "string" || !w.startsWith("v1:")) continue;
          const klar = auf(w, kAlt);
          if (klar === null) {
            nichtLesbar++;
            continue;
          }
          neueWerte.push([s, zu(klar, kNeu)]);
          zaehler[`${tabelle}.${s}`] = (zaehler[`${tabelle}.${s}`] ?? 0) + 1;
        }
        if (neueWerte.length === 0) continue;
        await db.query(
          `update public.${q(tabelle)} set ${neueWerte.map(([s], i) => `${q(s)} = $${i + 1}`).join(", ")} where ctid = $${neueWerte.length + 1}::tid`,
          [...neueWerte.map(([, w]) => w), r.zeile],
        );
      }
    }
    // Zwei-Faktor (Better Auth): Schlüssel und Ersatzcodes
    const { rows: zf } = await db.query<{ id: string; secret: string; backup_codes: string }>(
      `select id, secret, backup_codes from two_factor`,
    ).catch(() => ({ rows: [] as { id: string; secret: string; backup_codes: string }[] }));
    for (const z of zf) {
      const secret = await symmetricDecrypt({ key: alt, data: z.secret });
      const codes = await symmetricDecrypt({ key: alt, data: z.backup_codes });
      if (!secret || !codes) throw new Error("Ein Zwei-Faktor-Schlüssel lässt sich mit dem alten Schlüssel nicht öffnen – nichts geändert.");
      await db.query(`update two_factor set secret = $1, backup_codes = $2 where id = $3`, [
        await symmetricEncrypt({ key: neu, data: secret }),
        await symmetricEncrypt({ key: neu, data: codes }),
        z.id,
      ]);
      zaehler["two_factor"] = (zaehler["two_factor"] ?? 0) + 1;
    }
    const { rowCount: sitzungen } = await db.query(`delete from session`);
    await db.query("commit");
    const summe = Object.values(zaehler).reduce((a, b) => a + b, 0);
    console.log(`UMGESCHLUESSELT=${summe}`);
    console.log(`NICHT_LESBAR=${nichtLesbar}`);
    console.log(`SITZUNGEN=${sitzungen ?? 0}`);
    for (const [k, n] of Object.entries(zaehler)) console.log(`  ${k}: ${n}`);
  } catch (e) {
    await db.query("rollback").catch(() => {});
    throw e;
  } finally {
    db.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error("FEHLER:", e instanceof Error ? e.message : e);
  process.exit(1);
});
