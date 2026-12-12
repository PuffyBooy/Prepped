import Link from "next/link";
import { KONTO_BEREICHE } from "@/lib/konto-bereiche";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

/** Kopf einer Bereichsseite: am Handy „‹ Konto“ zurück, dann Titel und ein Satz dazu */
export default async function BereichKopf({ slug }: { slug: string }) {
  const t = TEXTE[await spracheAktuell()];
  const b = { ...KONTO_BEREICHE.find((x) => x.slug === slug)!, ...t.bereiche[slug] };
  return (
    <header className="konto-kopf">
      <Link href="/konto" className="konto-zurueck">
        {t.kopf.zurueck}
      </Link>
      <span className="konto-eyebrow">{t.kopf.eyebrow} · {b.titel}</span>
      <h1>
        {b.titel.includes(" ") ? b.titel.slice(0, b.titel.lastIndexOf(" ") + 1) : ""}
        <span className="mark">{b.titel.includes(" ") ? b.titel.slice(b.titel.lastIndexOf(" ") + 1) : b.titel}</span>
      </h1>
      <p className="leise">{b.text}</p>
    </header>
  );
}

/** Hinweis beim „Als Nutzer ansehen“: alles nur lesen */
export async function NurAnsehenHinweis({ benutzername }: { benutzername: string }) {
  const t = TEXTE[await spracheAktuell()];
  return (
    <p className="konto-hinweis" role="note">
      <b>{t.kopf.nurAnsehen(benutzername)}</b>
      {t.kopf.nurAnsehenText}
    </p>
  );
}
