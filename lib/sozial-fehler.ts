// Etappe 9 · Fehler nach Google/Apple (Better Auth hängt ?error=… an /login) – ohne Server-Code, überall nutzbar.

/** Fehler nach der Rückkehr von Google/Apple (?error=… von Better Auth) in einen Satz übersetzen */
export function sozialFehlerText(code: string | undefined | null): string | null {
  if (!code) return null;
  const c = code.toLowerCase();
  if (c === "nur_mit_code") return "Neue Konten gehen gerade nur mit einem Code von deiner Lehrkraft oder Schule. Registrier dich damit – Google kannst du danach im Konto unter Sicherheit verbinden.";
  if (c.includes("account_not_linked") || c.includes("account not linked"))
    return "Es gibt schon ein Konto mit dieser Mail-Adresse. Melde dich zuerst wie gewohnt an und verbinde Google dann im Konto unter „Anmeldung & Sicherheit“.";
  if (c.includes("banned")) return "Dein Account ist gesperrt. Wende dich an den Admin.";
  if (c.includes("email_not_found")) return "Der Anbieter hat uns keine E-Mail-Adresse geschickt. Bitte melde dich anders an.";
  if (c.includes("access_denied")) return "Abgebrochen. Du kannst es jederzeit nochmal versuchen.";
  return "Anmelden über den Anbieter hat nicht geklappt. Bitte versuch es nochmal oder melde dich anders an.";
}
