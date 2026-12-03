import Link from "next/link";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { FUNKTIONEN, type Funktion } from "@/lib/plaene-katalog";

/**
 * Etappe 3: Hülle um einen Bereich, der zu Plus gehört. Erlaubt → der Bereich ganz normal. Nicht erlaubt → statt einer
 * Fehlermeldung eine Vorschau (ausgegraut, unscharf, nicht klickbar und für Screenreader ausgeblendet) und darüber eine
 * Karte „Das kann Plus“ mit „Mehr zu Plus“ (→ Konto → Mitgliedschaft) und „Code einlösen“ (→ Konto → Schule & Klassen, ein Feld für alle Codes). Gesperrt wird zusätzlich immer am Server (lib/plaene.ts).
 * Ohne Server-Code: geht in Server- und Browser-Komponenten.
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
  return (
    <div className="plus-karte" role="group" aria-label={`${f.name} – Das kann Plus`}>
      <div className="plus-karte-kopf">
        <PlusAbzeichen titel={titel} />
        {schliessen && (
          <button type="button" className="rund" onClick={schliessen} aria-label="Schließen">
            ✕
          </button>
        )}
      </div>
      <b className="plus-karte-name">{f.name}</b>
      <p className="leise klein">{f.text}</p>
      <p className="plus-karte-satz">Das kann Plus</p>
      <span className="reihe" style={{ gap: 8 }}>
        <Link href="/konto/plan" className="knopf klein">
          Mehr zu Plus
        </Link>
        <Link href="/konto/schule#code" className="knopf geist klein">
          Code einlösen
        </Link>
      </span>
    </div>
  );
}

/** Kleine Zeile statt eines gesperrten Knopfs (wo eine ganze Sperr-Karte zu groß wäre) */
export function PlusHinweis({ funktion, titel, text }: { funktion: Funktion; titel?: string; text?: string }) {
  return (
    <span className="plus-hinweis" data-plus-sperre={funktion}>
      <PlusAbzeichen titel={titel} /> <b>{text ?? FUNKTIONEN[funktion].name}</b>: Das kann Plus · <Link href="/konto/plan">Mehr zu Plus</Link>
    </span>
  );
}
