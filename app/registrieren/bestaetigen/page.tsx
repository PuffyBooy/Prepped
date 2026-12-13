import type { Metadata } from "next";
import { redirect } from "next/navigation";
import BestaetigenFormular from "./BestaetigenFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { CODE_MINUTEN } from "@/lib/passwort";
import { nutzerPflicht } from "@/lib/session";
import { sichererPfad } from "@/lib/weiter";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].bestaetigenMeta, robots: { index: false, follow: false } };
}

type Props = { searchParams: Promise<{ weiter?: string }> };

/** Registrieren, Schritt 3: die E-Mail-Adresse mit dem Code aus der Willkommens-Mail bestätigen (oder später). */
export default async function BestaetigenSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const weiter = sichererPfad((await searchParams).weiter) ?? "/";
  // schon bestätigt oder nur eine Platzhalter-Adresse (email = null): nichts zu tun
  if (!ich.email || ich.emailBestaetigt) redirect(weiter);
  const t = TEXTE[await spracheAktuell()];
  return (
    <AuthRahmen
      titel={t.bestaetigenTitel}
      unter={t.codeGeschickt}
      liste={[{ text: t.liste[0], stand: "ja" }, { text: t.liste[1], stand: "ja" }, { text: t.liste[2], stand: "jetzt" }]}
      handy={t.schritt3Handy}
      fuss={t.fastGeschafft}
      vorTitel={
        <div className="auth-schritte" aria-label={t.schrittVon(3)}>
          <span>{t.schritt(3)}</span>
          <i className="an" />
          <i className="an" />
          <i className="an" />
        </div>
      }
    >
      <BestaetigenFormular email={ich.email} weiter={weiter} minuten={CODE_MINUTEN} rolle={ich.rolle} />
    </AuthRahmen>
  );
}
