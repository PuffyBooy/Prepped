import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { protokollieren } from "@/lib/protokoll";
import { fremderBestaetigungsLink, zuSacreCoeurWennAn } from "@/lib/sacre-coeur-abfrage";

export const metadata: Metadata = { title: "E-Mail bestätigen", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ token?: string }> };

/** Ziel des Links aus der Bestätigungs- bzw. Willkommens-Mail. */
export default async function EmailBestaetigenSeite({ searchParams }: Props) {
  const { token = "" } = await searchParams;
  let ok = false;
  if (token) {
    try {
      const r = await auth.api.verifyEmail({ query: { token } });
      ok = Boolean(r);
      const u = (r as { user?: { id: string; username?: string | null; name: string } } | null)?.user;
      if (u) await protokollieren("info", "konten", `${u.username || u.name} hat die E-Mail-Adresse bestätigt`, { id: u.id, name: u.username || u.name });
    } catch {
      ok = false;
    }
    // Link von Sacré Coeur (vor dem Umzug verschickt)? → dort bestätigen
    if (!ok && fremderBestaetigungsLink(token)) await zuSacreCoeurWennAn();
  }
  return (
    <main className="zentriert">
      <div className="karte-schmal stapel">
        <span className="tag">E-Mail</span>
        <h1>{ok ? "Bestätigt ✓" : "Link ungültig"}</h1>
        <p className="leise">
          {ok
            ? "Danke! Deine E-Mail-Adresse ist bestätigt. Ein vergessenes Passwort kannst du jetzt selbst zurücksetzen."
            : "Der Link ist abgelaufen oder wurde schon benutzt. Unter „Mein Konto“ kannst du eine neue Bestätigungs-Mail anfordern."}
        </p>
        <Link href="/" className="knopf" style={{ justifySelf: "start" }}>
          Weiter zu Prepped
        </Link>
      </div>
    </main>
  );
}
