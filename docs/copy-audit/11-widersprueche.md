# Widersprüche zwischen Text und Code

Nur gelesen, nichts geändert. „Entscheidung“ ist verbindlich für die Umsetzung; Rechtstexte nur als REVIEW (Regel S1).

| # | Versprechen im Text | Fundstellen-IDs | Was der Code sagt | Entscheidung |
|---|---|---|---|---|
| 1 | Übungen und Probetest gratis | 5209, 5201, 5202, 6722, 6103, 6472 | `drizzle/0047_plaene.sql:78`: Gratis hat ki_uebungen, probetest, matura, podcast = false | Gratis-Aussagen streichen; Plus-Funktionen als Plus kennzeichnen. P0. |
| 2 | „Deine Daten bleiben in der EU“ (Agent-Vorschläge r1-087, r3-039, r8-064) | 6948, 6949 | `lib/rechtliches.ts:115–127`, `app/datenschutz/page.tsx:707, 728–729`: KI an Anthropic USA; 9838, 10459 (ElevenLabs USA) | Vorschläge abgelehnt bzw. geändert. Formel wie 3688/10787: „Server und Datenbank liegen in der EU. KI-Anfragen gehen ohne Namen an Anthropic (USA).“ |
| 3 | Tutor gibt nur Tipps, nie die Lösung | Tutor-Texte, diverse Vorschläge | `lib/tutor.ts:144`: zuerst Tipp, Lösung nach Versuch oder Tipp; `lib/hilfe.ts:128` (10949) korrekt | „Er gibt dir zuerst einen Tipp, nicht gleich die Lösung.“ |
| 4 | „Nur für dich“ beim Hochladen | 4494, 4152, 4486 (gegen 4489) | `app/hochladen/texte.ts:28` (meinsLead): Lehrkräfte und Admin sehen den Stoff; `:33` „Nur für dich“ | „Nicht geteilt“ (a3b-093, P0). Hinweis auf Lehrkraft/Admin bleibt. |
| 5 | Startphase bis 30.1. | Startphase-Texte | `lib/plaene.ts:42`: bis 2027-08-31, vorlaufTage 30, gruenderMonate 3 | Datum nur aus Platzhalter `{kurz}`; Produktionswert klärt Alex (Frage 4). |
| 6 | Plus gibt es nur per Code / bezahlen geht noch nicht | 9789, 5125, 5831 (Nutzungsbedingungen) | `lib/schalter.ts:268–272`: Schalter `bezahlen` Vorgabe aus; `lib/zahlung-stripe.ts:130` Stripe-Abo gebaut | Texte an Schalter koppeln. 5831 ist Rechtstext: REVIEW, Anpassung beim Einschalten. |
| 7 | „Mit einem Klick kündigen“ | Preis- und Plan-Texte | `lib/zahlung-stripe.ts:150`: Kündigung über Stripe-Kundenportal | Nur zeigen, wenn Bezahlen an ist; Wortlaut „Jederzeit kündbar, im Konto unter Plan.“ |
| 8 | Einladen ohne Belohnung vs. +7 Tage | 5010 | `app/konto/EinladeLink.tsx:25–38`: 5010 nur bei Schalter `einladen_programm` aus; `lib/einladen-programm.ts:34` BONUS_TAGE = 7; `lib/schalter.ts:172, 711–713` aus für unter 14 | Kein echter Widerspruch. 5010 trotzdem kürzen (Liste der schlechtesten). |
| 9 | Unter 14 „fast überall KI“ | 3310, 6536, 8821 (gegen 8804) | `lib/eltern.ts:5–6`: ohne KI geht alles; Tutor, Hochladen, KI-Übungen, Podcast brauchen Elternzustimmung | r2-021 richtig, r7-040 falsch. Einwilligungsnahe Texte REVIEW. |
| 10 | Registrieren nur mit Code | 10870 | `app/registrieren/texte.ts:21` „Mit oder ohne Code“; `aktionen.ts:95, 211` offene Registrierung; `lib/schalter.ts:160–164` Google-Login nur Tester | 10870 korrigieren; Google-Login nicht öffentlich bewerben. |
| 11 | Fest „10 Leute“ und feste Limits im Text | Gruppen-Pass- und Plan-Texte | `lib/gruppen-pass.ts:13, 17`: Vorgabe 10, im Admin änderbar; Limits in `0047_plaene.sql:76–85` | Zahlen als Platzhalter aus Code/DB, nicht hart im Text. |
| 12 | Probetest = Probeschularbeit | a3b-112 u. a. | `app/pruefungen/[id]/page.tsx:71–74` Thementest pro Thema; `:80–84` Route `/uebungen/probeschularbeit`; Flag `probetest` sperrt Probeschularbeit (`app/uebungen/probeschularbeit/aktionen.ts:41`, `page.tsx:78`) | Begriffe trennen: Thementest, Probeschularbeit, Probematura. |
| 13 | Matura mit „offiziellem Schlüssel“ | 7161 | `app/uebungen/matura/texte.ts:93` | REVIEW (a3a): nur halten, wenn der Schlüssel tatsächlich aus der offiziellen Quelle stammt und so lizenziert ist. |
| 14 | „natürliche Stimme“ | 10597 | `components/tutor-texte.ts:250`; Stimme über ElevenLabs (10459) | Werbeadjektiv streichen; „Der Tutor liest dir die Antwort vor.“ |
| 15 | Schulseite verspricht mehr Einstellungen als gebaut | 6676, Schulseiten-Texte | `app/schule/[slug]/verwalten/Formulare.tsx`: Akzentfarbe :82–116, Logo :130–149, Personenliste :224, Bestätigung (Domains/Code) :255, KI an/aus :338 | Nur Gebautes nennen; Fahrplan intern (Frage 8). |
| 16 | „Keine Werbung“ | 2467, 3690, 10787, 6513 | Startphase-Mails 11962–11966 sind werbend | Außerhalb Rechtstext streichen (6513 nur Halbsatz); Rechtstext REVIEW (Frage 7). |
| 17 | „3 Uploads“ im Monat | Preis- und Plan-Texte | `0047_plaene.sql:76–85`: stapel_pro_monat 3, stapel_max_dateien 10 | „3-mal Stoff hochladen im Monat (je bis zu 10 Dateien)“. |
| 18 | Tour „in einer Minute“ | 10296 | `components/tour-texte.ts`: zwölf Schritte | „Wir zeigen dir kurz, wo alles ist.“ |
| 19 | Login-Fehler präziser („E-Mail nicht gefunden“, r2-007) | Login-Texte | `app/login/texte.ts:15` bewusst unbestimmt: „Benutzername/E-Mail oder Passwort stimmt nicht.“ | r2-007 abgelehnt (verrät sonst, ob ein Konto existiert). |
| 20 | Duo, Pass, Team mit Preis/Kaufknopf | Plan-Karten | `app/konto/plan/daten.ts:18–21`: Duo und Pass „Preis folgt“; `lib/zahlung-stripe.ts:130` nur Abo | Karten ohne Kaufknopf, bis gebaut. |
| 21 | Monat/Jahr-Umschalter | 5954, 5955, 5956 | Kein Jahrespreis im Code (`lib/zahlung-stripe-rein.ts:21` nur „pro Monat“) | Umschalter weg (P0). Schuljahr-Angebot erst nach Bau. |
