/**
 * Bezahlen für Plus (Schalter „bezahlen“, Vorgabe aus) – gemeinsame Typen zwischen Server-Teil (lib/zahlung*.ts,
 * Webhook) und Oberfläche (Konto → Mitgliedschaft, /eltern/plus, Admin → Pläne). Ohne „server-only“, damit auch
 * Client-Komponenten die Typen nutzen können. Keine Geheimnisse hier.
 *
 * Anbieter: Stripe (gehostete Kasse + Kundenportal, optional „Managed Payments“ als Merchant of Record). Prepped
 * speichert keine Kartendaten, nur Stripe-Nummern (Kunde, Abo) und den Stand des Abos.
 *
 * Wer zahlt:
 *   - Lehrkräfte (Rolle ≠ „mitglied“): immer selbst.
 *   - Schüler:innen: entweder „ich bin volljährig und zahle selbst“ (Häkchen) oder „meine Eltern zahlen“: Mail an
 *     die Eltern mit Link /eltern/plus?t=<token>; dort sehen die Eltern Preis und Bedingungen und zahlen in der Kasse.
 *     Plus gilt dann für das Kind. Abo verwalten (kündigen, Karte ändern) machen die Eltern über den Link in der
 *     Bestätigungsmail (/eltern/plus/verwalten?t=<token>, öffnet das Stripe-Kundenportal).
 *
 * Widerrufsrecht (FAGG § 18 Abs 1 Z 11): vor der Kasse zwei getrennte Häkchen – (1) sofort beginnen,
 * (2) „ich weiß, dass ich damit mein Widerrufsrecht verliere“; danach Bestätigungsmail (dauerhafter Datenträger).
 */

export type BezahlPlan = "plus";

export type AboStatus = "aktiv" | "gekuendigt" | "zahlung_offen" | "beendet";

export type AboAnzeige = {
  plan: BezahlPlan;
  status: AboStatus;
  /** bezahlt bis (YYYY-MM-DD) */
  bis: string | null;
  /** zahlt die Person selbst oder die Eltern? */
  zahler: "selbst" | "eltern";
  /** läuft zum Ende der Laufzeit aus (gekündigt, aber noch gültig) */
  endetAmLaufzeitende: boolean;
};

export type BezahlStand = {
  /** Schalter „bezahlen“ für diese Person an UND Anbieter eingerichtet (Schlüssel + Preis-ID da) */
  an: boolean;
  /** Stripe-Testschlüssel (sk_test_…) – Oberfläche zeigt „Testmodus“ */
  testmodus: boolean;
  /** Preis zum Anzeigen, z. B. „6,99 €“ und „pro Monat“ */
  preis: { betrag: string; intervall: string } | null;
  /** eigenes laufendes Abo (oder eines, das die Eltern für mich zahlen) */
  abo: AboAnzeige | null;
  /** Schüler:in (Rolle „mitglied“): Auswahl „selbst (volljährig)“ oder „Eltern zahlen“ zeigen */
  elternWahl: boolean;
  /**
   * Darf die Person selbst zahlen? false = bekannt minderjährig (Schüler:in ohne „mindestens 14“ oder mit
   * Eltern-Zustimmung) – dann nur „Eltern zahlen“. Lehrkräfte immer true.
   */
  selbstMoeglich: boolean;
  /** bekannte Eltern-Adresse (aus der Zustimmung unter 14) zum Vorausfüllen, sonst null */
  elternEmail: string | null;
  /** offene Anfrage an die Eltern (Mail verschickt, noch nicht bezahlt) */
  elternAnfrageOffen: boolean;
};

export type KasseEingabe = {
  plan: BezahlPlan;
  /** Häkchen 1: Leistung soll sofort beginnen */
  sofortBeginnen: boolean;
  /** Häkchen 2: Kenntnis, dass das Widerrufsrecht damit erlischt */
  widerrufVerzicht: boolean;
  /** nur Schüler:innen: „Ich bin mindestens 18 und zahle selbst“ */
  volljaehrig?: boolean;
};

export type ElternAnfrageEingabe = { plan: BezahlPlan; email: string };

export type ElternAnfrageAnzeige = {
  /** Vorname des Kindes (kein Nachname, kein Benutzername) */
  kindVorname: string;
  plan: BezahlPlan;
  preis: { betrag: string; intervall: string };
  testmodus: boolean;
  /** Status der Anfrage */
  stand: "offen" | "bezahlt" | "abgelaufen";
};

export type UrlErgebnis = { ok: true; url: string } | { ok: false; fehler: string };
export type TextErgebnis = { ok: boolean; text: string };

export type AdminBezahlUebersicht = {
  schalterStufe: string;
  /** STRIPE_SECRET_KEY gesetzt? */
  schluessel: boolean;
  testmodus: boolean;
  webhookGeheimnis: boolean;
  preisId: boolean;
  managedPayments: boolean;
  abos: {
    benutzername: string;
    plan: BezahlPlan;
    status: AboStatus;
    zahler: "selbst" | "eltern";
    bis: string | null;
    seit: string;
  }[];
  letzteEreignisse: { art: string; am: string; ok: boolean; text: string }[];
};
