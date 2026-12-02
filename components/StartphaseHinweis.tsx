import "server-only";
import Link from "next/link";
import { gruenderBis, planVon, startphaseStand } from "@/lib/plaene";
import { datumDeutsch, startphaseText } from "@/lib/plaene-katalog";

type Person = { id: string; rolle: string };

/**
 * Etappe 3: Banner oben auf jeder Seite, wenn die Startphase bald endet (Vorlauf im Admin unter Pläne). Nur für Personen,
 * die Plus gerade nur wegen der Startphase haben (nicht Admin, nicht wer einen Plan über das Ende hinaus hat).
 * Steht neben dem Banner vom Admin (lib/banner.ts), ändert ihn nicht.
 */
export async function StartphaseBanner({ ich }: { ich: Person | null }) {
  if (!ich || ich.rolle === "admin") return null;
  const sp = await startphaseStand();
  if (!sp.vorankuendigung) return null;
  const stand = await planVon(ich);
  if (stand.quelle !== "startphase") return null;
  const g = stand.gruender ? gruenderBis(sp) : null;
  return (
    <div className="banner-leiste startphase" role="note" data-startphase-banner="">
      Die Startphase endet am {datumDeutsch(sp.bis)} – danach brauchst du für Plus-Funktionen einen Code.{" "}
      {g ? <>Gründer-Vorteil: Weil du von Anfang an dabei bist, hast du Plus noch bis {datumDeutsch(g)}. </> : null}
      <Link href="/konto/plan">Mehr zu deinem Plan</Link>
    </div>
  );
}

/** Kleiner Hinweis „Startphase: Plus gratis bis …“ (Startseite), nur solange die Startphase läuft und man Plus nur durch sie hat */
export async function StartphaseHinweis({ ich }: { ich: Person }) {
  if (ich.rolle === "admin") return null;
  const sp = await startphaseStand();
  if (!sp.aktiv) return null;
  const stand = await planVon(ich);
  if (stand.quelle !== "startphase") return null;
  return (
    <Link href="/konto/plan" className="startphase-hinweis" data-startphase-hinweis="">
      <span className="haken-box" aria-hidden />
      {startphaseText(sp.bis)}
    </Link>
  );
}
