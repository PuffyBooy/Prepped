import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { fachLesen } from "@/lib/inhalte";
import { fachAusPfad, scAdresse, scLoginAdresse } from "@/lib/sacre-coeur";
import { nutzerLesen } from "@/lib/session";
import { sichererPfad } from "@/lib/weiter";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Anmelden", robots: { index: false, follow: true } };

type Props = { searchParams: Promise<{ passwort?: string; weiter?: string }> };

export default async function LoginSeite({ searchParams }: Props) {
  const { passwort, weiter } = await searchParams;
  const ziel = sichererPfad(weiter);
  if (await nutzerLesen()) redirect(ziel ?? "/");
  // Altlast vom Umzug (lib/sacre-coeur.ts): Lesezeichen auf Stoff von Sacré Coeur (/<fach>/<thema>…), den es hier
  // nicht gibt → mit gleichem Pfad dorthin, statt hier nach einem Login zu fragen, das es nicht gibt
  const fach = ziel ? fachAusPfad(ziel) : null;
  if (ziel && fach && scAdresse(ziel) && !(await fachLesen(fach))) redirect(scAdresse(ziel)!);
  return (
    <AuthRahmen titel="Anmelden" unter="Schön, dass du da bist.">
      <LoginFormular
        meldung={passwort === "neu" ? "Dein neues Passwort ist gespeichert. Melde dich jetzt damit an." : ziel ? "Melde dich an – danach geht es direkt weiter." : undefined}
        weiter={ziel}
        sacreCoeur={scLoginAdresse()}
      />
    </AuthRahmen>
  );
}
