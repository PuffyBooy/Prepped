/** GET /admin/protokoll/export?… – die gefilterten Protokoll-Einträge als CSV für Excel (nur Admin, frisch mit Zwei-Faktor bestätigt, höchstens 10 000). */
import { idAusText } from "@/lib/eingaben";
import { BEREICHE, bezugNamen, PROTOKOLL_ARTEN, protokollLesen } from "@/lib/protokoll";
import { grosseAktionErlaubt } from "@/lib/grosse-aktion";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit, heuteInWien } from "@/lib/zeit";

export const dynamic = "force-dynamic";

const MAX = 10_000;

/** Ein Feld für CSV (Strichpunkt, Anführungszeichen); Formeln (=, +, -, @) entschärfen, damit Excel nichts ausführt */
function feld(w: string | number | null | undefined): string {
  let t = w === null || w === undefined ? "" : String(w);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[";\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export async function GET(anfrage: Request) {
  const ich = await adminPflicht();
  // Export mit Namen und IP-Adressen = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts). Der Knopf fragt vorher.
  if (!(await grosseAktionErlaubt(ich))) return new Response("Bitte bestätige den Export zuerst mit deinem Zwei-Faktor-Code (Admin → Protokoll).", { status: 403 });
  const p = new URL(anfrage.url).searchParams;
  const person = p.get("person") ?? "";
  const art = p.get("art") ?? "";
  const { eintraege } = await protokollLesen({
    stufe: p.get("stufe") ?? undefined,
    bereich: p.get("bereich") ?? undefined,
    suche: (p.get("q") ?? "").slice(0, 200) || undefined,
    schuleId: idAusText(p.get("schule") ?? ""),
    personId: /^[\w-]{1,100}$/.test(person) ? person : null,
    art: Object.hasOwn(PROTOKOLL_ARTEN, art) ? art : undefined,
    proSeite: MAX,
  });
  const namen = await bezugNamen(eintraege);
  const kopf = ["Zeit", "Stufe", "Bereich", "Was", "Schule", "Person (betrifft)", "Wer", "IP"];
  const zeilen = eintraege.map((e) => {
    const ziel = e.zielId ? namen.personen.get(e.zielId) : undefined;
    return [
      datumMitZeit(e.zeit),
      e.stufe,
      BEREICHE[e.bereich as keyof typeof BEREICHE] ?? e.bereich,
      e.text,
      e.schuleId ? (namen.schulen.get(e.schuleId) ?? `#${e.schuleId}`) : "",
      e.zielId ? (ziel ? `${ziel.name} (#${ziel.nummer})` : "gelöschte Person") : "",
      e.wer || (e.werId ? "" : "System"),
      e.ip,
    ]
      .map(feld)
      .join(";");
  });
  const csv = "﻿" + [kopf.map(feld).join(";"), ...zeilen].join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="protokoll-${heuteInWien()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
