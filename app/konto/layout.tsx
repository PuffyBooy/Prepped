import "./konto.css";
import KontoMenue from "./KontoMenue";
import AnkerWeiche from "./AnkerWeiche";
import { bildFarbeVon, kontoAvatar, kontoCheck, kontoNutzer } from "./konto-daten";
import { cookies } from "next/headers";
import { GERAET_COOKIE } from "@/lib/geraet-merken";
import { BILD_FARBEN, initialen } from "@/lib/konto-bereiche";

/**
 * Konto neu: Rahmen für /konto und die 7 Bereiche. Am Computer Menü links, am Handy nur auf der Übersicht
 * (als Liste), in den Bereichen dann „‹ Konto“ zurück.
 */
export default async function KontoLayout({ children }: { children: React.ReactNode }) {
  const nutzer = await kontoNutzer();
  const [farbe, check, avatar] = await Promise.all([bildFarbeVon(nutzer.id), kontoCheck(nutzer), kontoAvatar(nutzer)]);
  const offen = [...new Set(check.filter((p) => !p.erledigt).map((p) => p.bereich))];
  const f = BILD_FARBEN[farbe];
  return (
    <main className="konto-rahmen">
      <AnkerWeiche />
      <KontoMenue
        name={[nutzer.vorname, nutzer.nachname].filter(Boolean).join(" ") || nutzer.benutzername}
        unter={`@${nutzer.benutzername} · #${nutzer.nummer}`}
        bild={{ text: initialen(nutzer), farbe: f.farbe, schrift: f.text }}
        avatar={avatar.avatar}
        offen={offen}
        gemerkt={(await cookies()).has(GERAET_COOKIE)}
      />
      <div className="konto-inhalt">{children}</div>
    </main>
  );
}
