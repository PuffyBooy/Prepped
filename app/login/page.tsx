import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { nutzerLesen } from "@/lib/session";
import { sichererPfad } from "@/lib/weiter";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Anmelden", robots: { index: false, follow: true } };

type Props = { searchParams: Promise<{ passwort?: string; weiter?: string }> };

export default async function LoginSeite({ searchParams }: Props) {
  const { passwort, weiter } = await searchParams;
  const ziel = sichererPfad(weiter);
  if (await nutzerLesen()) redirect(ziel ?? "/");
  return (
    <AuthRahmen titel="Anmelden" unter="Schön, dass du da bist.">
      <LoginFormular
        meldung={passwort === "neu" ? "Dein neues Passwort ist gespeichert. Melde dich jetzt damit an." : ziel ? "Melde dich an – danach geht es direkt weiter." : undefined}
        weiter={ziel}
      />
    </AuthRahmen>
  );
}
