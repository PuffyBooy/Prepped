/**
 * Was die verfeinerte Lernseite (Etappe 1b) über ihre Umgebung wissen muss: Fach (mit Fachpunkt-Farbe),
 * Reiter (Stoff · Lernkarten · Übungen · Probetest), die nächste Prüfung mit diesem Thema und der Name für den Prüfungskopf.
 * Wird von der Bereich-Seite (React) und von der Inhalts-Route (JSON für die Seiten im iframe) benutzt.
 */
import "server-only";
import type { Bereich, Fach, Thema } from "@/lib/inhalte";
import { pruefungenLesen } from "@/lib/pruefungen";
import { heuteInWien } from "@/lib/zeit";
import { fachFarbe, type FachFarbe } from "@/lib/stile/faecher";

export type SeitenArt = "stoff" | "lernkarten" | "uebungen" | "probetest" | "andere";

export type SeitenReiter = {
  slug: string;
  titel: string;
  art: SeitenArt;
  href: string;
  aktiv: boolean;
};

export type SeitenInfo = {
  fach: { slug: string; name: string; farbe: FachFarbe };
  thema: { slug: string; titel: string; href: string };
  bereich: { id: string; slug: string; titel: string; art: SeitenArt };
  reiter: SeitenReiter[];
  pruefung: { titel: string; art: string; tage: number } | null;
  /** Kurzname für den Prüfungskopf, z. B. „Lena M.“ (leer, wenn unbekannt) */
  name: string;
};

const KURZ: Record<Exclude<SeitenArt, "andere">, string> = {
  stoff: "Stoff",
  lernkarten: "Lernkarten",
  uebungen: "Übungen",
  probetest: "Probetest",
};

/** Art eines Bereichs nach seinem Ordnernamen (stoff, lernkarten, uebungen, probetest; sonst „andere“) */
export function seitenArt(slug: string): SeitenArt {
  if (slug === "stoff" || slug.startsWith("stoff-") || slug === "kompletter-stoff") return "stoff";
  if (slug === "lernkarten" || slug === "vokabeln") return "lernkarten";
  if (slug === "uebungen" || slug.startsWith("uebungen-")) return "uebungen";
  if (slug === "probetest" || slug.startsWith("probetest-")) return "probetest";
  return "andere";
}

function reiterTitel(b: Bereich): string {
  const art = seitenArt(b.slug);
  return art === "andere" || b.slug === "vokabeln" ? b.titel : KURZ[art];
}

function tageBis(datum: string): number {
  const heute = new Date(heuteInWien() + "T00:00:00Z").getTime();
  return Math.round((new Date(datum + "T00:00:00Z").getTime() - heute) / 86_400_000);
}

export async function seitenInfo(
  fach: Fach,
  thema: Thema,
  bereich: Bereich,
  nutzer: { vorname?: string; nachname?: string; name?: string },
  optionen: Parameters<typeof pruefungenLesen>[0] = {},
): Promise<SeitenInfo> {
  const pruefungen = await pruefungenLesen(optionen).catch(() => []);
  const heute = heuteInWien();
  const naechste = pruefungen.filter((p) => p.datum >= heute && p.themen.some((t) => t.id === thema.id)).sort((a, b) => a.datum.localeCompare(b.datum))[0];
  const vor = (nutzer.vorname ?? "").trim();
  const nach = (nutzer.nachname ?? "").trim();
  const name = vor ? `${vor}${nach ? ` ${nach[0]}.` : ""}` : (nutzer.name ?? "").trim();
  return {
    fach: { slug: fach.slug, name: fach.name, farbe: fachFarbe(fach.slug) },
    thema: {
      slug: thema.slug,
      titel: thema.titel,
      href: `/${fach.slug}/${thema.slug}`,
    },
    bereich: {
      id: bereich.id,
      slug: bereich.slug,
      titel: bereich.titel,
      art: seitenArt(bereich.slug),
    },
    reiter: thema.bereiche.map((b) => ({
      slug: b.slug,
      titel: reiterTitel(b),
      art: seitenArt(b.slug),
      href: `/${fach.slug}/${thema.slug}/${b.slug}`,
      aktiv: b.slug === bereich.slug,
    })),
    pruefung: naechste
      ? {
          titel: naechste.titel,
          art: naechste.art,
          tage: tageBis(naechste.datum),
        }
      : null,
    name,
  };
}
