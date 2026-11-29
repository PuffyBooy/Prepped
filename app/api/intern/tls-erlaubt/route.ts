/**
 * Darf der gemeinsame Eingang (eingang/Caddyfile, on-demand TLS) für diese Adresse ein Zertifikat holen?
 *
 *   GET /api/intern/tls-erlaubt?domain=sacrecoeur.prepped.at  →  200 „ja“ oder 404
 *
 * Caddy fragt hier vor jedem NEUEN Zertifikat (direkt am Server über 127.0.0.1:APP_PORT, ohne Login). Ohne diese
 * Prüfung könnte jeder beliebige Namen auf den Server zeigen lassen und Zertifikate (und Let's-Encrypt-Grenzen)
 * verbrauchen. Erlaubt sind die Basis-Domain (BASIS_DOMAIN, sonst aus DOMAIN abgeleitet) und ihre festen
 * Subdomains www, test, test-sc und sacrecoeur.
 *
 * Nur für den Server selbst: Kommt die Anfrage von außen (Caddy bzw. nginx melden dann eine öffentliche IP in
 * X-Forwarded-For / X-Real-IP), gibt es 404 – als gäbe es die Adresse nicht. Der Eingang sperrt /api/intern/
 * zusätzlich für Anfragen aus dem Internet. In proxy.ts ausgenommen (kein Login, keine Bremse pro IP).
 */
import { basisUrl } from "@/lib/suchmaschinen";

export const dynamic = "force-dynamic";

/** feste Subdomains der Basis-Domain (siehe docs/server-zwei-installationen.md) */
const FESTE_SUBDOMAINS = ["www", "test", "test-sc", "sacrecoeur"];

/** Basis-Domain, z. B. prepped.at: BASIS_DOMAIN, sonst der Host aus BETTER_AUTH_URL ohne test./www./sacrecoeur./test-sc. */
function basisDomain() {
  const fest = process.env.BASIS_DOMAIN?.trim().toLowerCase().replace(/\.$/, "");
  if (fest) return fest;
  const host = basisUrl().hostname.toLowerCase();
  for (const s of FESTE_SUBDOMAINS) if (host.startsWith(s + ".")) return host.slice(s.length + 1);
  return host;
}

/**
 * Etappe 2: Subdomains von Schulen (<kurzname>.prepped.at), sobald es die Schulen-Tabelle gibt –
 * erlaubt nur, wenn die Schule existiert und `offiziell = true` ist. Bis dahin: keine.
 */
async function schulSubdomainErlaubt(subdomain: string): Promise<boolean> {
  void subdomain;
  return false;
}

/** private oder lokale Adresse (Server selbst, Docker-Netz)? */
function intern(ip: string) {
  const a = ip.trim().toLowerCase().replace(/^::ffff:/, "");
  if (a === "::1" || a === "localhost") return true;
  if (/^(fc|fd)[0-9a-f]{2}:/.test(a) || a.startsWith("fe80:")) return true;
  const z = a.split(".").map(Number);
  if (z.length !== 4 || z.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  return z[0] === 127 || z[0] === 10 || (z[0] === 172 && z[1] >= 16 && z[1] <= 31) || (z[0] === 192 && z[1] === 168);
}

/** Kam die Anfrage vom Server selbst? Alle weitergereichten Absender müssen intern sein (keine Angabe = direkt). */
function vomServer(kopf: Headers) {
  const absender = [kopf.get("x-real-ip") ?? "", ...(kopf.get("x-forwarded-for") ?? "").split(",")].map((s) => s.trim()).filter(Boolean);
  return absender.every(intern);
}

function nein() {
  return new Response("Nicht gefunden", { status: 404, headers: { "cache-control": "no-store" } });
}

export async function GET(anfrage: Request) {
  if (!vomServer(anfrage.headers)) return nein();
  const domain = (new URL(anfrage.url).searchParams.get("domain") ?? "").trim().toLowerCase().replace(/\.$/, "");
  // nur ein gültiger Name (keine Ports, Pfade, Sternchen)
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(domain) || domain.length > 253) return nein();
  const basis = basisDomain();
  let erlaubt = domain === basis;
  if (!erlaubt && domain.endsWith("." + basis)) {
    const sub = domain.slice(0, -(basis.length + 1));
    erlaubt = FESTE_SUBDOMAINS.includes(sub) || (!sub.includes(".") && (await schulSubdomainErlaubt(sub)));
  }
  if (!erlaubt) return nein();
  return new Response("ja", { headers: { "cache-control": "no-store" } });
}
