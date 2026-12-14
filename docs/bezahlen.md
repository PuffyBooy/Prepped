# Bezahlen für Plus (Stripe)

Plus kann man über die Stripe-Kasse als Monatsabo kaufen – alles hinter dem Feature-Schalter **`bezahlen`**
(Vorgabe **aus**). Prepped speichert keine Kartendaten, nur Stripe-Nummern (Kunde, Abo) und den Stand des Abos.

- Code: `lib/zahlung-dienst.ts` (Funktionen für die Oberfläche, Vertrag in `lib/zahlung-vertrag.ts`),
  `lib/zahlung-stripe.ts` (Stripe über `fetch`, Webhook-Verarbeitung), `lib/zahlung-stripe-rein.ts` (Signatur,
  Abbildung der Ereignisse; Test: `npx tsx tests/einheit/zahlung.ts`), Webhook `app/api/zahlung/stripe/route.ts`.
- Tabellen (Migration `0069_bezahlen`): `zahlung_abo`, `zahlung_eltern_anfrage`, `zahlung_ereignis`.
  Plus selbst steht wie immer in `plan_zuweisung` (grund „kauf“, extern_id = Stripe-Abo `sub_…`).
- Wer zahlt: Lehrkräfte selbst; Schüler:innen selbst nur mit „ich bin volljährig“, sonst die Eltern (Mail mit Link
  `/eltern/plus?t=…`, 14 Tage gültig). Nach dem Kauf geht eine Bestätigung (dauerhafter Datenträger, mit der
  Zustimmung zum sofortigen Beginn und dem Verlust des Rücktrittsrechts, FAGG § 18 Abs 1 Z 11) an die zahlende
  Person; Eltern bekommen darin den Link `/eltern/plus/verwalten?t=…` zum Stripe-Kundenportal.

## Schutz (seit 14.12.2026)

- **Minderjährige zahlen nie selbst.** Schüler:innen ohne ausdrückliches „mindestens 14“ (`user.mind14` nicht `true`)
  und alle, für die es schon eine Eltern-Zustimmung oder Eltern-Adresse gibt, sehen im Dialog nur „Eltern zahlen“;
  der Server lehnt „selbst zahlen“ für sie ab (`bekanntMinderjaehrig` in `lib/zahlung-stripe-rein.ts`). Wer
  „ich bin mindestens 18“ bestätigt, bekommt den Zeitpunkt in `zahlung_abo.volljaehrig_am` (Migration
  `0075_bezahlen_schutz`).
- **Keine Doppel-Abos.** Eine Kasse geht nur ohne laufendes Abo auf. Unter einer Sperre je Person
  (`mitPersonenSperre`, Postgres-Advisory-Lock) werden vorher andere offene Kassen derselben Person bei Stripe
  geschlossen (`checkout/sessions/…/expire`). Kommt trotzdem ein zweites bezahltes Abo an (Eltern und Kind
  gleichzeitig, zwei Tabs), gewinnt das schon laufende: das neue wird sofort gekündigt, die Zahlung ganz erstattet
  (`reason=duplicate`), die zahlende Person bekommt die Mail „Plus war schon bezahlt – Geld zurück“, und Plus wird
  dafür nie zugewiesen (`zahlung_abo.doppelt_am`). Klappt das nicht, steht ein Fehler im Protokoll – dann im
  Stripe-Dashboard kündigen und erstatten.
- **Datenexport** (Mein Konto → Meine Daten): Abschnitt `zahlungen` mit Abos (Stand, Zahler, Stripe-Nummern,
  Zeitpunkte der Zustimmungen) und Bitten an die Eltern – ohne Link-Tokens.
- **Löschfristen** (`zahlungsdatenAufraeumen`, stündlich): nie bezahlte Kassen nach 2 Tagen (Kasse fertig, Zahlung
  wie Lastschrift noch unterwegs: 30 Tage), Bitten an die Eltern 30 Tage nach Ablauf bzw. Zahlung,
  Stripe-Meldungen nach 90 Tagen, beendete Abos 3 Jahre nach dem Ende. Konto löschen: laufende Abos werden bei
  Stripe sofort beendet, alle Zeilen gehen mit. Rechnungen liegen bei Stripe.
- **Tests:** `tests/einheit/zahlung.ts` und der Browser-Test `p168` mit einer Stripe-Attrappe in `tests/e2e/mock.js`
  (`STRIPE_API_BASIS`, wirkt nur mit Testschlüssel).

## Sicherheit: nur Testmodus

Echte Schlüssel (`sk_live_…`, `rk_live_…`) werden **ignoriert**, solange nicht `BEZAHLEN_LIVE=ja` in der `.env`
steht. Ohne diese Zeile kann nichts Echtes abgebucht werden. Webhook-Meldungen mit `livemode: true` werden im
Testmodus ebenfalls ignoriert.

## Im Testmodus einschalten

1. **Stripe-Konto** anlegen (oder vorhandenes nehmen) und oben auf **Testmodus / Sandbox** stellen.
2. **Produkt und Preis**: Produktkatalog → Produkt „Prepped Plus“ → Preis **6,99 € monatlich**, wiederkehrend,
   Steuerverhalten „inklusive“. Die Preis-ID (`price_…`) notieren.
3. **Kundenportal** einrichten: Einstellungen → Billing → Kundenportal → speichern (Kündigen, Zahlungsmittel
   ändern, Rechnungen erlauben). Ohne gespeicherte Portal-Einstellung lehnt Stripe „Abo verwalten“ ab.
