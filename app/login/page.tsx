import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { nutzerLesen } from "@/lib/session";
import { sichererPfad } from "@/lib/weiter";

export const metadata: Metadata = { title: "Anmelden" };

type Props = { searchParams: Promise<{ passwort?: string; weiter?: string; name?: string | string[] }> };

/**
 * ?name=… füllt den Benutzernamen vor – so schickt das neue Prepped (prepped.at) Personen hierher, deren Konto es nur
 * bei uns gibt (app/api/intern/konto-da). Nur der Feldwert (React setzt ihn als Text, nie als HTML), höchstens
 * 200 Zeichen, ohne Steuerzeichen. Ein Passwort kommt nie über die Adresse.
 */
function nameAusAdresse(roh: string | string[] | undefined) {
  const name = (Array.isArray(roh) ? roh[0] : roh) ?? "";
  return name.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
}

export default async function LoginSeite({ searchParams }: Props) {
  const { passwort, weiter, name: nameRoh } = await searchParams;
  const name = nameAusAdresse(nameRoh);
  const ziel = sichererPfad(weiter);
  if (await nutzerLesen()) redirect(ziel ?? "/");
  return (
    <AuthRahmen titel="Anmelden" unter="Schön, dass du da bist.">
      <LoginFormular
        meldung={
          passwort === "neu"
            ? "Dein neues Passwort ist gespeichert. Melde dich jetzt damit an."
            : name
              ? "Dein Konto ist hier bei Sacré Coeur. Melde dich mit deinem Passwort an."
              : ziel
                ? "Melde dich an – danach geht es direkt weiter."
                : undefined
        }
        weiter={ziel}
        name={name}
      />
    </AuthRahmen>
  );
}
