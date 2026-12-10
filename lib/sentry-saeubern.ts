import "server-only";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

/**
 * Datenschutz für den Fehler-Sammler (Sentry): Alles, was an Sentry geht – vom Server und über den Tunnel /api/fehler
 * vom Browser –, läuft hier durch. Viele Nutzer sind minderjährig, darum gilt: keine Namen, keine E-Mail-Adressen, keine
 * Tokens aus Adressen.
 *
 *  - Adressen: Abfrage-Teil (?token=…) und Anker (#…) fallen weg; Pfade werden zum Muster der Route
 *    (/profil/lena.maier → /profil/[benutzername], /gruppen/123 → /gruppen/[id]).
 *  - E-Mail-Adressen in Texten → [E-Mail].
 *  - Session-Replay-Aufnahmen (rrweb, gzip) werden dafür entpackt, gesäubert und wieder gepackt.
 *
 * Die Routen kommen aus dem Build (.next/app-path-routes-manifest.json) – im Browser kostet das nichts.
 */

type Muster = { re: RegExp; name: string; fest: number };
let muster: Muster[] | null = null;

function musterLaden(): Muster[] {
  if (muster) return muster;
  muster = [];
  try {
    const datei = path.join(process.cwd(), ".next", "app-path-routes-manifest.json");
    const routen = new Set(Object.values(JSON.parse(fs.readFileSync(datei, "utf8")) as Record<string, string>));
    // /@lena.maier ist ein Rewrite auf /profil/[benutzername] (next.config.ts)
    routen.add("/@[benutzername]");
    for (const r of routen) musterDazu(r);
    // feste Routen und feste Teile zuerst: /login vor /[fach], /gruppen/weitergabe/[token] vor /gruppen/[id]/…
    muster.sort((a, b) => b.fest - a.fest);
  } catch {
    /* ohne Build (Entwicklung): nur die allgemeinen Regeln unten */
  }
  return muster;
}

