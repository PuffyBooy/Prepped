import "server-only";
import { stripe } from "@/lib/zahlung-stripe";
import { stripeKonfig } from "@/lib/zahlung-stripe-rein";

/**
 * Etappe 3: Schnittstelle für einen Zahlungsanbieter. Umgesetzt: Stripe (lib/zahlung-stripe.ts, Schalter „bezahlen“,
 * docs/bezahlen.md). Ohne Stripe-Einstellungen gibt es Plus über Einlösecodes (Admin → Pläne → Codes,
 * lib/plaene.ts → codeEinloesen) und manuelle Zuweisungen.
 *
 * So dockt ein Anbieter später an:
 *   - kasseStarten() leitet zur Kasse des Anbieters (Rückkehr auf erfolgUrl/abbruchUrl).
 *   - webhookVerarbeiten() prüft die Signatur und legt bei einer bezahlten Bestellung eine Zeile in plan_zuweisung an:
 *     grund = "kauf", extern_id = Nummer des Abos/der Zahlung beim Anbieter, bis = Ende der bezahlten Laufzeit
 *     (lib/plaene.ts → zuweisen). Verlängerungen setzen bis neu, Kündigung/Rückbuchung beendet die Zuweisung
 *     (zuweisungBeenden bzw. bis = Ende der Laufzeit). planVon() wertet das ohne weitere Änderungen aus.
 *   - aboBeenden() kündigt beim Anbieter; die Zuweisung endet über den folgenden Webhook.
 * Wer was bezahlt hat, steht dann nur in plan_zuweisung (Zahlungsdaten bleiben beim Anbieter).
 */

export type KasseErgebnis = { ok: true; url: string } | { ok: false; fehler: string };
export type WebhookErgebnis = { ok: boolean; text: string };

export interface ZahlungsAnbieter {
  /** kurzer Name, z. B. „manuell“, „stripe“ */
  readonly name: string;
  /** Gibt es beim Anbieter eine Kasse? (false = Plus nur über Codes) */
  readonly kasseMoeglich: boolean;
  /** Kasse für einen Plan starten; liefert die Adresse, zu der der Browser geht */
  kasseStarten(d: { userId: string; planSchluessel: string; erfolgUrl: string; abbruchUrl: string }): Promise<KasseErgebnis>;
  /** Abo beim Anbieter beenden (extern_id aus plan_zuweisung) */
  aboBeenden(externId: string): Promise<WebhookErgebnis>;
  /** Meldung des Anbieters verarbeiten (Signatur prüfen, plan_zuweisung anlegen/verlängern/beenden) */
  webhookVerarbeiten(anfrage: Request): Promise<WebhookErgebnis>;
}

const CODE_HINWEIS = "Plus gibt es gerade über einen Einlösecode – du bekommst ihn von deiner Schule oder von uns.";

/** Vorerst: kein Anbieter. Verweist auf die Einlösecodes. */
export const manuell: ZahlungsAnbieter = {
  name: "manuell",
  kasseMoeglich: false,
  async kasseStarten() {
    return { ok: false, fehler: CODE_HINWEIS };
  },
  async aboBeenden() {
    return { ok: false, text: "Ohne Zahlungsanbieter gibt es kein Abo zu beenden. Zuweisungen beendest du unter Admin → Pläne." };
  },
  async webhookVerarbeiten() {
    return { ok: false, text: "Kein Zahlungsanbieter eingerichtet." };
  },
};

/**
 * Der aktive Anbieter: Stripe, sobald in der .env ein benutzbarer Schlüssel und die Preis-ID stehen
 * (lib/zahlung-stripe.ts, docs/bezahlen.md), sonst „manuell“. Ob Personen die Kasse sehen, entscheidet zusätzlich
 * der Schalter „bezahlen“ (lib/zahlung-dienst.ts → bezahlStand).
 */
export function zahlungsAnbieter(): ZahlungsAnbieter {
  return stripeKonfig().bereit ? stripe : manuell;
}
