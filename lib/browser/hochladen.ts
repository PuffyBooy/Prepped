/**
 * Dateien hochladen im Browser – für Material, Mitschriften und Abgaben gleich:
 * - als roher Inhalt per XMLHttpRequest (der Server streamt auf die Platte; XHR, damit man den Fortschritt sieht)
 * - ab 16 MB in Teilen (lib/teil-upload.ts): bricht die Verbindung ab, geht es an derselben Stelle weiter –
 *   auch nach dem Neuladen der Seite, wenn man dieselbe Datei nochmal wählt
 * - jede Antwort wird zu einem verständlichen Satz (auch wenn ein Webserver davor ablehnt oder der Server neu startet)
 */

export type Antwort = { ok: boolean; text: string; id?: number };

/** ab dieser Größe in Teilen */
export const TEILE_AB = 16 * 1024 * 1024;
const TEIL = 8 * 1024 * 1024;

const warten = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Text für Antworten ohne JSON (Webserver davor, Neustart) */
export function statusText(status: number, maxMb?: number) {
  if (status === 413) return maxMb ? `Die Datei ist zu groß (höchstens ${maxMb} MB).` : "Die Datei ist zu groß für den Webserver.";
  if (status === 429) return "Zu viele Uploads auf einmal. Bitte kurz warten und nochmal versuchen.";
  if (status === 502 || status === 503 || status === 504) return "Der Server ist gerade beschäftigt oder startet neu. Bitte in einer Minute nochmal versuchen.";
  if (status === 401) return "Bitte melde dich neu an (die Anmeldung ist abgelaufen).";
  if (status === 0) return "Keine Verbindung. Bitte prüfe das Internet und versuch es nochmal.";
  return `Das Hochladen hat nicht geklappt (Fehler ${status}). Bitte nochmal versuchen.`;
}

type Roh = { status: number; json: Record<string, unknown> | null };

/** Eine Anfrage per XMLHttpRequest (Fortschritt beim Senden); status 0 = keine Verbindung */
function senden(methode: string, url: string, koerper: Blob | null, fortschritt?: (geladen: number) => void): Promise<Roh> {
  return new Promise((fertig) => {
    const xhr = new XMLHttpRequest();
    xhr.open(methode, url);
    if (fortschritt) xhr.upload.onprogress = (e) => fortschritt(e.loaded);
    xhr.onload = () => {
      let json: Record<string, unknown> | null = null;
      try {
        json = JSON.parse(xhr.responseText) as Record<string, unknown>;
      } catch {}
      fertig({ status: xhr.status, json });
    };
    xhr.onerror = () => fertig({ status: 0, json: null });
    xhr.send(koerper);
  });
}

const text = (r: Roh, maxMb?: number) => (typeof r.json?.text === "string" && r.json.text ? r.json.text : statusText(r.status, maxMb));
const zahl = (x: unknown) => (typeof x === "number" ? x : undefined);

/**
 * Große Dateien in Teilen. teile: Adresse samt Angaben (z. B. "/api/hochladen/teile?zweck=mitschrift&name=…");
 * Größe und Schlüssel (Name, Größe, Änderungszeit – derselbe Upload nach einem Abbruch) kommen dazu.
 */
async function inTeilen(datei: File, teile: string, fortschritt: (p: number) => void, maxMb?: number): Promise<Antwort> {
  const u = new URL(teile, location.href);
  const basis = u.pathname;
  u.searchParams.set("groesse", String(datei.size));
  u.searchParams.set("schluessel", `${datei.name}|${datei.size}|${datei.lastModified}`);
  const start = await senden("POST", basis + u.search, null);
  const id = typeof start.json?.id === "string" ? start.json.id : null;
  if (!start.json?.ok || !id) return { ok: false, text: text(start, maxMb) };
  let offset = zahl(start.json.offset) ?? 0;
  let versuche = 0;
  while (true) {
    const a = await senden("PATCH", `${basis}?id=${id}&offset=${offset}`, datei.slice(offset, offset + TEIL), (geladen) =>
      fortschritt(Math.min(99, Math.round(((offset + geladen) / datei.size) * 100))),
    );
    if (a.json?.fertig) return { ok: Boolean(a.json.ok), text: text(a, maxMb), id: zahl(a.json.id) };
    if (a.json?.ok && typeof a.json.offset === "number") {
      offset = a.json.offset;
      versuche = 0;
      continue;
    }
    // ein Fehler mit Text, der kein „später nochmal“ ist (zu groß, falscher Inhalt …): aufhören
    if (a.json && !a.json.spaeter && a.status !== 0) return { ok: false, text: text(a, maxMb) };
    // Verbindung weg, Server beschäftigt oder Neustart: warten, nachfragen, wie weit er ist, dort weitermachen
    if (++versuche > 10) return { ok: false, text: "Die Verbindung bricht immer wieder ab. Später nochmal dieselbe Datei wählen – es geht dann an derselben Stelle weiter." };
    await warten(Math.min(30_000, 1000 * 2 ** versuche));
    const s = await senden("GET", `${basis}?id=${id}`, null);
    if (s.status === 404) return { ok: false, text: text(s) };
    if (typeof s.json?.offset === "number") offset = s.json.offset;
  }
}

/**
 * Eine Datei hochladen: bis 16 MB am Stück (PUT an einzeln), darüber in Teilen (an teile).
 * fortschritt bekommt Prozent (0–100). maxMb nur für die Meldung, falls ein Webserver davor mit 413 ablehnt.
 */
export async function hochladen(datei: File, ziel: { einzeln: string; teile: string; maxMb?: number }, fortschritt: (p: number) => void): Promise<Antwort> {
  if (datei.size > TEILE_AB) return inTeilen(datei, ziel.teile, fortschritt, ziel.maxMb);
  const r = await senden("PUT", ziel.einzeln, datei, (geladen) => datei.size && fortschritt(Math.min(99, Math.round((geladen / datei.size) * 100))));
  return { ok: Boolean(r.json?.ok), text: text(r, ziel.maxMb), id: zahl(r.json?.id) };
}