4. **Webhook**: Entwickler → Webhooks → Endpunkt hinzufügen:
   - Adresse `https://prepped.at/api/zahlung/stripe` (bzw. die Test-Domain)
   - Ereignisse: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`,
     `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`
   - API-Version am besten `2026-11-18.endive` (die App versteht auch ältere Formen)
   - Signatur-Geheimnis (`whsec_…`) notieren.
5. **`.env`** auf dem Server (Vorlage `.env.example`), danach `docker compose up -d`:

   ```
   STRIPE_SECRET_KEY=sk_test_…
   STRIPE_WEBHOOK_SECRET=whsec_…
   STRIPE_PREIS_PLUS=price_…
   STRIPE_MANAGED_PAYMENTS=nein
   ```

6. **Schalter** unter Admin → Personen → Tester & Schalter → „Bezahlen für Plus (Stripe)“:
   `aus` → `tester` (nur Tester und Admin sehen die Kasse) → `schule` → `alle`.
   Stand, Abos und die letzten Webhook-Meldungen: Admin → Pläne → Bezahlen.
7. Ausprobieren mit der Testkarte `4242 4242 4242 4242`, beliebiges künftiges Datum, beliebige Prüfziffer.
   Gescheiterte Verlängerung: Karte `4000 0000 0000 0341`.

### Lokal (ohne öffentliche Adresse)

Mit der [Stripe CLI](https://docs.stripe.com/stripe-cli):

```
stripe login
stripe listen --forward-to localhost:3000/api/zahlung/stripe \
  --events checkout.session.completed,checkout.session.async_payment_succeeded,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,invoice.paid,invoice.payment_failed
```

`stripe listen` zeigt ein eigenes `whsec_…` – das als `STRIPE_WEBHOOK_SECRET` in die lokale `.env`.

## Managed Payments (Stripe als Verkäufer / Merchant of Record)

Mit `STRIPE_MANAGED_PAYMENTS=ja` schickt die App `managed_payments[enabled]=true` bei der Kasse mit
([Stripe-Doku](https://docs.stripe.com/payments/managed-payments/update-checkout)). Dann kümmert sich Stripe um
Umsatzsteuer in allen Ländern, Rechnungen, Betrug und Rückbuchungen. Voraussetzungen: im Dashboard unter
Einstellungen → Managed Payments freischalten und beim Produkt einen „für Managed Payments geeigneten“ Steuercode
wählen. Ob Prepped (digitale Lern-Software, Abo) dafür zugelassen wird, entscheidet Stripe.

## Was noch Alex erledigen muss

- **Stripe-Konto**: Stripe verlangt eine volljährige Person als Kontoinhaber:in. Bist du noch nicht 18, muss ein
  Elternteil das Konto (bzw. das Einzelunternehmen) führen – oder später eine Firma.
- **Managed Payments**: Freischaltung und Eignung im Dashboard prüfen (sonst `STRIPE_MANAGED_PAYMENTS=nein` und
  Umsatzsteuer selbst regeln, z. B. Stripe Tax / OSS).
- **Rechtliches** vor dem Umschalten auf echt (`BEZAHLEN_LIVE=ja`): AGB/Nutzungsbedingungen (Preis, Laufzeit,
  Kündigung), Datenschutzerklärung (Entwurf unten), Impressum, Rücktrittsbelehrung und Muster-Widerrufsformular.
- Kontrollieren, dass die Bestätigungsmail (Admin → E-Mail → Vorschau „Plus: Kaufbestätigung“) inhaltlich passt.

## Entwurf für die Datenschutzerklärung (NICHT live – nur Vorschlag)

> **Zahlungen (Stripe).** Wenn du bzw. Ihre Eltern Prepped Plus kaufen, läuft die Zahlung über Stripe Payments
> Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Irland („Stripe“). Auf der Bezahlseite von Stripe gibst du
> Name, E-Mail-Adresse, Rechnungsadresse und Zahlungsdaten (z. B. Kartendaten) direkt bei Stripe ein; Prepped
> erhält diese Zahlungsdaten nicht. Prepped übermittelt an Stripe nur eine interne Kontonummer, den gewählten Plan
> und – wenn vorhanden – die E-Mail-Adresse der zahlenden Person. Von Stripe bekommen wir die Nummern von Kunde und
> Abo sowie den Stand des Abos (aktiv, gekündigt, Zahlung offen, beendet) und das Ende der bezahlten Laufzeit.
> Rechtsgrundlage ist die Erfüllung des Vertrags (Art. 6 Abs. 1 lit. b DSGVO) sowie unsere gesetzlichen
> Aufbewahrungspflichten (Art. 6 Abs. 1 lit. c DSGVO, § 132 BAO). Stripe verarbeitet Zahlungsdaten zum Teil
> auch in den USA (Stripe, Inc.); die Übermittlung ist durch das EU-US Data Privacy Framework bzw.
> EU-Standardvertragsklauseln abgesichert. *[Nur wenn Managed Payments aktiv:]* Verkäufer von Plus ist in diesem
> Fall Stripe (bzw. das von Stripe benannte Unternehmen) als „Merchant of Record“; Stripe ist dann für die Zahlung,
> Rechnung und Steuern eigenständig verantwortlich (Art. 4 Z 7 DSGVO) und stellt die Rechnung aus. Mehr dazu:
> https://stripe.com/at/privacy.

*(Formulierung vor Veröffentlichung rechtlich prüfen lassen; Stripe-Gesellschaft und Rolle je nach Vertrag und
Managed Payments anpassen.)*
