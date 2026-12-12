/**
 * IndexNow (lib/indexnow.ts) mit der Sitemap-Liste (lib/sitemap-liste.ts): wann gemeldet wird, was im Request steht,
 * welche Adressen nach einem Update zu melden sind, und dass Fehler nie werfen.
 *
 *   npx tsx tests/einheit/indexnow.ts
 *
 * Ohne Datenbank und ohne Netz: fetch wird durch eine Attrappe ersetzt.
 */
import assert from "node:assert/strict";
import { anfrageBauen, grundGegenMelden, indexnowSchluessel, INDEXNOW_ENDPUNKT, schluesselAdresse, senden, zuMelden } from "@/lib/indexnow";
import { sitemapEintraege } from "@/lib/sitemap-liste";
import { ARTIKEL } from "@/lib/ratgeber";

const env = process.env as Record<string, string | undefined>;
const umgebung = (werte: Record<string, string | undefined>) => {
  for (const k of ["NODE_ENV", "BETTER_AUTH_URL", "INDEXNOW", "INDEXNOW_KEY", "SUCHMASCHINEN", "SCHUL_INSTALLATION"]) delete env[k];
  Object.assign(env, werte);
};

(async () => {
  // 1. Schlüssel: fest, 32 Hex-Zeichen; INDEXNOW_KEY überschreibt nur, wenn gültig
  umgebung({});
  assert.match(indexnowSchluessel(), /^[0-9a-f]{32}$/);
  const fest = indexnowSchluessel();
  umgebung({ INDEXNOW_KEY: "eigener-schluessel-123" });
  assert.equal(indexnowSchluessel(), "eigener-schluessel-123");
  umgebung({ INDEXNOW_KEY: "zu kurz/ungültig" });
  assert.equal(indexnowSchluessel(), fest);

  // 2. Wann gemeldet wird: nur produktiv, https, öffentliche Adresse, nicht gesperrt, nicht INDEXNOW=aus
  const prod = { NODE_ENV: "production", BETTER_AUTH_URL: "https://prepped.at" };
  umgebung(prod);
  assert.equal(grundGegenMelden(), null);
  umgebung({ ...prod, NODE_ENV: "development" });
  assert.equal(grundGegenMelden(), "nicht produktiv");
  umgebung({ ...prod, BETTER_AUTH_URL: "http://localhost:3000" });
  assert.equal(grundGegenMelden(), "keine https-Adresse");
  umgebung({ ...prod, BETTER_AUTH_URL: "https://localhost:3000" });
  assert.equal(grundGegenMelden(), "lokale Adresse");
  umgebung({ ...prod, BETTER_AUTH_URL: "https://127.0.0.1" });
  assert.equal(grundGegenMelden(), "lokale Adresse");
  umgebung({ NODE_ENV: "production" });
  assert.notEqual(grundGegenMelden(), null, "ohne BETTER_AUTH_URL (= http://localhost:3000) nie");
  for (const gesperrt of [{ BETTER_AUTH_URL: "https://sacrecoeur.prepped.at" }, { BETTER_AUTH_URL: "https://test.prepped.at" }, { SUCHMASCHINEN: "aus" }, { SCHUL_INSTALLATION: "sacre-coeur" }]) {
    umgebung({ ...prod, ...gesperrt });
    assert.equal(grundGegenMelden(), "gesperrte Adresse", JSON.stringify(gesperrt));
  }
  umgebung({ ...prod, INDEXNOW: "aus" });
  assert.equal(grundGegenMelden(), "INDEXNOW=aus");

  // 3. Request-Body mit den Adressen der Sitemap-Liste
  umgebung(prod);
  const eintraege = sitemapEintraege(true);
  assert.ok(eintraege.some((e) => e.url === "https://prepped.at") && eintraege.some((e) => e.url === "https://prepped.at/preise"));
  assert.ok(eintraege.some((e) => e.url === "https://prepped.at/demo"));
  assert.ok(!sitemapEintraege(false).some((e) => e.url.startsWith("https://prepped.at/demo")), "Demo aus → keine Demo-Seiten");
  for (const a of ARTIKEL) assert.ok(eintraege.some((e) => e.url === `https://prepped.at/ratgeber/${a.slug}` && e.lastModified === a.aktualisiert), a.slug);
  const body = anfrageBauen([...eintraege.map((e) => e.url), "https://fremd.example/x"]);
  assert.deepEqual(Object.keys(body).sort(), ["host", "key", "keyLocation", "urlList"]);
  assert.equal(body.host, "prepped.at");
  assert.equal(body.key, fest);
  assert.equal(body.keyLocation, "https://prepped.at/indexnow.txt");
  assert.equal(schluesselAdresse(), "https://prepped.at/indexnow.txt");
  assert.deepEqual(body.urlList, eintraege.map((e) => e.url), "nur eigene Adressen");

  // 4. Was zu melden ist: beim ersten Mal alles, dann nur neue/geänderte, nach 30 Tagen wieder alles
  const t0 = new Date("2026-12-01T10:00:00Z");
  const erst = zuMelden(eintraege, null, "abc", t0);
  assert.equal(erst.urls.length, eintraege.length);
  assert.equal(erst.stand.release, "abc");
  assert.equal(erst.stand.voll, t0.toISOString());
  const t1 = new Date("2026-12-05T10:00:00Z");
  assert.deepEqual(zuMelden(eintraege, erst.stand, "def", t1).urls, [], "nichts geändert → nichts melden");
  const geaendert = eintraege.map((e) => (e.url.endsWith("/ratgeber/" + ARTIKEL[0].slug) ? { ...e, lastModified: "2027-01-02" } : e));
  geaendert.push({ url: "https://prepped.at/ratgeber/neu", lastModified: "2027-01-02", changeFrequency: "monthly", priority: 0.6 });
  const zwei = zuMelden(geaendert, erst.stand, "def", t1);
  assert.deepEqual(zwei.urls, [`https://prepped.at/ratgeber/${ARTIKEL[0].slug}`, "https://prepped.at/ratgeber/neu"]);
  assert.equal(zwei.stand.voll, t0.toISOString(), "Zeitpunkt der letzten vollen Meldung bleibt");
  assert.equal(zuMelden(eintraege, erst.stand, "ghi", new Date("2027-01-05T10:00:00Z")).urls.length, eintraege.length, "nach 30 Tagen alles");
  assert.equal(zuMelden(eintraege, { ...erst.stand, voll: "kaputt" }, "ghi", t1).urls.length, eintraege.length, "kaputter Stand → alles");

  // 5. Senden: POST an api.indexnow.org mit JSON; 200/202 = ok; Fehler werfen nie
  const aufrufe: { url: string; init: RequestInit }[] = [];
  const attrappe = (status: number) =>
    (async (url: string, init: RequestInit) => {
      aufrufe.push({ url, init });
      return new Response(status === 200 ? "" : "Fehler", { status });
    }) as unknown as typeof fetch;
  assert.deepEqual(await senden(body, attrappe(200)), { ok: true, status: 200 });
  assert.equal(aufrufe[0].url, INDEXNOW_ENDPUNKT);
  assert.equal(INDEXNOW_ENDPUNKT, "https://api.indexnow.org/indexnow");
  assert.equal(aufrufe[0].init.method, "POST");
  assert.match(String((aufrufe[0].init.headers as Record<string, string>)["content-type"]), /^application\/json/);
  assert.deepEqual(JSON.parse(String(aufrufe[0].init.body)), body);
  assert.ok(aufrufe[0].init.signal instanceof AbortSignal, "mit Zeitlimit");
  assert.equal((await senden(body, attrappe(202))).ok, true);
  const f422 = await senden(body, attrappe(422));
  assert.equal(f422.ok, false);
  assert.equal(f422.status, 422);
  const netz = await senden(body, (async () => {
    throw new Error("getaddrinfo ENOTFOUND");
  }) as unknown as typeof fetch);
  assert.equal(netz.ok, false);
  assert.equal(netz.status, 0);

  console.log("indexnow: alles ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
