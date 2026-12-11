import { headers } from "next/headers";
import { artikelListe } from "@/lib/ratgeber";
import type { RatgeberArtikel } from "@/lib/ratgeber/typ";
import { link, SPRACHEN, STANDARD_SPRACHE, type Sprache } from "@/lib/sprache";
import { basis } from "@/lib/suchmaschinen";
import { ohneFett, thema } from "./text";
import { TEXTE } from "./texte";

/**
 * Strukturierte Daten (JSON-LD) für den Ratgeber. Artikel: Article, BreadcrumbList und FAQPage aus den Fragen des
 * Artikels. Übersicht (ohne artikel): CollectionPage mit allen Artikeln und BreadcrumbList. Autor und Herausgeber
 * verweisen auf die Organisation, die app/StrukturDaten.tsx auf der Startseite beschreibt. Adressen, Namen und
 * inLanguage in der Sprache der Seite (sprache).
 */
export default async function RatgeberDaten({ artikel, sprache = STANDARD_SPRACHE }: { artikel?: RatgeberArtikel; sprache?: Sprache }) {
  // Nonce dieser Anfrage aus der CSP (proxy.ts), wie in app/StrukturDaten.tsx
  const nonce = (await headers()).get("content-security-policy")?.match(/'nonce-([^']+)'/)?.[1];
  const url = basis();
  const organisation = { "@id": `${url}/#organisation` };
  const t = TEXTE[sprache];
  const sprachCode = SPRACHEN[sprache].hreflang;
  const adresse = (dePfad: string) => url + link(sprache, dePfad);
  const uebersicht = adresse("/ratgeber");
  const pfad = (name: string, item: string, position: number) => ({ "@type": "ListItem", position, name, item });

  const graph = artikel
    ? (() => {
        const seite = adresse(`/ratgeber/${artikel.slug}`);
        return [
          {
            "@type": "Article",
            "@id": `${seite}#artikel`,
            headline: artikel.h1,
            description: artikel.beschreibung,
            datePublished: artikel.aktualisiert,
            dateModified: artikel.aktualisiert,
            inLanguage: sprachCode,
            author: organisation,
            publisher: organisation,
            mainEntityOfPage: seite,
            image: `${url}/opengraph-image`,
            about: { "@type": "Thing", name: thema(artikel) },
            isPartOf: { "@id": `${uebersicht}#sammlung` },
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${seite}#pfad`,
            itemListElement: [pfad("Prepped", adresse("/"), 1), pfad(t.ratgeber, uebersicht, 2), pfad(artikel.h1, seite, 3)],
          },
          {
            "@type": "FAQPage",
            "@id": `${seite}#fragen`,
            inLanguage: sprachCode,
            mainEntity: artikel.fragen.map((q) => ({ "@type": "Question", name: q.f, acceptedAnswer: { "@type": "Answer", text: ohneFett(q.a) } })),
          },
        ];
      })()
    : [
        {
          "@type": "CollectionPage",
          "@id": `${uebersicht}#sammlung`,
          name: t.sammlung,
          url: uebersicht,
          inLanguage: sprachCode,
          publisher: organisation,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: artikelListe(sprache).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: adresse(`/ratgeber/${a.slug}`), name: a.h1 })),
          },
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${uebersicht}#pfad`,
          itemListElement: [pfad("Prepped", adresse("/"), 1), pfad(t.ratgeber, uebersicht, 2)],
        },
      ];

  const daten = { "@context": "https://schema.org", "@graph": graph };
  // „<“ maskieren, damit kein </script> im Text das Skript beenden kann (Next.js-Anleitung json-ld.md)
  return <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(daten).replace(/</g, "\\u003c") }} />;
}
