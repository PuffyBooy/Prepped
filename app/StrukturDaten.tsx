import { headers } from "next/headers";
import { antwortText, type Frage } from "@/lib/faq";
import { KONTAKT_MAIL } from "@/lib/kontakt";
import { SPRACHEN, type Sprachdatei, type Sprache } from "@/lib/sprache";
import { BESCHREIBUNG, PROFILE, basis } from "@/lib/suchmaschinen";

/** Texte der strukturierten Daten in der Sprache der Seite (lib/sprache.ts) */
const TEXTE: Sprachdatei<{ beschreibung: string; land: string; alternativName: string; app: string }> = {
  de: {
    beschreibung: BESCHREIBUNG,
    land: "Österreich",
    alternativName: "Prepped – Lernplattform für Schulen in Österreich",
    app: "Lernplattform für Schulen in Österreich, für Schularbeit, Test und Matura: Foto vom Stoff hochladen, Prepped macht daraus Lernseite, Lernkarten und Übungen. Dazu Checkliste, Probetest mit Note und ein KI-Tutor.",
  },
  en: {
    beschreibung: "Study platform for schools in Austria: study pages, flashcards, exercises, practice tests with a grade and an AI tutor. For class tests and the Matura.",
    land: "Austria",
    alternativName: "Prepped – study platform for schools in Austria",
    app: "Study platform for schools in Austria, for class tests (Schularbeit) and the Matura, the Austrian school-leaving exam: upload a photo of your material and Prepped turns it into a study page, flashcards and exercises. Plus a checklist, a practice test with a grade and an AI tutor.",
  },
};

/**
 * Strukturierte Daten (JSON-LD) für Suchmaschinen. Auf der Startseite (mitMarke): wer Prepped ist, die Website und die
 * Lernplattform; dazu überall, wo Fragen stehen, die FAQPage aus genau den Fragen der Seite (lib/faq.ts).
 */
export default async function StrukturDaten({
  fragen,
  pfad,
  mitMarke = false,
  sprache = "de",
}: {
  fragen: Frage[];
  /** Adresse der Seite in ihrer Sprache (z. B. /en/faq) */
  pfad: string;
  mitMarke?: boolean;
  sprache?: Sprache;
}) {
  const t = TEXTE[sprache];
  const inLanguage = SPRACHEN[sprache].hreflang;
  // Nonce dieser Anfrage aus der CSP (proxy.ts) – JSON-LD läuft nicht, aber so passt es zur Regel für <script>
  const nonce = (await headers()).get("content-security-policy")?.match(/'nonce-([^']+)'/)?.[1];
  const url = basis();
  const seite = url + (pfad === "/" ? "/" : pfad);
  const marke = mitMarke
    ? [
        {
          "@type": "Organization",
          "@id": `${url}/#organisation`,
          name: "Prepped",
          url: `${url}/`,
          // Google zeigt das Logo im Suchergebnis und im Knowledge Panel: quadratisch, mindestens 112 px (public/, aus lib/logo.ts)
          logo: { "@type": "ImageObject", "@id": `${url}/#logo`, url: `${url}/icon-512.png`, contentUrl: `${url}/icon-512.png`, width: 512, height: 512, caption: "Prepped" },
          image: { "@id": `${url}/#logo` },
          description: t.beschreibung,
          slogan: "Be prepared.",
          areaServed: { "@type": "Country", name: t.land },
          email: KONTAKT_MAIL,
          contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: KONTAKT_MAIL, availableLanguage: ["de"], url: `${url}/kontakt` },
          ...(PROFILE.length ? { sameAs: PROFILE } : {}),
        },
        {
          "@type": "WebSite",
          "@id": `${url}/#website`,
          name: "Prepped",
          alternateName: t.alternativName,
          url: `${url}/`,
          description: t.beschreibung,
          inLanguage,
          publisher: { "@id": `${url}/#organisation` },
        },
        {
          "@type": "WebApplication",
          "@id": `${url}/#app`,
          name: "Prepped",
          url: `${url}/`,
          applicationCategory: "EducationalApplication",
          operatingSystem: "Web",
          inLanguage,
          description: t.app,
          image: `${url}/icon-512.png`,
          countriesSupported: "AT",
          audience: { "@type": "EducationalAudience", educationalRole: ["student", "teacher"] },
          publisher: { "@id": `${url}/#organisation` },
        },
      ]
    : [];
  const daten = {
    "@context": "https://schema.org",
    "@graph": [
      ...marke,
      {
        "@type": "FAQPage",
        "@id": `${seite}#fragen`,
        inLanguage,
        mainEntity: fragen.map((q) => ({ "@type": "Question", name: q.f, acceptedAnswer: { "@type": "Answer", text: antwortText(q.a) } })),
      },
    ],
  };
  // „<“ maskieren, damit kein </script> im Text das Skript beenden kann (Next.js-Anleitung json-ld.md)
  return <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(daten).replace(/</g, "\\u003c") }} />;
}
