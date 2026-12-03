"use server";
/** Etappe 8 · „Auf diesem Gerät merken“ (lib/geraet-merken.ts): nur mit Häkchen beim Anmelden setzen, „Nicht du?“ / Abmelden löschen */
import { geraetMerken, geraetVergessen } from "@/lib/geraet-merken";
import { nutzerLesen } from "@/lib/session";

/**
 * Nach erfolgreichem Anmelden (app/login/LoginFormular.tsx): nur für die angemeldete Person selbst und nur, wenn sie
 * „Auf diesem Gerät merken“ angehakt hat (Opt-in, Vorgabe aus). Ohne Häkchen wird ein altes Cookie gelöscht.
 */
export async function geraetMerkenAktion(merken: boolean): Promise<void> {
  if (merken !== true) return geraetVergessen();
  const ich = await nutzerLesen().catch(() => null);
  if (!ich || ich.demo || ich.ansichtVon) return;
  await geraetMerken(ich.id);
}

/** „Nicht du?“, „Auf diesem Gerät vergessen“ (Abmelden), Konto → Sicherheit → Geräte – geht auch abgemeldet */
export async function geraetVergessenAktion(): Promise<void> {
  await geraetVergessen();
}
