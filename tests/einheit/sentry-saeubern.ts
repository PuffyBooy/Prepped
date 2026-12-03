/**
 * Datenschutz des Fehler-Sammlers (lib/sentry-saeubern.ts) und Lärm-Filter (lib/sentry-filter.ts).
 *
 *   npx tsx tests/einheit/sentry-saeubern.ts
 *
 * Läuft nach einem Build mit den echten Routen (.next/app-path-routes-manifest.json), sonst mit einer kleinen Liste.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import Module from "node:module";

// "server-only" wirft außerhalb von Next.js – hier ein leeres Modul
const laden = (Module as unknown as { _load: (r: string, ...a: unknown[]) => unknown })._load;
(Module as unknown as { _load: (r: string, ...a: unknown[]) => unknown })._load = (r: string, ...a: unknown[]) => (r === "server-only" ? {} : laden(r, ...a));

(async () => {
  const s = await import("@/lib/sentry-saeubern");
  const { istLaerm } = await import("@/lib/sentry-filter");
  if (!fs.existsSync(".next/app-path-routes-manifest.json")) s._routenSetzen(["/profil/[benutzername]", "/gruppen/[id]", "/gruppen/weitergabe/[token]", "/[fach]/[thema]", "/@[benutzername]"]);

  // Pfade → Muster der Route
  assert.equal(s.pfadMuster("/profil/lena.maier"), "/profil/[benutzername]");
  assert.equal(s.pfadMuster("/@lena.maier"), "/@[benutzername]");
  assert.equal(s.pfadMuster("/gruppen/weitergabe/abcdef"), "/gruppen/weitergabe/[token]");
  assert.equal(s.pfadMuster("/_next/static/chunks/abc.js"), "/_next/static/chunks/abc.js");
  assert.ok(!/12345|@x/.test(s.pfadMuster("/gibtsnicht/12345/@x")));
  assert.equal(s.pfadMuster("/login"), "/login");
  assert.equal(s.pfadMuster("/admin/ueberwachung"), "/admin/ueberwachung");

  // Texte: Abfrage-Teile, E-Mails, Zugangsdaten in Adressen
  const t = s.textSaeubern("GET /profil/lena?token=GEHEIM von https://user:pw@prepped.at/passwort-neu?token=GEHEIM#x mail lena@example.com");
  assert.ok(!t.includes("GEHEIM") && !t.includes("lena@example.com") && !t.includes("user:pw") && !t.includes("/profil/lena"), t);
  assert.ok(t.includes("/profil/[benutzername]") && t.includes("[E-Mail]"), t);

  // Ereignis: Request nur Muster-Adresse, Methode, Browser; Person nur Kennung
  const e = s.ereignisSaeubern({
    transaction: "/profil/lena",
    transaction_info: { source: "url" },
    user: { id: "abc", email: "a@b.at", ip_address: "1.2.3.4", username: "lena" },
    request: { url: "https://prepped.at/profil/lena?x=1", method: "GET", headers: { "User-Agent": "UA", Cookie: "geheim" }, cookies: { a: "b" }, query_string: "x=1" },
    breadcrumbs: [{ data: { url: "/api/schulen/suche?q=Lena" } }],
    server_name: "host",
  } as Record<string, unknown>);
  const j = JSON.stringify(e);
  assert.ok(!/geheim|Lena|a@b\.at|1\.2\.3\.4|"lena"|host/.test(j), j);
  assert.equal((e.transaction_info as { source: string }).source, "route");
  assert.deepEqual(e.user, { id: "abc" });

  // Envelope mit gepackter Replay-Aufnahme
  const aufnahme = Buffer.concat([Buffer.from('{"segment_id":0}\n'), zlib.deflateSync(JSON.stringify([{ type: 4, data: { href: "https://prepped.at/profil/lena?token=GEHEIM" } }]))]);
  const roh = Buffer.concat([
    Buffer.from(JSON.stringify({ event_id: "1", dsn: "https://alt@fremd/1", trace: { trace_id: "t", public_key: "alt", user_segment: "x" } }) + "\n"),
    Buffer.from(JSON.stringify({ type: "replay_recording", length: aufnahme.length }) + "\n"),
    aufnahme,
    Buffer.from("\n" + JSON.stringify({ type: "attachment" }) + "\nANHANG\n"),
    Buffer.from(JSON.stringify({ type: "event" }) + "\n" + JSON.stringify({ exception: { values: [{ type: "TypeError", value: "Can't find variable: SCDynimacBridge" }] } }) + "\n"),
  ]);
  const neu = s.envelopeSaeubern(roh, "https://neu@o1.ingest.de.sentry.io/2", (x) => !istLaerm(x));
  assert.ok(neu);
  const env = s.envelopeZerlegen(neu!)!;
  assert.equal(env.kopf.dsn, "https://neu@o1.ingest.de.sentry.io/2");
  assert.deepEqual(env.kopf.trace, { trace_id: "t", public_key: "neu" });
  assert.deepEqual(env.teile.map((x) => x.kopf.type), ["replay_recording"]);
  const inhalt = env.teile[0].inhalt;
  const text = zlib.inflateSync(inhalt.subarray(inhalt.indexOf(0x0a) + 1)).toString();
  assert.ok(text.includes("/profil/[benutzername]") && !text.includes("GEHEIM"), text);

  // Lärm
  assert.ok(istLaerm({ exception: { values: [{ type: "AbortError", value: "x" }] } }));
  assert.ok(istLaerm({ exception: { values: [{ type: "TypeError", value: "Failed to fetch" }] } }, true));
  assert.ok(!istLaerm({ exception: { values: [{ type: "TypeError", value: "Failed to fetch" }] } }, false));
  assert.ok(istLaerm({ exception: { values: [{ type: "Error", value: "x", stacktrace: { frames: [{ filename: "chrome-extension://abc/x.js" }] } }] } }));
  console.log("sentry-saeubern: alles ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
