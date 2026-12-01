import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";

/**
 * Updates und Testsystem aus Sicht der App. Die Arbeit machen scripts/auto-update.sh, deploy.sh und testsystem.sh
 * am Server; Aufträge liegen als Dateien im Upload-Ordner (server-pflege.sh holt sie alle 2 Minuten ab).
 */

const datei = (n: string) => path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, n);
const KONF = datei(".update.conf");
const JETZT = datei(".update-auftrag");
const ZURUECK = datei(".update-zurueck-auftrag");
const LAEUFT = datei(".update-laeuft");
const TEST = datei(".testsystem-auftrag");

export type UpdateModus = "auto" | "knopf";
/** Aufträge ans Testsystem (scripts/testsystem.sh): start-zweig = Test-Zweig von GitHub, der danach von selbst nachzieht */
export type TestsystemAuftrag = "start" | "start-neu" | "start-zweig" | "stopp";

export async function updateModusLesen(): Promise<UpdateModus> {
  try {
    return /^MODUS=knopf$/m.test(await fs.readFile(KONF, "utf8")) ? "knopf" : "auto";
  } catch {
    return "auto";
  }
}

export async function updateModusSpeichern(m: UpdateModus) {
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(KONF + ".neu", `MODUS=${m}\n`);
  await fs.rename(KONF + ".neu", KONF);
}

async function auftrag(d: string, text = new Date().toISOString()) {
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(d, text);
}
const seit = (d: string) =>
  fs
    .stat(d)
    .then((s) => s.mtime)
    .catch(() => null);

export const updateAnfordern = () => auftrag(JETZT);
export const zurueckZurVorigenAnfordern = () => auftrag(ZURUECK);
export const testsystemAnfordern = (was: TestsystemAuftrag) => auftrag(TEST, was);

export async function updateAuftraege() {
  const [jetzt, zurueck, laeuft, test] = await Promise.all([seit(JETZT), seit(ZURUECK), seit(LAEUFT), seit(TEST)]);
  let testWas = "";
  if (test) testWas = await fs.readFile(TEST, "utf8").catch(() => "");
  return { jetzt, zurueck, laeuft, test: test ? { seit: test, was: testWas.trim() } : null };
}
