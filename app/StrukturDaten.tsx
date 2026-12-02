import { headers } from "next/headers";
import { fragenLesen } from "./Landing";
import { basis } from "@/lib/suchmaschinen";

/**
 * Strukturierte Daten (JSON-LD) für Suchmaschinen auf der öffentlichen Startseite: wer Prepped ist, die Website,
 * die Lernplattform selbst und die Fragen von unten auf der Seite. Kein Preis („Was kostet Prepped?“ → Angebot).
 */
export default async function StrukturDaten() {
  // Nonce dieser Anfrage aus der CSP (proxy.ts) – JSON-LD läuft nicht, aber so passt es zur Regel für <script>
  const nonce = (await headers()).get("content-security-policy")?.match(/'nonce-([^']+)'/)?.[1];
  const url = basis();
  const fragen = await fragenLesen();
  const daten = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${url}/#organisation`, name: "Prepped", url: `${url}/`, logo: `${url}/icon-512.png` },
      { "@type": "WebSite", "@id": `${url}/#website`, name: "Prepped", url: `${url}/`, inLanguage: "de-AT", publisher: { "@id": `${url}/#organisation` } },
      {
        "@type": "WebApplication",
        "@id": `${url}/#app`,
        name: "Prepped",
        url: `${url}/`,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        inLanguage: "de-AT",
        description: "Lernplattform für Schulen in Österreich: Checkliste zur nächsten Prüfung, Lernseiten, Lernkarten, Übungen, Probetests und ein KI-Tutor, der nur den Stoff der Klasse kennt.",
        audience: { "@type": "EducationalAudience", educationalRole: ["student", "teacher"] },
        publisher: { "@id": `${url}/#organisation` },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}/#fragen`,
        inLanguage: "de-AT",
        mainEntity: fragen.map((q) => ({ "@type": "Question", name: q.f, acceptedAnswer: { "@type": "Answer", text: q.a } })),
      },
    ],
  };
  // „<“ maskieren, damit kein </script> im Text das Skript beenden kann (Next.js-Anleitung json-ld.md)
  return <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(daten).replace(/</g, "\\u003c") }} />;
}
