import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { nutzerLesen } from "@/lib/session";

export const metadata: Metadata = { title: "Anmelden" };

type Props = { searchParams: Promise<{ passwort?: string }> };

export default async function LoginSeite({ searchParams }: Props) {
  const { passwort } = await searchParams;
  if (await nutzerLesen()) redirect("/");
  return (
    <AuthRahmen titel="Anmelden" unter="Schön, dass du da bist.">
      <LoginFormular meldung={passwort === "neu" ? "Dein neues Passwort ist gespeichert. Melde dich jetzt damit an." : undefined} />
    </AuthRahmen>
  );
}
