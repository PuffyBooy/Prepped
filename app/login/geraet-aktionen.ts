"use server";
/** Etappe 8 · „Dieses Gerät merkt sich mich“ (lib/geraet-merken.ts): nach dem Anmelden setzen, „Nicht du?“ / Abmelden löschen */
import { geraetMerken, geraetVergessen } from "@/lib/geraet-merken";
import { nutzerLesen } from "@/lib/session";

/** Nach erfolgreichem Anmelden (app/login/LoginFormular.tsx): nur für die angemeldete Person selbst */
export async function geraetMerkenAktion(): Promise<void> {
  const ich = await nutzerLesen().catch(() => null);
  if (!ich || ich.demo || ich.ansichtVon) return;
  await geraetMerken(ich.id);
}

/** „Nicht du?“, „Auf diesem Gerät vergessen“ (Abmelden), Konto → Sicherheit → Geräte – geht auch abgemeldet */
export async function geraetVergessenAktion(): Promise<void> {
  await geraetVergessen();
}
