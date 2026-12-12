"use client";
import Link from "next/link";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { auftragErledigt } from "./aktionen";
import WartenShow from "@/components/wow/WartenShow";
import "@/components/wow/tutor.css";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export type AuftragKurz = { id: number; status: string; fehler: string | null; seiteId: number | null; titel: string; zeit: string; hinweis?: string; vorlage?: string };

/** Idee 9: was die KI beim Bauen einer Seite tut (je nach Seitenart), nur Tätigkeiten */
function bauSchritte(t: (typeof TEXTE)["de"]["auftraege"], thema: string, vorlage?: string) {
  return [t.liest(thema), t.plant, t.schreibt[vorlage ?? ""] ?? t.schreibtSeite, t.setzt];
}

/** Stand der KI-Aufträge eines Themas. Solange etwas läuft, lädt die Seite alle 4 Sekunden neu. */
export default function KiAuftraege({ liste, thema = null }: { liste: AuftragKurz[]; /** Wow-Momente an (Schalter): Titel des Themas für die Warten-Anzeige, sonst null */ thema?: string | null }) {
  const t = TEXTE[useSprache()].auftraege;
  const m = useMeldung();
  const router = useRouter();
  const [, starten] = useTransition();
  const laeuft = liste.some((a) => a.status === "wartet" || a.status === "laeuft");
  useEffect(() => {
    if (!laeuft) return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [laeuft, router]);
  if (liste.length === 0) return null;
  return (
    <div className="stapel" style={{ gap: 8 }}>
      {liste.map((a) =>
        (a.status === "wartet" || a.status === "laeuft") && thema !== null ? (
          <div key={a.id} className="ki-status" style={{ flexWrap: "wrap", gap: 4 }}>
            <WartenShow titel={t.baut(a.titel)} schritte={bauSchritte(t, thema, a.vorlage)} kompakt />
            <span className="leise klein" style={{ flexBasis: "100%" }}>
              {t.gestartet(a.titel, a.zeit)}
            </span>
          </div>
        ) : a.status === "wartet" || a.status === "laeuft" ? (
          <div key={a.id} className="ki-status" role="status">
            <span className="dreher" aria-hidden />
            <span>{t.bautLang(a.titel, a.zeit)}</span>
          </div>
        ) : a.status === "fehler" ? (
          <div key={a.id} className="ki-status fehler" role="alert">
            <span>{t.fehler(a.titel, m(a.fehler) ?? t.fehlerStandard)}</span>
            <button type="button" className="knopf geist klein" onClick={() => starten(() => auftragErledigt(a.id, false))}>
              {t.ausblenden}
            </button>
          </div>
        ) : a.status === "uebernommen" && a.seiteId ? (
          <div key={a.id} className="ki-status" role="status" style={{ flexWrap: "wrap" }}>
            <span>{t.fertig}</span>
            <Link className="knopf klein" href={`/unterricht/stoff/seite/${a.seiteId}`}>
              {t.ansehen}
            </Link>
            {a.hinweis && <span className="klein" style={{ flexBasis: "100%" }}>💬 {a.hinweis}</span>}
          </div>
        ) : null,
      )}
    </div>
  );
}
