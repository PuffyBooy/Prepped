"use client";
import Link from "next/link";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { auftragErledigt } from "./aktionen";
import WartenShow from "@/components/wow/WartenShow";
import "@/components/wow/tutor.css";

export type AuftragKurz = { id: number; status: string; fehler: string | null; seiteId: number | null; titel: string; zeit: string; hinweis?: string; vorlage?: string };

/** Idee 9: was die KI beim Bauen einer Seite tut (je nach Seitenart), nur Tätigkeiten */
const SCHREIBT: Record<string, string> = {
  stoff: "Schreibe Erklärungen und Beispiele",
  uebungen: "Schreibe die Übungen mit Lösungen",
  lernkarten: "Schreibe die Lernkarten",
  probetest: "Stelle den Probetest zusammen",
};
function bauSchritte(thema: string, vorlage?: string) {
  return [`Lese das Material zu „${thema}“`, "Plane den Aufbau der Seite", SCHREIBT[vorlage ?? ""] ?? "Schreibe die Seite", "Setze die Bausteine zusammen"];
}

/** Stand der KI-Aufträge eines Themas. Solange etwas läuft, lädt die Seite alle 4 Sekunden neu. */
export default function KiAuftraege({ liste, thema = null }: { liste: AuftragKurz[]; /** Wow-Momente an (Schalter): Titel des Themas für die Warten-Anzeige, sonst null */ thema?: string | null }) {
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
            <WartenShow titel={`Die KI baut „${a.titel}“`} schritte={bauSchritte(thema, a.vorlage)} kompakt />
            <span className="leise klein" style={{ flexBasis: "100%" }}>
              „{a.titel}“ · gestartet {a.zeit}, dauert meist 1–3 Minuten
            </span>
          </div>
        ) : a.status === "wartet" || a.status === "laeuft" ? (
          <div key={a.id} className="ki-status" role="status">
            <span className="dreher" aria-hidden />
            <span>
              Die KI baut „{a.titel}“ … (gestartet {a.zeit}, dauert meist 1–3 Minuten)
            </span>
          </div>
        ) : a.status === "fehler" ? (
          <div key={a.id} className="ki-status fehler" role="alert">
            <span>
              „{a.titel}“: {a.fehler ?? "Fehler"}
            </span>
            <button type="button" className="knopf geist klein" onClick={() => starten(() => auftragErledigt(a.id, false))}>
              Ausblenden
            </button>
          </div>
        ) : a.status === "uebernommen" && a.seiteId ? (
          <div key={a.id} className="ki-status" role="status" style={{ flexWrap: "wrap" }}>
            <span>✨ Neue Seite fertig (Entwurf).</span>
            <Link className="knopf klein" href={`/unterricht/stoff/seite/${a.seiteId}`}>
              Ansehen und bearbeiten
            </Link>
            {a.hinweis && <span className="klein" style={{ flexBasis: "100%" }}>💬 {a.hinweis}</span>}
          </div>
        ) : null,
      )}
    </div>
  );
}
