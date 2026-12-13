/**
 * Baut ein Ereignis für PostHogs Annahme-Adresse (/i/v0/e/), wie es lib/nutzung-server.ts vom Server aus schickt.
 * Rein (keine Umgebung, kein Netz) – darum hier getrennt und in tests/einheit/nutzung-ereignis.ts geprüft.
 *
 * Datenschutz: keine IP ($ip: null, $geoip_disable – PostHog sähe sonst nur die IP unseres Servers, und auch die nicht),
 * keine Namen, E-Mails oder Eingaben. Merkmale sind nur Zahlen, Wahrheitswerte und kurze feste Wörter; alles andere
 * (Objekte, lange Texte) fällt weg, damit niemand aus Versehen Eingetipptes mitschickt.
 */

export type ServerMerkmal = string | number | boolean | null;
export type ServerMerkmale = Record<string, ServerMerkmal | undefined>;

export type ServerEreignisDaten = {
  schluessel: string;
  name: string;
  /** nutzungKennung(ich.id) – dieselbe Kennung wie im Browser (identify), verrät weder Name noch Konto-ID */
  kennung: string;
  merkmale: ServerMerkmale;
  installation: string;
  umgebung: string;
  /** Zeitpunkt (für Tests fest vorgebbar) */
  zeit?: Date;
};

/** längster Text, der als Merkmal durchgeht (feste Wörter wie „tutor“, „uebungsset_mehr“) */
export const MERKMAL_TEXT_MAX = 60;

/** nur kurze Wörter aus Buchstaben, Ziffern, _ - . : / (keine Leerzeichen → kein Freitext) */
const KURZES_WORT = /^[A-Za-z0-9_.:/-]*$/;

/** Schlüssel, die nach Person oder Eingabe klingen, fallen immer weg */
const VERBOTEN = /^(ip|ip_adresse|email|e_mail|mail|name|vorname|nachname|benutzername|username|telefon|adresse|text|eingabe|nachricht|frage|antwort)$/;

export function merkmaleSaeubern(m: ServerMerkmale): Record<string, ServerMerkmal> {
  const aus: Record<string, ServerMerkmal> = {};
  for (const [k, w] of Object.entries(m)) {
    if (!/^[a-z][a-z0-9_]{0,40}$/.test(k)) continue; // eigene Merkmale: klein_mit_unterstrich, keine $-Merkmale von außen
    if (VERBOTEN.test(k) || w === undefined) continue;
    if (w === null || typeof w === "boolean") aus[k] = w;
    else if (typeof w === "number") {
      if (Number.isFinite(w)) aus[k] = w;
    } else if (typeof w === "string" && w.length <= MERKMAL_TEXT_MAX && KURZES_WORT.test(w)) aus[k] = w;
  }
  return aus;
}

export function serverEreignisNutzlast(d: ServerEreignisDaten) {
  return {
    api_key: d.schluessel,
    event: d.name,
    distinct_id: d.kennung,
    timestamp: (d.zeit ?? new Date()).toISOString(),
    properties: {
      ...merkmaleSaeubern(d.merkmale),
      $geoip_disable: true,
      $ip: null,
      $lib: "prepped-server",
      installation: d.installation,
      umgebung: d.umgebung,
      quelle_messung: "server",
      $process_person_profile: true,
    },
  };
}

/** Millionstel Dollar → Dollar, auf 4 Nachkommastellen (für ki_kosten) */
export function dollarAusMikro(mikro: number): number {
  if (!Number.isFinite(mikro) || mikro <= 0) return 0;
  return Math.round(mikro / 100) / 10_000;
}
