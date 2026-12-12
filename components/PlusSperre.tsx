"use client";
import Link from "next/link";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { FUNKTIONEN, type Funktion } from "@/lib/plaene-katalog";

/**
 * Etappe 3: Hülle um einen Bereich, der zu Plus gehört. Erlaubt → der Bereich ganz normal. Nicht erlaubt → statt einer
 * Fehlermeldung eine Vorschau (ausgegraut, unscharf, nicht klickbar und für Screenreader ausgeblendet) und darüber eine
 * Karte „Das kann Plus“ mit „Mehr zu Plus“ (→ Konto → Mitgliedschaft) und „Code einlösen“ (→ Konto → Schule & Klassen, ein Feld für alle Codes). Gesperrt wird zusätzlich immer am Server (lib/plaene.ts).
 * Browser-Komponente (für die Sprache), geht trotzdem auch in Server-Komponenten (children bleiben Server-Teile).
 */
export default function PlusSperre({
  funktion,
  erlaubt,
  children,
  titel,
  abzeichen = false,
}: {
  funktion: Funktion;
  erlaubt: boolean;
  children: React.ReactNode;
  /** Tooltip am Abzeichen (z. B. startphaseText) */
  titel?: string;
  /** erlaubt: oben rechts trotzdem das Plus-Abzeichen zeigen */
  abzeichen?: boolean;
}) {
  if (erlaubt)
    return abzeichen ? (
      <div className="plus-frei">
        <span className="plus-frei-abzeichen">
          <PlusAbzeichen titel={titel} />
        </span>
        {children}
      </div>
    ) : (
      <>{children}</>
    );
  return (
    <div className="plus-sperre" data-plus-sperre={funktion}>
      <div className="plus-sperre-vorschau" inert aria-hidden="true">
        {children}
      </div>
      <PlusKarte funktion={funktion} titel={titel} />
    </div>
  );
}

/** Die Karte „Das kann Plus“ allein (auch im Tutor, wenn man auf eine gesperrte Kachel tippt) */
export function PlusKarte({ funktion, titel, schliessen }: { funktion: Funktion; titel?: string; schliessen?: () => void }) {
  const f = FUNKTIONEN[funktion];
  const t = TEXTE[useSprache()].plus;
  return (
    <div className="plus-karte" role="group" aria-label={t.kartenLabel(f.name)}>
      <div className="plus-karte-kopf">
        <PlusAbzeichen titel={titel} />
        {schliessen && (
          <button type="button" className="rund" onClick={schliessen} aria-label={t.schliessen}>
            ✕
          </button>
        )}
      </div>
      <b className="plus-karte-name">{f.name}</b>
      <p className="leise klein">{f.text}</p>
      <p className="plus-karte-satz">{t.kannPlus}</p>
      <span className="reihe" style={{ gap: 8 }}>
        <Link href="/konto/plan" className="knopf klein">
          {t.mehr}
        </Link>
        <Link href="/konto/schule#code" className="knopf geist klein">
          {t.code}
        </Link>
      </span>
    </div>
  );
}

/** Kleine Zeile statt eines gesperrten Knopfs (wo eine ganze Sperr-Karte zu groß wäre) */
export function PlusHinweis({ funktion, titel, text }: { funktion: Funktion; titel?: string; text?: string }) {
  const t = TEXTE[useSprache()].plus;
  return (
    <span className="plus-hinweis" data-plus-sperre={funktion}>
      <PlusAbzeichen titel={titel} /> <b>{text ?? FUNKTIONEN[funktion].name}</b>: {t.kannPlus} · <Link href="/konto/plan">{t.mehr}</Link>
    </span>
  );
}
