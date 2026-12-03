import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { fachLesen } from "@/lib/inhalte";
import { fachAusPfad, scAdresse, scLoginAdresse } from "@/lib/sacre-coeur";
import { istOffiziell, schuleZuSlug } from "@/lib/schulen";
import { nutzerLesen } from "@/lib/session";
import { sichererPfad } from "@/lib/weiter";
import { geraetLesen } from "@/lib/geraet-merken";
import SozialKnoepfe from "@/components/SozialKnoepfe";
import { sozialFehlerText } from "@/lib/sozial-fehler";
import { sozialSichtbar } from "@/lib/sozial-login";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Anmelden", robots: { index: false, follow: true } };

type Props = { searchParams: Promise<{ passwort?: string; weiter?: string; schule?: string; error?: string }> };

export default async function LoginSeite({ searchParams }: Props) {
  const { passwort, weiter, schule: slug, error } = await searchParams;
  const ziel = sichererPfad(weiter);
  if (await nutzerLesen()) redirect(ziel ?? "/");
  // Altlast vom Umzug (lib/sacre-coeur.ts): Lesezeichen auf Stoff von Sacré Coeur (/<fach>/<thema>…), den es hier
  // nicht gibt → mit gleichem Pfad dorthin, statt hier nach einem Login zu fragen, das es nicht gibt
  const fach = ziel ? fachAusPfad(ziel) : null;
  if (ziel && fach && scAdresse(ziel) && !(await fachLesen(fach))) redirect(scAdresse(ziel)!);
  // Über die Seite einer offiziellen Schule (/login?schule=<slug>): Logo, Name und Farbe der Schule
  const s = slug && /^[a-z0-9-]{1,120}$/.test(slug) ? await schuleZuSlug(slug) : null;
  const schule = s && istOffiziell(s) ? { name: s.name, slug: s.slug, logo: s.logo, akzentfarbe: s.akzentfarbe } : null;
  // Etappe 9: „Mit Google weiter“ nur mit Zugangsdaten und Schalter (lib/sozial-login.ts); Fehler nach der Rückkehr
  const anbieter = await sozialSichtbar();
  const sozialFehler = sozialFehlerText(typeof error === "string" ? error.slice(0, 80) : null);
  return (
    <AuthRahmen
      schule={schule}
      liste={schule ? [{ text: "Hausübung", stand: "ja" }, { text: "Vokabeln", stand: "ja" }, { text: "Schularbeit" }] : undefined}
    >
      <LoginFormular
        meldung={passwort === "neu" ? "Dein neues Passwort ist gespeichert. Melde dich jetzt damit an." : ziel ? "Melde dich an – danach geht es direkt weiter." : undefined}
        weiter={ziel}
        sacreCoeur={schule ? null : scLoginAdresse()}
        schule={schule ? { name: schule.name, slug: schule.slug } : null}
        gemerkt={await geraetLesen()}
        oben={
          <>
            {sozialFehler && (
              <p className="meldung fehler" role="alert" id="sozial-fehler">
                {sozialFehler}
              </p>
            )}
            <SozialKnoepfe anbieter={anbieter} weiter={ziel} />
          </>
        }
      />
    </AuthRahmen>
  );
}
