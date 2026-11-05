import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ThemenRahmen from "@/components/ThemenRahmen";
import Tutor from "@/components/Tutor";
import { tageslimitLesen } from "@/lib/einstellungen";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { fragenHeute, tutorEinstellungen } from "@/lib/tutor";

type Props = { params: Promise<{ fach: string; thema: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fach, thema } = await params;
  const t = await themaLesen(fach, thema, { auchUnsichtbare: true });
  return { title: t?.titel ?? "Thema" };
}

/**
 * Eine Themen-Seite: oben die Leiste mit Fach und Zurück-Knopf,
 * darunter die HTML-Datei des Themas, rechts unten der KI-Tutor.
 */
export default async function ThemaSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const { fach: fachSlug, thema: themaSlug } = await params;
  const fach = await fachLesen(fachSlug);
  const thema = fach ? await themaLesen(fach.slug, themaSlug, { auchUnsichtbare: nutzer.rolle === "admin" }) : null;
  if (!fach || !thema) notFound();

  const [limit, gestellt] = await Promise.all([tageslimitLesen(), fragenHeute(nutzer.id)]);

  return (
    <main className="thema-layout">
      <div className="thema-leiste">
        <Link href={`/${fach.slug}`} className="knopf geist klein zurueck" aria-label={`Zurück zu ${fach.name}`}>
          ← {fach.name}
        </Link>
        <div className="titel">
          <b>{thema.titel}</b>
          <span>
            {fach.name}
            {!thema.sichtbar && " · unsichtbar (nur Admin)"}
          </span>
        </div>
      </div>
      <ThemenRahmen src={`/api/inhalt/${fach.slug}/${thema.slug}/index.html`} titel={thema.titel} />
      <Tutor
        themaId={thema.id}
        themaTitel={thema.titel}
        uebrigStart={Math.max(0, limit - gestellt)}
        limit={limit}
        eingerichtet={tutorEinstellungen.apiKeyVorhanden}
      />
    </main>
  );
}
