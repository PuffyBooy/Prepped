import type { Metadata } from "next";
import Link from "next/link";
import { rolleIn } from "@/lib/gruppen";
import { klasseZuCode } from "@/lib/klassen";
import { gruppenPfad } from "@/lib/kurz-id";
import { nutzerPflicht } from "@/lib/session";
import { CodeEinloesen } from "../Teile";

export const metadata: Metadata = { title: "Code einlösen", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ code?: string }> };

/**
 * Beitreten per Code oder Link (/gruppen/beitreten?code=ABCD-EFGH). Der Link tritt NICHT von selbst bei – man bestätigt
 * mit einem Klick (sonst könnte eine fremde Seite jemanden unbemerkt in eine Gruppe stecken). Wer nicht angemeldet ist,
 * meldet sich zuerst an und landet dann wieder hier.
 */
export default async function BeitretenSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const code = String((await searchParams).code ?? "").slice(0, 30);
  const k = code ? await klasseZuCode(code) : null;
  const schonDrin = k ? Boolean(await rolleIn(k.id, ich.id)) : false;
  const wohin = k ? `${k.art === "gruppe" ? "der Gruppe" : "der Klasse"} ${k.name}` : "";

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/gruppen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Gruppen
        </Link>
        <h1>{k ? `${k.name} beitreten` : "Code einlösen"}</h1>
        {code && !k && <p className="meldung fehler">Dieser Code passt zu keiner Gruppe. Vielleicht ist es ein Einladungscode – probier ihn unten.</p>}
      </header>
      {schonDrin && k ? (
        <section className="panel stapel">
          <p>Du bist schon in {wohin}.</p>
          <Link href={gruppenPfad(k)} className="knopf" style={{ justifySelf: "start" }}>
            Zur {k.art === "gruppe" ? "Gruppe" : "Klasse"}
          </Link>
        </section>
      ) : (
        <CodeEinloesen code={code} titel={k ? `Du trittst ${wohin} bei` : "Code einlösen"} />
      )}
    </main>
  );
}
