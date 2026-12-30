/**
 * Reguläre Preise von Plus für Texte (Preisseite, Hilfe/FAQ, Presse). Eine Quelle, damit sich die Seiten nicht widersprechen.
 * Der Preis, der im Konto und beim Bezahlen gilt, kommt von Stripe (lib/zahlung-stripe.ts); hier stehen nur die Anzeigetexte.
 */
export const PLUS_PREIS: Record<"de" | "en", { monat: string; jahr: string }> = {
  de: { monat: "6,99 €", jahr: "49 €" },
  en: { monat: "€6.99", jahr: "€49" },
};
