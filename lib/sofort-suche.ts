import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { mitschrift, tutorChat, uebungsset } from "@/lib/db/schema";
import { FORMELSAMMLUNG_KAPITEL, formelsammlungPdf } from "@/lib/formelsammlung";
import { pfadAn } from "@/lib/funktion-pfade";
import { aktiveFunktionen } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { normal, suchbegriffe, suchen } from "@/lib/suche";
import { inhaltOptionen } from "@/lib/zugang";

/**
 * Sofort-Suche (Schalter „mitdenken“, Idee 11): Treffer schon beim Tippen – für die Schnellsuche (components/nav/Befehle.tsx)
 * und das Feld auf /suche. Antwort von GET /api/sofort-suche?q=….
 *
 * Rechte wie die Suche auf /suche: Themen, Bereiche und Prüfungen über suchen() mit inhaltOptionen (lib/zugang.ts),
 * aber ohne den Text der Lernseiten zu lesen (das bleibt der Volltextsuche auf /suche). Eigene Übungssets, Mitschriften
 * und Tutor-Chats nur von der Person selbst (wie auf /uebungen, /mitschriften, /chats) und nie beim „Als Nutzer ansehen“.
 * Jeder Treffer muss erreichbar sein (Feature-Schalter des Bereichs, lib/funktion-pfade.ts). Je Gruppe höchstens GRENZE.
 */

export type SofortEintrag = { titel: string; unter: string; href: string };
export type SofortGruppe = { id: "themen" | "formeln" | "uebungen" | "mitschriften" | "chats" | "pruefungen"; name: string; eintraege: SofortEintrag[] };
export type SofortAntwort = { q: string; begriffe: string[]; gruppen: SofortGruppe[]; tutor: boolean };

const GRENZE = 5;
/** eigene Sachen: nur die neuesten so vielen durchsuchen (Index auf user_id + Datum) */
const EIGENE_MAX = 200;

const passt = (text: string, begriffe: string[]) => {
  const n = normal(text);
  return begriffe.every((b) => n.includes(b));
};

export async function sofortSuchen(q: string, ich: AktuellerNutzer): Promise<SofortAntwort> {
  const begriffe = suchbegriffe(q);
  const aktiv = [...(await aktiveFunktionen(ich))];
  const tutor = pfadAn("/tutor", aktiv) && !ich.ansichtVon;
  if (begriffe.length === 0) return { q, begriffe, gruppen: [], tutor };
  const privat = !ich.ansichtVon;

  const [stoff, sets, mitschriften, chats] = await Promise.all([
    inhaltOptionen(ich).then((o) => suchen(q, o, { mitText: false })),
    privat && pfadAn("/uebungen", aktiv)
      ? db.select({ id: uebungsset.id, titel: uebungsset.titel, fach: uebungsset.fach }).from(uebungsset).where(eq(uebungsset.userId, ich.id)).orderBy(desc(uebungsset.aktualisiertAm)).limit(EIGENE_MAX)
      : [],
    privat && pfadAn("/mitschriften", aktiv)
      ? db
          .select({ id: mitschrift.id, dateiname: mitschrift.dateiname, notiz: mitschrift.notiz, fach: mitschrift.fach })
          .from(mitschrift)
          .where(eq(mitschrift.userId, ich.id))
          .orderBy(desc(mitschrift.erstelltAm))
          .limit(EIGENE_MAX)
      : [],
    privat && pfadAn("/chats", aktiv)
      ? db.select({ id: tutorChat.id, titel: tutorChat.titel, bereich: tutorChat.bereich }).from(tutorChat).where(eq(tutorChat.userId, ich.id)).orderBy(desc(tutorChat.aktualisiertAm)).limit(EIGENE_MAX)
      : [],
  ]);

  const themen = stoff.treffer.filter((t) => t.art !== "Prüfung").map((t) => ({ titel: t.titel, unter: `${t.art} · ${t.unter}`, href: t.href }));
  const pruefungen = stoff.treffer.filter((t) => t.art === "Prüfung").map((t) => ({ titel: t.titel, unter: t.unter, href: t.href }));
  const formeln = pfadAn("/formelsammlung", aktiv)
    ? FORMELSAMMLUNG_KAPITEL.filter((k) => passt(k.titel, begriffe)).map((k) => ({ titel: k.titel, unter: `Formelsammlung · Kapitel ${k.nr} · S. ${k.seite}`, href: formelsammlungPdf(k.seite) }))
    : [];

  const gruppen: SofortGruppe[] = [
    { id: "themen", name: "Themen & Lernseiten", eintraege: themen },
    { id: "formeln", name: "Formeln", eintraege: formeln },
    { id: "uebungen", name: "Übungssets", eintraege: sets.filter((s) => passt(s.titel, begriffe)).map((s) => ({ titel: s.titel, unter: "Übungsset", href: `/uebungen/${s.id}` })) },
    {
      id: "mitschriften",
      name: "Mitschriften",
      eintraege: mitschriften
        .filter((m) => passt(`${m.dateiname} ${m.notiz}`, begriffe))
        .map((m) => ({ titel: m.dateiname, unter: m.notiz ? `Mitschrift · ${m.notiz.slice(0, 60)}` : "Mitschrift", href: `/mitschriften#mitschrift-${m.id}` })),
    },
    { id: "chats", name: "Tutor-Chats", eintraege: chats.filter((c) => passt(c.titel, begriffe)).map((c) => ({ titel: c.titel, unter: "Tutor-Chat", href: `/chats/${c.id}` })) },
    { id: "pruefungen", name: "Prüfungen", eintraege: pruefungen },
  ];
  return {
    q,
    begriffe,
    tutor,
    gruppen: gruppen
      .map((g) => ({ ...g, eintraege: g.eintraege.filter((e) => e.href.startsWith("/api/") || pfadAn(e.href, aktiv)).slice(0, GRENZE) }))
      .filter((g) => g.eintraege.length > 0),
  };
}
