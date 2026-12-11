import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { protokollieren } from "@/lib/protokoll";
import { fremderBestaetigungsLink, zuSacreCoeurWennAn } from "@/lib/sacre-coeur-abfrage";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: false } };
}

type Props = { searchParams: Promise<{ token?: string }> };

/** Ziel des Links aus der Bestätigungs- bzw. Willkommens-Mail. */
export default async function EmailBestaetigenSeite({ searchParams }: Props) {
  const { token = "" } = await searchParams;
  const t = TEXTE[await spracheAktuell()];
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
        <span className="tag">{t.tag}</span>
        <h1>{ok ? t.bestaetigt : t.ungueltig}</h1>
        <p className="leise">
          {ok
            ? t.okText
            : t.fehlerText}
        </p>
        <Link href="/" className="knopf" style={{ justifySelf: "start" }}>
          {t.weiter}
        </Link>
      </div>
    </main>
  );
}
