import type { Metadata } from "next";
import Link from "next/link";
import { rolleIn } from "@/lib/gruppen";
import { klasseZuCode } from "@/lib/klassen";
import { gruppenPfad } from "@/lib/kurz-id";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { CodeEinloesen } from "../Teile";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].code.meta, robots: { index: false, follow: false } };
}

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
  const tx = TEXTE[await spracheAktuell()];
  const t = tx.code;
  const wohin = k ? t.wohin(k.art === "gruppe", k.name) : "";

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/gruppen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {tx.zurueckGruppen}
        </Link>
        <h1>{k ? t.nameBeitreten(k.name) : t.titel}</h1>
        {code && !k && <p className="meldung fehler">{t.passtNicht}</p>}
      </header>
      {schonDrin && k ? (
        <section className="panel stapel">
          <p>{t.schonDrin(wohin)}</p>
          <Link href={gruppenPfad(k)} className="knopf" style={{ justifySelf: "start" }}>
            {t.zur(k.art === "gruppe")}
          </Link>
        </section>
      ) : (
        <CodeEinloesen code={code} titel={k ? t.duTrittst(wohin) : t.titel} />
      )}
    </main>
  );
}
