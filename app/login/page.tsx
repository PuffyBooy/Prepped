import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { fachLesen } from "@/lib/inhalte";
import { fachAusPfad, scAdresse, scLoginAdresse } from "@/lib/sacre-coeur";
import { installationsSchule, istOffiziell, schuleZuSlug } from "@/lib/schulen";
import { istSchulInstallation } from "@/lib/schul-installation";
import { basisDomain } from "@/lib/login-cookie";
import { basisUrl } from "@/lib/suchmaschinen";
import { nutzerLesen } from "@/lib/session";
import { sichererPfad } from "@/lib/weiter";
import { geraetLesen } from "@/lib/geraet-merken";
import SozialKnoepfe from "@/components/SozialKnoepfe";
import { sozialFehlerText } from "@/lib/sozial-fehler";
import { sozialSichtbar } from "@/lib/sozial-login";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Anmelden", robots: { index: false, follow: true } };

type Props = { searchParams: Promise<{ passwort?: string; weiter?: string; schule?: string; error?: string; name?: string | string[] }> };

/**
 * ?name=… füllt den Benutzernamen vor – so schickt prepped.at Personen in eine Schul-Installation, deren Konto es nur
 * dort gibt (app/api/intern/konto-da). Nur der Feldwert (React setzt ihn als Text, nie als HTML), höchstens
 * 200 Zeichen, ohne Steuerzeichen. Ein Passwort kommt nie über die Adresse.
 */
function nameAusAdresse(roh: string | string[] | undefined) {
  const name = (Array.isArray(roh) ? roh[0] : roh) ?? "";
  return name.replace(/[\u0000-\u001f\u007f]/g, "").trim().toLowerCase().slice(0, 200);
}

/** Schul-Installation: Login von Prepped auf der Basis-Domain (für „Nicht an dieser Schule?“), oder null */
function preppedLogin(): string | null {
  const basis = basisDomain();
  return basis && basis !== basisUrl().hostname ? `https://${basis}/login` : null;
}

export default async function LoginSeite({ searchParams }: Props) {
  const { passwort, weiter, schule: slug, error, name: nameRoh } = await searchParams;
  const vorName = nameAusAdresse(nameRoh);
  const ziel = sichererPfad(weiter);
  if (await nutzerLesen()) redirect(ziel ?? "/");
  // Altlast vom Umzug (lib/sacre-coeur.ts): Lesezeichen auf Stoff von Sacré Coeur (/<fach>/<thema>…), den es hier
  // nicht gibt → mit gleichem Pfad dorthin, statt hier nach einem Login zu fragen, das es nicht gibt
  const fach = ziel ? fachAusPfad(ziel) : null;
  if (ziel && fach && scAdresse(ziel) && !(await fachLesen(fach))) redirect(scAdresse(ziel)!);
  // Über die Seite einer offiziellen Schule (/login?schule=<slug>): Logo, Name und Farbe der Schule
  // In einer Schul-Installation (lib/schul-installation.ts) immer die Schule der Installation
  const eigene = istSchulInstallation();
  const inst = eigene ? await installationsSchule() : null;
  const s = inst ?? (slug && /^[a-z0-9-]{1,120}$/.test(slug) ? await schuleZuSlug(slug) : null);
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
        meldung={
          passwort === "neu"
            ? "Dein neues Passwort ist gespeichert. Melde dich jetzt damit an."
            : vorName
              ? `Dein Konto ist hier${inst ? ` bei ${inst.name}` : ""}. Melde dich mit deinem Passwort an.`
              : ziel
                ? "Melde dich an – danach geht es direkt weiter."
                : undefined
        }
        weiter={ziel}
        name={vorName}
        sacreCoeur={schule ? null : scLoginAdresse()}
        schule={schule ? { name: schule.name, slug: schule.slug } : null}
        andereAnmeldung={eigene ? preppedLogin() : "/login"}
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
