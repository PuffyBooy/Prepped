import type { Metadata } from "next";
import Link from "next/link";
import { qrSvg } from "@/lib/einladungen";
import { KI_ATTR, kiMeta } from "@/lib/ki-kennzeichnung";
import { raumVollSicht } from "@/lib/lernraum-spiel";
import { codeAnzeige, codeNormalisieren } from "@/lib/lernraum-teile";
import { seitenUrl } from "@/lib/mail";
import { schalterAn } from "@/lib/schalter";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { fachStil } from "@/lib/stile/faecher";
import { TEXTE } from "../texte";
import Raum from "./Raum";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = codeNormalisieren((await params).code);
  const t = TEXTE[await spracheAktuell()];
  // Aufgaben im Raum kommen von der KI (AI Act Art. 50, lib/ki-kennzeichnung.ts)
  return { title: code ? `${t.raum} ${codeAnzeige(code)}` : t.karteTitel, robots: { index: false }, ...kiMeta(true) };
}

/**
 * Lernraum /r/<code> („Gemeinsam lernen“, lib/lernraum.ts). Ohne Login: nutzerPflicht schickt zum Login und danach
 * wieder hierher. Wer noch nicht drin ist, sieht nur „Anklopfen“ und den Vornamen des Erstellers.
 */
export default async function RaumSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  const code = codeNormalisieren((await params).code);
  const sicht = code ? await raumVollSicht(ich, code) : null;
  if (!code || !sicht) {
    return (
      <main className="seite">
        <div className="panel stapel" data-test="raum-nicht-da">
          <h1>{t.karteTitel}</h1>
          <p className="meldung fehler">{t.nichtDa}</p>
          <Link href="/faecher" className="knopf hell" style={{ justifySelf: "start" }}>
            {t.zumThema}
          </Link>
        </div>
      </main>
    );
  }
  const link = await seitenUrl(`/r/${code}`);
  const qr = await qrSvg(link);
  return (
    <main className="seite seite-breit gl-raum fach-farbe" style={fachStil(sicht.thema.fach)} {...KI_ATTR}>
      <Raum start={sicht} link={link} qr={qr} melden={!ich.ansichtVon && (await schalterAn("melden", ich))} />
    </main>
  );
}
