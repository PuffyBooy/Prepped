/**
 * Herkunftsland für die Nutzungsmessung (lib/herkunft.ts): nur Land/Kontinent, nie für private Adressen,
 * $geoip_disable immer gesetzt (sonst trägt PostHog den Standort unseres Servers ein).
 *
 *   npx tsx tests/einheit/herkunft.ts
 *   GEOIP_DATEI=geoip/land.mmdb npx tsx tests/einheit/herkunft.ts   (zusätzlich mit echter Datenbank, nach scripts/geoip-laden.mjs)
 */
import assert from "node:assert/strict";
import { herkunftAusEintrag, herkunftAusIp, herkunftLeserSetzen, herkunftMerkmale, oeffentlicheIp } from "@/lib/herkunft";

let fehler = 0;
let anzahl = 0;
function pruefe(beschreibung: string, f: () => void) {
  anzahl++;
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}

const echteDatei = Boolean(process.env.GEOIP_DATEI);

// öffentliche und private Adressen
for (const ip of ["81.223.1.1", "8.8.8.8", "2a02:8388::1", "::ffff:81.223.1.1", "[2001:4860::8888]"]) pruefe(`öffentlich: ${ip}`, () => assert.equal(oeffentlicheIp(ip), true));
for (const ip of ["10.0.0.1", "127.0.0.1", "172.16.5.4", "172.31.0.1", "192.168.1.1", "100.64.0.1", "169.254.1.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "unbekannt", "", "999.1.1.1", "1.2.3"])
  pruefe(`nicht öffentlich: „${ip}“`, () => assert.equal(oeffentlicheIp(ip), false));

// Eintrag → Herkunft
const eintrag = {
  continent: { code: "EU", geoname_id: 1, names: { en: "Europe", de: "Europa" } },
  country: { geoname_id: 2, iso_code: "AT", names: { en: "Austria", de: "Österreich" } },
} as const;
pruefe("Eintrag mit Land", () =>
  assert.deepEqual(herkunftAusEintrag(eintrag as never), { land: "AT", landName: "Austria", kontinent: "EU", kontinentName: "Europe" }),
);
pruefe("nur registriertes Land", () =>
  assert.deepEqual(herkunftAusEintrag({ registered_country: { geoname_id: 3, iso_code: "de", names: { en: "Germany" } } } as never), {
    land: "DE",
    landName: "Germany",
    kontinent: null,
    kontinentName: null,
  }),
);
pruefe("leer/unbekannt", () => {
  assert.equal(herkunftAusEintrag(null), null);
  assert.equal(herkunftAusEintrag({ country: { geoname_id: 0, iso_code: "ZZ", names: { en: "Unknown" } } } as never), null);
});

// Merkmale für PostHog
pruefe("Merkmale ohne Land: nur $geoip_disable", () => assert.deepEqual(herkunftMerkmale(null), { $geoip_disable: true }));
pruefe("Merkmale mit Land", () =>
  assert.deepEqual(herkunftMerkmale({ land: "AT", landName: "Austria", kontinent: "EU", kontinentName: "Europe" }), {
    $geoip_disable: true,
    $geoip_country_code: "AT",
    $geoip_country_name: "Austria",
    $geoip_continent_code: "EU",
    $geoip_continent_name: "Europe",
  }),
);
pruefe("Merkmale enthalten nie eine IP", () => {
  const m = herkunftMerkmale({ land: "AT", landName: "Austria", kontinent: null, kontinentName: null });
  assert.ok(!JSON.stringify(m).match(/\d+\.\d+\.\d+\.\d+/));
  assert.ok(!Object.keys(m).some((k) => /ip$/i.test(k) && k !== "$geoip_disable"));
});

if (!echteDatei) {
  // ohne Datei: kein Land, kein Fehler
  pruefe("ohne Datenbank: null", () => {
    process.env.GEOIP_DATEI = "/gibt/es/nicht.mmdb";
    herkunftLeserSetzen(undefined);
    assert.equal(herkunftAusIp("8.8.8.8"), null);
  });
  // mit Ersatz-Leser: private Adressen werden gar nicht erst nachgeschlagen
  pruefe("Ersatz-Leser", () => {
    const gefragt: string[] = [];
    herkunftLeserSetzen({
      get: (ip) => {
        gefragt.push(ip);
        return eintrag as never;
      },
    });
    assert.equal(herkunftAusIp("192.168.0.5"), null);
    assert.equal(herkunftAusIp(null), null);
    assert.equal(herkunftAusIp("::ffff:81.223.1.1")?.land, "AT");
    assert.deepEqual(gefragt, ["81.223.1.1"]);
    herkunftLeserSetzen(undefined);
  });
} else {
  pruefe("echte Datenbank: Österreich, USA", () => {
    herkunftLeserSetzen(undefined);
    assert.equal(herkunftAusIp("81.223.1.1")?.land, "AT");
    assert.equal(herkunftAusIp("2a02:8388::1")?.land, "AT");
    assert.equal(herkunftAusIp("8.8.8.8")?.land, "US");
    assert.equal(herkunftAusIp("10.1.2.3"), null);
  });
}

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Herkunft: ${anzahl} Prüfungen ok${echteDatei ? " (mit echter Datenbank)" : ""}.`);
