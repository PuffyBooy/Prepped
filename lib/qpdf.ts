import "server-only";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

/**
 * PDFs mit qpdf lesen und zerlegen – als eigener Prozess, nie im Speicher des Webservers. qpdf liest nur die Teile der
 * Datei, die es braucht (Verzeichnis der Objekte, die Seiten des Bereichs); ein 90-MB-PDF landet so nie ganz in Node,
 * und die Event-Loop bleibt frei (früher: pdf-lib, lud und parste das ganze PDF synchron). Mit nice, damit Seitenaufrufe
 * Vorrang haben, mit Zeitlimit und mit dem Abbruch-Signal des Jobs (lib/jobs.ts).
 * qpdf-Exit-Codes: 0 = gut, 3 = mit Warnungen (z. B. leicht beschädigt, aber repariert) – beides zählt als geklappt;
 * 2 = Fehler (kaputt, mit Passwort geschützt).
 */

const ausfuehren = promisify(execFile);

type Optionen = { signal?: AbortSignal; timeoutMs?: number };

/** qpdf ausführen; Warnungen (Exit 3) sind kein Fehler */
async function qpdf(args: string[], opt: Optionen & { timeoutMs: number }) {
  try {
    return (await ausfuehren("nice", ["-n", "15", "qpdf", ...args], { timeout: opt.timeoutMs, maxBuffer: 1024 * 1024, signal: opt.signal })).stdout;
  } catch (err) {
    const e = err as { code?: unknown; stdout?: string };
    if (e.code === 3) return e.stdout ?? "";
    throw err;
  }
}

/** Seiten eines PDFs zählen (null = nicht lesbar: beschädigt oder mit Passwort geschützt) */
export async function pdfSeiten(pfad: string, opt: Optionen = {}): Promise<number | null> {
  try {
    const n = Number((await qpdf(["--show-npages", pfad], { timeoutMs: opt.timeoutMs ?? 2 * 60_000, signal: opt.signal })).trim());
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch (err) {
    // abgebrochen (Zeitlimit des Jobs): weiterreichen, nicht als „nicht lesbar“ ausgeben
    if (opt.signal?.aborted) throw err;
    return null;
  }
}

/** Die Seiten von–bis (ab 1) als eigenes PDF nach `ziel` schreiben */
export async function pdfSeitenSchreiben(quelle: string, von: number, bis: number, ziel: string, opt: Optionen = {}) {
  await qpdf(["--empty", "--pages", quelle, `${von}-${bis}`, "--", ziel], { timeoutMs: opt.timeoutMs ?? 10 * 60_000, signal: opt.signal });
}
