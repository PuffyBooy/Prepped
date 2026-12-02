import Link from "next/link";
import { KONTO_BEREICHE } from "@/lib/konto-bereiche";

/** Kopf einer Bereichsseite: am Handy „‹ Konto“ zurück, dann Titel und ein Satz dazu */
export default function BereichKopf({ slug }: { slug: string }) {
  const b = KONTO_BEREICHE.find((x) => x.slug === slug)!;
  return (
    <header className="konto-kopf">
      <Link href="/konto" className="konto-zurueck">
        ‹ Konto
      </Link>
      <span className="konto-eyebrow">Mein Konto · {b.titel}</span>
      <h1>
        {b.titel.includes(" ") ? b.titel.slice(0, b.titel.lastIndexOf(" ") + 1) : ""}
        <span className="mark">{b.titel.includes(" ") ? b.titel.slice(b.titel.lastIndexOf(" ") + 1) : b.titel}</span>
      </h1>
      <p className="leise">{b.text}</p>
    </header>
  );
}

/** Hinweis beim „Als Nutzer ansehen“: alles nur lesen */
export function NurAnsehenHinweis({ benutzername }: { benutzername: string }) {
  return (
    <p className="konto-hinweis" role="note">
      <b>Du siehst das Konto von @{benutzername}.</b> Nur lesen: Sicherheit, Kalender und Codes sind ausgeblendet.
    </p>
  );
}
