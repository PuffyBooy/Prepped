import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { elternAnzeige, kiSperreStreng } from "@/lib/eltern";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "@/components/ki-zustimmen-texte";
import KiHinweis from "./KiHinweis";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta, robots: { index: false } };
}

/** Nur Rücksprünge innerhalb von Prepped (kein „//andere-seite“, keine fremde Adresse) */
function zurueckPfad(roh: string | undefined): string {
  const z = String(roh ?? "");
  return z.startsWith("/") && !z.startsWith("//") && !z.startsWith("/\\") && z.length <= 500 ? z : "/";
}

/**
 * „Jetzt zustimmen“ neben Meldungen wie „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu“ (components/KiZustimmen.tsx
 * KiZustimmenLink): der kurze KI-Hinweis, nach dem Zustimmen zurück zu ?zurueck=… Dieselbe Einwilligung wie im Tutor.
 * Ohne „mindestens 14“ bzw. Eltern-OK (lib/eltern.ts kiSperreStreng) statt des Hinweises der Weg über Alter und Eltern.
 */
export default async function KiHinweisSeite({ searchParams }: { searchParams: Promise<{ zurueck?: string }> }) {
  const ich = await nutzerPflicht();
  const zurueck = zurueckPfad((await searchParams).zurueck);
  const [einwilligung, sperre] = await Promise.all([kiEinwilligungLesen(ich.id), kiSperreStreng(ich)]);
  if (einwilligung.erteilt && !sperre) redirect(zurueck);
  return (
    <main className="seite" style={{ maxWidth: 640 }}>
      <KiHinweis zurueck={zurueck} sperre={sperre?.text ?? null} eltern={sperre ? await elternAnzeige(ich.id) : null} />
    </main>
  );
}
