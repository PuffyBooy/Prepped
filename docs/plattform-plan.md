# Plan: Prepped als Plattform für viele Schulen (noch nicht gebaut)

Stand 16.11.2026. Ausführlicher Bericht mit Quellen: https://claude.ai/artifact/QgrmMJfXtFCBbxKeRAKDbm
(private Seite des Projektinhabers). **Kein Rechtsrat** – die markierten Punkte vor dem Start juristisch prüfen lassen.

## Ziel
- Lehrkräfte laden Stoff hoch (Fotos, PDF, Word, Mitschriften, Videos); eine KI schlägt daraus Lernseiten vor
  (Stoff, Lernkarten, Übungen, Probetest), die Lehrkraft bearbeitet sie in einem Baukasten-Editor.
- Lehrkräfte verwalten Klassen und Schüler, Aufgaben, Videos und **Abgaben** (Repository `PuffyBooy/Abgabemathe`
  wird als Modul „Abgaben“ neu in Next.js/Postgres gebaut, Altdaten einmalig importiert).
- Mehrere Schulen, getrennt (eine DB mit Schul-ID + Postgres Row-Level-Security, Better Auth „Organization“).
- Später: Klassen, Stundenplan, Prüfungstermine aus **WebUntis** (offiziell als Untis-Integrationspartner;
  bis dahin CSV/XML-Import; keine Noten/Fehlstunden übernehmen).

## Datenschutz – Pflichtpunkte (Österreich)
- Schulleitung = Verantwortliche (§ 4 BilDokG 2020), Prepped = Auftragsverarbeiter. AVV pro Schule nach
  BMB-Muster (`avv_schule.docx`): Verarbeitung **nur EU/EWR**, Unterauftragnehmer nur mit schriftlicher Zustimmung,
  ISO-27001-Hosting, Datenpannen unverzüglich an Schule und datenschutz@bmbwf.gv.at.
- Rechtsgrundlage im Unterricht Art. 6 Abs. 1 lit. e DSGVO (keine Einwilligung); direkte Angebote an Schüler
  brauchen Einwilligung, unter 14 Jahren der Eltern (§ 4 Abs. 4 DSG).
- Nur pädagogischer Bereich – keine Schulverwaltung, Zeugnisse, Klassenbuch.
- DSFA sehr wahrscheinlich Pflicht (KI + Kinder) → Vorlage für Schulen liefern.
- EU AI Act: KI-Kennzeichnung (Art. 50) gilt; keine automatische **Bewertung** von Leistungen ohne
  Hochrisiko-Prüfung (Anhang III Nr. 3, ab 2.12.2027); keine Emotionserkennung.
- Urheberrecht: aus Schulbüchern nur kleine Auszüge (§ 42g UrhG) → Upload-Regeln + Melde-/Löschweg.
- OeAD-Gütesiegel/Marktplatz: verlangt kuratierte, lehrplanbezogene Inhalte; reine Nutzer-Inhalte ausgeschlossen.

## Sofort umzusetzen (Phase 1)
1. Google Fonts und KaTeX nicht mehr extern laden, sondern selbst ausliefern (`public/`).
2. KI von der direkten Anthropic-API (nur US/global) auf **Claude über AWS Bedrock (EU-Profil)** oder
   Google Vertex EU umstellen; Mistral als EU-Alternative.
3. KI-Hinweis vor dem ersten Tutor-Chat; Löschfristen pro Schule einstellbar; Statistik ohne Personenbezug;
   Impressum + Datenschutzerklärung.

## Technik-Bausteine (Empfehlung)
Better Auth (Organization, SSO für Bildungsportal/Microsoft/Google) · ClamAV + Docling + Mistral OCR ·
Puck + Tiptap (KaTeX) als Editor, KI erzeugt Blöcke per Structured Outputs · Bunny Stream (Video) ·
Hetzner Object Storage oder Exoscale Wien · Scaleway TEM/Brevo (Mail) · GlitchTip, Umami/Plausible ·
restic auf Hetzner Storage Box · World4You Linux-vServer.

## Fahrplan
1. Datenschutz-Aufräumen (oben) → 2. Schulen, Rollen, Klassen, Abgaben-Modul, Bildungsportal-Login →
3. Upload, KI-Seitenvorschläge, Editor, Videos → 4. Juristische Prüfung, AVV, DSFA, Pentest, Pilot an 1–3 Schulen.