function musterDazu(r: string) {
  const teile = r.split("/").filter(Boolean);
  let fest = r.includes("[") ? 0 : 1000;
  const re = teile
    .map((t) => {
      if (/^\[\[\.\.\..+\]\]$/.test(t)) return "(?:/.*)?";
      if (/^\[\.\.\..+\]$/.test(t)) return "/.+";
      if (/^@\[.+\]$/.test(t)) return (fest += 0.5), "/@[^/]+";
      if (/^\[.+\]$/.test(t)) return "/[^/]+";
      fest++;
      return "/" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
  muster!.push({ re: new RegExp(`^${re}/?$`), name: r || "/", fest });
}

/** Für Tests: Routen von außen setzen */
export function _routenSetzen(routen: string[]) {
  muster = [];
  for (const r of routen) musterDazu(r);
  muster.sort((a, b) => b.fest - a.fest);
}

const DATEI = /\.(m?js|css|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|json|txt|xml|webmanifest|html|pdf|mp4|webm|mp3|ogg)$/i;
const LANG = /^(?:[0-9a-f-]{16,}|[A-Za-z0-9_-]{24,}|\d{3,})$/;

/** Pfad (ohne Abfrage-Teil) → Muster der Route. Dateien (/_next/static/…js) bleiben, wie sie sind. */
export function pfadMuster(pfad: string): string {
  const p = pfad.split(/[?#]/)[0] || "/";
  if (p.startsWith("/_next/") || DATEI.test(p)) return p;
  const pd = (() => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  })();
  for (const m of musterLaden()) if (m.re.test(pd)) return m.name;
  // unbekannt (z. B. 404 oder Route ohne Build-Liste): lange IDs, Zahlen und @namen ausblenden
  return pd
    .split("/")
    .map((t) => (t.startsWith("@") ? "@[name]" : LANG.test(t) ? "[id]" : t))
    .join("/");
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const URL_RE = /\b(https?|wss?):\/\/[^\s"'<>\\`]+/g;
/** „GET /pfad?x“, „/pfad?x“ am Anfang oder nach Leerzeichen/Klammer */
const PFAD_RE = /(^|[\s(=])(\/(?!\/)[^\s"'<>\\`?#)]*)((?:[?#][^\s"'<>\\`)]*)?)/g;

function urlSaeubern(u: string): string {
  try {
    const x = new URL(u);
    // Zugangsdaten in der Adresse (https://key@host) nie weitergeben
    return `${x.protocol}//${x.host}${pfadMuster(x.pathname)}`;
  } catch {
    return u.split(/[?#]/)[0];
  }
}

/** Ein Text: E-Mails raus, Adressen ohne Abfrage-Teil und als Muster */
export function textSaeubern(s: string): string {
  if (s.length < 3) return s;
  let t = s;
  if (t.includes("://")) t = t.replace(URL_RE, (u) => urlSaeubern(u));
  if (t.includes("/")) t = t.replace(PFAD_RE, (_g, vor: string, p: string) => vor + (p.length > 1 ? pfadMuster(p) : p));
  if (t.includes("@")) t = t.replace(EMAIL, "[E-Mail]");
  return t;
}

/** Schlüssel, deren Werte ganz wegfallen (Kopfzeilen, Cookies, Formular-Inhalte, IP) */
const WEG = new Set(["cookies", "cookie", "headers", "data", "query_string", "ip_address", "body", "request_body", "response_body", "env", "authorization"]);
/** …außer an diesen Stellen, wo „data“ etwas anderes heißt (Breadcrumbs, Spans, Replay-Frames) */
function wegfallen(schluessel: string, eltern: string | undefined) {
  if (!WEG.has(schluessel)) return false;
  if (schluessel === "data" && eltern !== "request") return false;
  if (schluessel === "headers" && eltern !== "request") return false;
  return true;
}

/** Alle Texte in einem Objekt (Ereignis, Transaktion, Replay-Aufnahme) säubern – verändert und gibt es zurück */
export function objektSaeubern<T>(o: T, tiefe = 0, eltern?: string): T {
  if (tiefe > 40 || o === null || o === undefined) return o;
  if (typeof o === "string") return textSaeubern(o) as T;
  if (Array.isArray(o)) {
    for (let i = 0; i < o.length; i++) o[i] = objektSaeubern(o[i], tiefe + 1, eltern);
    return o;
  }
  if (typeof o === "object") {
    const rec = o as Record<string, unknown>;
    for (const k of Object.keys(rec)) {
      if (wegfallen(k, eltern)) {
        delete rec[k];
        continue;
      }
      rec[k] = objektSaeubern(rec[k], tiefe + 1, k);
    }
    // Personen: nur die undurchsichtige ID
    if (eltern === undefined || tiefe === 0) {
      const user = rec.user as Record<string, unknown> | undefined;
      if (user && typeof user === "object") rec.user = typeof user.id === "string" ? { id: user.id } : undefined;
    }
    return o;
  }
  return o;
}

/** Request-Teil eines Ereignisses: nur Muster-Adresse, Methode und Browser */
export function requestSaeubern(req: Record<string, unknown> | undefined) {
  if (!req) return req;
  const ua = (req.headers as Record<string, string> | undefined)?.["User-Agent"] ?? (req.headers as Record<string, string> | undefined)?.["user-agent"];
  return {
    ...(typeof req.url === "string" ? { url: urlSaeubern(req.url.startsWith("/") ? "http://x" + req.url : req.url).replace(/^http:\/\/x/, "") } : {}),
    ...(typeof req.method === "string" ? { method: req.method } : {}),
    ...(ua ? { headers: { "User-Agent": String(ua).slice(0, 300) } } : {}),
  };
}

/** Ein Ereignis oder eine Transaktion (Objekt) säubern */
export function ereignisSaeubern<T extends Record<string, unknown>>(e: T): T {
  const o = e as Record<string, unknown>;
  // Request-Teil zuerst: davon bleiben nur Muster-Adresse, Methode und Browser (für „welches Gerät“)
  const req = requestSaeubern(o.request as Record<string, unknown> | undefined);
  delete o.request;
  const name = o.transaction;
  objektSaeubern(o);
  // Name wurde zum Muster der Route → Sentry soll ihn als Route behandeln (gruppiert, nicht als einzelne Adresse)
  if (typeof name === "string" && o.transaction !== name && o.transaction_info && typeof o.transaction_info === "object") (o.transaction_info as Record<string, unknown>).source = "route";
  if (req) o.request = req;
  delete o.server_name;
  return e;
}

/* ---------- Envelopes (Tunnel) ---------- */

type Teil = { kopf: Record<string, unknown>; inhalt: Buffer };

/** Sentry-Envelope zerlegen: Kopfzeile, dann je Teil Kopfzeile + Inhalt (mit „length“ oder bis zum Zeilenende) */
export function envelopeZerlegen(b: Buffer): { kopf: Record<string, unknown>; teile: Teil[] } | null {
  let pos = 0;
  const zeile = () => {
    const ende = b.indexOf(0x0a, pos);
    const z = b.subarray(pos, ende === -1 ? b.length : ende);
    pos = ende === -1 ? b.length : ende + 1;
    return z;
  };
  try {
    const kopf = JSON.parse(zeile().toString("utf8"));
    const teile: Teil[] = [];
    while (pos < b.length) {
      const k = zeile().toString("utf8").trim();
      if (!k) continue;
      const tk = JSON.parse(k) as Record<string, unknown>;
      let inhalt: Buffer;
      if (typeof tk.length === "number") {
        inhalt = b.subarray(pos, pos + tk.length);
        pos += tk.length;
        if (b[pos] === 0x0a) pos++;
      } else inhalt = zeile();
      teile.push({ kopf: tk, inhalt: Buffer.from(inhalt) });
    }
    return { kopf, teile };
  } catch {
    return null;
  }
}

export function envelopeBauen(kopf: Record<string, unknown>, teile: Teil[]): Buffer {
  const stuecke: Buffer[] = [Buffer.from(JSON.stringify(kopf) + "\n")];
  for (const t of teile) {
    stuecke.push(Buffer.from(JSON.stringify({ ...t.kopf, length: t.inhalt.length }) + "\n"), t.inhalt, Buffer.from("\n"));
  }
  return Buffer.concat(stuecke);
}

/** Diese Arten von Teilen dürfen weiter; alles andere (Anhänge, Profile, Nutzer-Feedback …) fällt weg */
const ERLAUBT = new Set(["event", "transaction", "span", "client_report", "session", "sessions", "replay_event", "replay_recording"]);

function jsonTeil(inhalt: Buffer, f: (o: Record<string, unknown>) => Record<string, unknown> | null): Buffer | null {
  const o = JSON.parse(inhalt.toString("utf8"));
  const r = f(o);
  return r ? Buffer.from(JSON.stringify(r)) : null;
}

/** Replay-Aufnahme: „{segment_id}\n“ + Ereignisse (JSON, oft gzip) */
function aufnahmeSaeubern(inhalt: Buffer): Buffer {
  const nl = inhalt.indexOf(0x0a);
  if (nl === -1) return inhalt;
  const kopf = inhalt.subarray(0, nl + 1);
  let rest = inhalt.subarray(nl + 1);
  // gepackt: das SDK nimmt zlib/deflate (fflate), manchmal gzip; sonst JSON
  const art = rest[0] === 0x1f && rest[1] === 0x8b ? "gzip" : rest[0] === 0x78 ? "deflate" : "";
  if (art) rest = zlib.unzipSync(rest, { maxOutputLength: 50 * 1024 * 1024 });
  const json = Buffer.from(JSON.stringify(objektSaeubern(JSON.parse(rest.toString("utf8")))));
  return Buffer.concat([kopf, art === "gzip" ? zlib.gzipSync(json) : art === "deflate" ? zlib.deflateSync(json) : json]);
}

/**
 * Envelope aus dem Browser säubern und an den eingetragenen DSN anpassen. Gibt null zurück, wenn nichts übrig bleibt
 * oder es kein gültiges Envelope ist. `filter` entscheidet über einzelne Ereignisse (z. B. Lärm aus In-App-Browsern).
 */
export function envelopeSaeubern(roh: Buffer, dsn: string, filter?: (e: Record<string, unknown>) => boolean): Buffer | null {
  const env = envelopeZerlegen(roh);
  if (!env) return null;
  const teile: Teil[] = [];
  for (const t of env.teile) {
    const art = String(t.kopf.type ?? "");
    if (!ERLAUBT.has(art)) continue;
    try {
      let neu: Buffer | null = t.inhalt;
      if (art === "replay_recording") neu = aufnahmeSaeubern(t.inhalt);
      else if (art === "event" || art === "transaction") neu = jsonTeil(t.inhalt, (o) => (filter && art === "event" && !filter(o) ? null : ereignisSaeubern(o)));
      else if (art === "replay_event" || art === "span") neu = jsonTeil(t.inhalt, (o) => objektSaeubern(o));
      if (!neu) continue;
      const kopf: Record<string, unknown> = { type: art, ...(t.kopf.content_type ? { content_type: t.kopf.content_type } : {}) };
      // Sammel-Teile (SDK v11 schickt Leistungsdaten als „span“ mit vielen Spans in items[]): Sentry verwirft den ganzen
      // Teil, wenn item_count fehlt oder nicht zur Zahl der items passt – also mitnehmen bzw. neu zählen
      if (typeof t.kopf.item_count === "number") {
        const items = art === "span" ? (JSON.parse(neu.toString("utf8")) as { items?: unknown }).items : undefined;
        kopf.item_count = Array.isArray(items) ? items.length : t.kopf.item_count;
      }
      teile.push({ kopf, inhalt: neu });
    } catch {
      /* kaputter Teil: weglassen */
    }
  }
  if (!teile.some((t) => t.kopf.type !== "client_report")) return null;
  const kopf: Record<string, unknown> = { ...env.kopf, dsn };
  // Trace-Kopf: nur die technischen Felder (keine Nutzer-Segmente o. Ä.)
  if (kopf.trace && typeof kopf.trace === "object") {
    const tr = kopf.trace as Record<string, unknown>;
    const schluessel = dsnSchluessel(dsn);
    kopf.trace = Object.fromEntries(
      Object.entries({ ...tr, public_key: schluessel ?? tr.public_key, transaction: typeof tr.transaction === "string" ? textSaeubern(tr.transaction) : undefined }).filter(
        ([k, v]) => v !== undefined && ["trace_id", "public_key", "release", "environment", "sample_rate", "sampled", "transaction", "replay_id", "sample_rand", "org_id"].includes(k),
      ),
    );
  }
  return envelopeBauen(kopf, teile);
}

function dsnSchluessel(dsn: string) {
  try {
    return decodeURIComponent(new URL(dsn).username) || null;
  } catch {
    return null;
  }
}
