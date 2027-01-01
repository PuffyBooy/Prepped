/**
 * Rückweg vom Basis-Domain-Cookie (lib/login-cookie.ts hostUebergangZeilen, Plan 5.4 Schritt 6):
 * Login-Cookie auf den eigenen Host übernehmen, für prepped.at löschen, Merker setzen – niemand wird abgemeldet.
 *
 *   npx tsx tests/einheit/cookie-host.ts
 */
import assert from "node:assert/strict";
import { alteCookieDomain, HOST_UEBERGANG_COOKIE, hostUebergangZeilen } from "@/lib/login-cookie";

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

const cookies = [
  { name: "__Secure-sc.session_token", value: "abc.def/+=" },
  { name: "__Secure-sc.session_data", value: "xyz" },
  { name: "prepped_cookies", value: "3.s0.c0" },
  { name: "__Secure-prepped.session_token", value: "fremd" },
];
const z = hostUebergangZeilen(cookies, "sc", "prepped.at", true);

pruefe("Sitzung für den eigenen Host neu gesetzt (gleicher Wert, ohne Domain, 14 Tage, Secure)", () => {
  const host = z.find((l) => l.startsWith("__Secure-sc.session_token=abc") && !l.includes("Domain="));
  assert.ok(host, JSON.stringify(z));
  assert.ok(host.startsWith(`__Secure-sc.session_token=${encodeURIComponent("abc.def/+=")};`));
  assert.ok(host.includes("Max-Age=1209600") && host.includes("HttpOnly") && host.includes("Secure") && host.includes("Path=/"));
});
pruefe("Sitzung und Zwischenspeicher für prepped.at gelöscht", () => {
  for (const n of ["__Secure-sc.session_token", "__Secure-sc.session_data"])
    assert.ok(z.some((l) => l.startsWith(`${n}=;`) && l.includes("Domain=prepped.at") && l.includes("Max-Age=0") && l.includes("Secure")), n);
});
pruefe("Zwischenspeicher wird nicht für den Host neu gesetzt", () => assert.ok(!z.some((l) => l.startsWith("__Secure-sc.session_data=xyz"))));
pruefe("fremde Cookies bleiben unberührt", () => assert.ok(!z.some((l) => l.startsWith("prepped_cookies") || l.startsWith("__Secure-prepped."))));
pruefe("Merker gesetzt (nur Host, 1 Jahr)", () => {
  const m = z.find((l) => l.startsWith(`${HOST_UEBERGANG_COOKIE}=1`));
  assert.ok(m && !m.includes("Domain=") && m.includes("Max-Age=31536000"));
});
pruefe("ohne Login-Cookie: nur der Merker", () => assert.deepEqual(hostUebergangZeilen([{ name: "x", value: "1" }], "sc", "prepped.at", false).map((l) => l.split("=")[0]), [HOST_UEBERGANG_COOKIE]));
pruefe("ohne HTTPS (lokal): Cookie ohne __Secure- wird auch übernommen", () => {
  const l = hostUebergangZeilen([{ name: "sc.session_token", value: "t" }], "sc", "prepped.at", false);
  assert.ok(l[0].startsWith("sc.session_token=t;") && !l[0].includes("Secure"));
});
pruefe("COOKIE_DOMAIN_ALT nur ohne COOKIE_DOMAIN", () => {
  process.env.COOKIE_DOMAIN_ALT = "prepped.at";
  process.env.COOKIE_DOMAIN = "prepped.at";
  assert.equal(alteCookieDomain(), null);
  process.env.COOKIE_DOMAIN = "";
  assert.equal(alteCookieDomain(), "prepped.at");
  process.env.COOKIE_DOMAIN_ALT = "kein domain";
  assert.equal(alteCookieDomain(), null);
});

console.log(fehler ? `${fehler} von ${anzahl} fehlgeschlagen` : `OK – ${anzahl} Prüfungen`);
process.exit(fehler ? 1 : 0);
