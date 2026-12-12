import "server-only";
import Link from "next/link";
import { gruenderBis, planVon, startphaseStand } from "@/lib/plaene";
import { datumDeutsch } from "@/lib/plaene-katalog";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { HINWEIS_TEXTE } from "@/components/hinweise-texte";

type Person = { id: string; rolle: string };

/** Datum wie lib/plaene-katalog.ts datumDeutsch (5.11.2026), auf Englisch „5 Nov 2026“ */
function datumIn(iso: string, sprache: Sprache) {
  if (sprache === "de") return datumDeutsch(iso);
  return new Date(iso.slice(0, 10) + "T12:00:00Z").toLocaleDateString(SPRACHEN[sprache].intl, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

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
  const sprache = await spracheAktuell();
  const t = HINWEIS_TEXTE[sprache].startphase;
  return (
    <div className="banner-leiste startphase" role="note" data-startphase-banner="">
      {t.endet(datumIn(sp.bis, sprache))}{" "}
      {g ? <>{t.gruender(datumIn(g, sprache))}</> : null}
      <Link href="/konto/plan">{t.mehr}</Link>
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
  const sprache = await spracheAktuell();
  return (
    <Link href="/konto/plan" className="startphase-hinweis" data-startphase-hinweis="">
      <span className="haken-box" aria-hidden />
      {HINWEIS_TEXTE[sprache].startphase.gratis(sp.bis ? datumIn(sp.bis, sprache) : null)}
    </Link>
  );
}
