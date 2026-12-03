import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { tageslimitFuer } from "@/lib/einstellungen";
import { gruenderBis, planNach, zuweisungenVon, type PlanStand } from "@/lib/plaene";
import { datumDeutsch, FUNKTIONEN, FUNKTIONS_LISTE, type Funktion } from "@/lib/plaene-katalog";
import { aktiveFunktionen, type SchalterSchluessel } from "@/lib/schalter";
import { stapelDiesenMonat } from "@/lib/stoff-bau";
import { fragenHeute } from "@/lib/tutor";
import type { AktuellerNutzer } from "@/lib/session";
import { heuteInWien, ZEITZONE } from "@/lib/zeit";
import type { IkonName } from "@/components/Ikon";
import { kontoPlan } from "../konto-daten";

/**
 * Etappe 6.3: Daten für Konto → Mitgliedschaft (/konto/plan). Alles kommt aus lib/plaene.ts (Plan, Startphase,
 * Gründer-Plus, Grenzen) und aus den echten Zählern (Tutor-Fragen heute, Stapel diesen Monat). Funktionen, deren
 * Feature-Schalter für die Person aus ist, fallen weg. Duo und Schularbeits-Pass gibt es noch nicht: nur „Preis folgt“.
 */

export type Etikett = { art: "aktiv" | "ablauf" | "inklusive" | "zu"; text: string };
export type Vorschau = "fragen" | "foto" | "muendlich" | "uebungen" | "probetest" | "matura" | "podcast" | "stapel" | "mehr_seiten" | "nochmal";
export type Gruppe = "Tutor" | "Üben" | "Hören & Hochladen";

export type PlusKachel = {
  schluessel: string;
  gruppe: Gruppe;
  name: string;
  text: string;
  vorschau: Vorschau;
  frei: boolean;
  etikett: Etikett;
  /** echter Verbrauch, z. B. „heute 7 von 50“ */
  nutzung: string | null;
  /** Grenze statt Funktion (Tutor-Fragen, Stapel): Wert im Plus-Plan für die Vorschau */
  zahl?: number;
};

export type GrundZeile = { ikon: IkonName; name: string; nutzung: string | null; verbrauch?: string };

export type Segment = { name: string; unter: string; art: "voll" | "halb" | "leise"; p?: number };

/** Welcher Plan ist „Dein Plan“ (für die Markierung oben) */
export type MeinPlan = "gratis" | "plus" | "zeile" | "keiner";

export type Mitgliedschaft = {
  admin: boolean;
  zustand: "startphase" | "gruender" | "plus" | "gratis" | "anderer" | "admin";
  mein: MeinPlan;
  /** Name und Quelle des Plans (Testmarken data-plan-name / data-plan-quelle) */
  planName: string;
  planQuelle: string;
  kopf: { vor: string; mark: string; nach: string; text: string };
  gratisListe: string[];
  plusListe: string[];
  plus: { unter: string; etikett: Etikett; stempel: boolean; knopf: string | null };
  zeit: { tage: number; tageText: string; segmente: Segment[] } | null;
  kacheln: PlusKachel[];
  grund: GrundZeile[];
  aktivBis: string | null;
};

const SCHALTER_FUER: Record<Funktion | "tutor_fragen_tag" | "stapel_pro_monat", SchalterSchluessel[]> = {
  tutor_fragen_tag: ["ki_tutor"],
  tutor_foto: ["ki_tutor"],
  tutor_muendlich: ["ki_tutor"],
  ki_uebungen: ["uebungen"],
  probetest: ["uebungen"],
  matura: ["uebungen", "matura"],
  podcast: ["podcast"],
  stapel_pro_monat: ["mitschriften"],
  stapel_mehr_seiten: ["mitschriften"],
  stapel_nochmal: ["mitschriften"],
};

const KACHEL_TEXT: Record<Funktion, { name: string; text: string; gruppe: Gruppe; vorschau: Vorschau }> = {
  tutor_foto: { name: "Fotos im Tutor", text: "Heft, Arbeitsblatt oder Tafel fotografieren und fragen.", gruppe: "Tutor", vorschau: "foto" },
  tutor_muendlich: { name: "Mündlich abfragen", text: "Laut erklären, der Tutor hört zu und fragt nach.", gruppe: "Tutor", vorschau: "muendlich" },
  ki_uebungen: { name: "Eigene Übungen mit KI", text: "Übungen und Lernkarten zu deinem Stoff.", gruppe: "Üben", vorschau: "uebungen" },
  probetest: { name: "Probetests", text: "Wie eine echte Schularbeit, mit Lösungen.", gruppe: "Üben", vorschau: "probetest" },
  matura: { name: "Matura-Training", text: "Aufgaben im Format der Matura.", gruppe: "Üben", vorschau: "matura" },
  podcast: { name: "Podcasts", text: "Deinen Stoff anhören, im Bus oder im Bett.", gruppe: "Hören & Hochladen", vorschau: "podcast" },
  stapel_mehr_seiten: { name: "Übungen beim Hochladen", text: "Aus deinem Stoff baut Prepped auch Übungen und Probetests.", gruppe: "Hören & Hochladen", vorschau: "mehr_seiten" },
  stapel_nochmal: { name: "Nochmal mit Hinweis", text: "Ein Thema mit deinem Hinweis neu bauen lassen.", gruppe: "Hören & Hochladen", vorschau: "nochmal" },
};

const tag = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const tageZwischen = (von: string, bis: string) => Math.max(0, Math.round((tag(bis) - tag(von)) / 86_400_000));
const naechsterTag = (iso: string) => new Date(tag(iso) + 86_400_000).toISOString().slice(0, 10);
const anteil = (von: string, jetzt: string, bis: string) => {
  const ganz = tag(bis) - tag(von);
  if (ganz <= 0) return 50;
  return Math.min(96, Math.max(4, Math.round(((tag(jetzt) - tag(von)) / ganz) * 100)));
};

/** Etikett für etwas, das gerade frei ist – je nachdem, woher und bis wann */
function aktivEtikett(stand: PlanStand, heute: string): Etikett {
  if (stand.quelle === "admin" || !stand.bis) return { art: "inklusive", text: "inklusive" };
  const d = datumDeutsch(stand.bis);
  if (stand.quelle === "startphase") return { art: "aktiv", text: `aktiv bis ${d}` };
  if (stand.quelle === "gruender" || tageZwischen(heute, stand.bis) <= 30) return { art: "ablauf", text: `läuft ab am ${d}` };
  return { art: "aktiv", text: `aktiv bis ${d}` };
}

const ZU: Etikett = { art: "zu", text: "noch nicht freigeschaltet" };

export async function mitgliedschaftLaden(ich: AktuellerNutzer): Promise<Mitgliedschaft> {
  const heute = heuteInWien();
  const [stand, gratis, plusPlan, an] = await Promise.all([kontoPlan(ich), planNach("gratis"), planNach("plus"), aktiveFunktionen(ich)]);
  const admin = stand.quelle === "admin";
  const [fragen, tageslimit, stapel, [konto], [zuweisung]] = await Promise.all([
    admin ? 0 : fragenHeute(ich.id),
    admin ? 0 : tageslimitFuer(ich.id),
    admin ? 0 : stapelDiesenMonat(ich.id),
    stand.startphase.aktiv ? db.select({ am: user.createdAt }).from(user).where(eq(user.id, ich.id)) : Promise.resolve([]),
    stand.quelle === "zuweisung" ? zuweisungenVon(ich.id) : Promise.resolve([]),
  ]);

  const gf = (gratis?.flags ?? {}) as Record<string, boolean>;
  const gl = (gratis?.limits ?? {}) as Record<string, number>;
  const pl = (plusPlan?.limits ?? {}) as Record<string, number>;
  const sichtbar = (k: keyof typeof SCHALTER_FUER) => SCHALTER_FUER[k].every((s) => an.has(s));
  const aktiv = aktivEtikett(stand, heute);
  const monat = new Intl.DateTimeFormat("de-AT", { month: "long", timeZone: ZEITZONE }).format(new Date());
  const tutorAn = sichtbar("tutor_fragen_tag");
  const stapelAn = sichtbar("stapel_pro_monat");
  const fragenText = admin ? null : `heute ${fragen} von ${tageslimit}`;
  const stapelText = admin ? null : `${monat}: ${stapel} von ${stand.limits.stapel_pro_monat}`;

  /* ---------- Plus-Kacheln: Grenzen, die Plus erhöht, und Funktionen, die Gratis nicht hat ---------- */
  const kacheln: PlusKachel[] = [];
  const tutorPlus = (pl.tutor_fragen_tag ?? 0) > (gl.tutor_fragen_tag ?? 0);
  const stapelPlus = (pl.stapel_pro_monat ?? 0) > (gl.stapel_pro_monat ?? 0);
  if (tutorAn && tutorPlus) {
    const frei = stand.limits.tutor_fragen_tag >= pl.tutor_fragen_tag;
    kacheln.push({
      schluessel: "tutor_fragen_tag",
      gruppe: "Tutor",
      name: `${pl.tutor_fragen_tag} Tutor-Fragen am Tag`,
      text: `Statt ${gl.tutor_fragen_tag}. Für lange Abende vor der Schularbeit.`,
      vorschau: "fragen",
      zahl: pl.tutor_fragen_tag,
      frei,
      etikett: frei ? aktiv : ZU,
      nutzung: frei ? fragenText : null,
    });
  }
  for (const f of FUNKTIONS_LISTE) {
    if (gf[f] || !sichtbar(f)) continue;
    const t = KACHEL_TEXT[f];
    kacheln.push({ schluessel: f, ...t, frei: stand.flags[f], etikett: stand.flags[f] ? aktiv : ZU, nutzung: null });
    // die Stapel-Grenze gehört zu „Hören & Hochladen“, gleich nach den Podcasts
    if (f === "podcast" && stapelAn && stapelPlus) kacheln.push(stapelKachel());
  }
  if (stapelAn && stapelPlus && !kacheln.some((k) => k.schluessel === "stapel_pro_monat")) kacheln.push(stapelKachel());
  function stapelKachel(): PlusKachel {
    const frei = stand.limits.stapel_pro_monat >= pl.stapel_pro_monat;
    return {
      schluessel: "stapel_pro_monat",
      gruppe: "Hören & Hochladen",
      name: `${pl.stapel_pro_monat} Lernstapel im Monat`,
      text: `Statt ${gl.stapel_pro_monat}. Bis zu ${pl.stapel_max_dateien} Dateien pro Stapel.`,
      vorschau: "stapel",
      zahl: pl.stapel_pro_monat,
      frei,
      etikett: frei ? aktiv : ZU,
      nutzung: frei ? stapelText : null,
    };
  }
  const tutorFrei = kacheln.find((k) => k.schluessel === "tutor_fragen_tag")?.frei ?? false;
  const stapelFrei = kacheln.find((k) => k.schluessel === "stapel_pro_monat")?.frei ?? false;

  /* ---------- Grundpaket ---------- */
  const grund: GrundZeile[] = [];
  if (tutorAn) grund.push({ ikon: "tutor", name: `KI-Tutor, ${gl.tutor_fragen_tag ?? 10} Fragen am Tag`, nutzung: tutorFrei ? null : fragenText, verbrauch: "tutor" });
  if (stapelAn) grund.push({ ikon: "stoff", name: `${gl.stapel_pro_monat ?? 3} Lernstapel im Monat`, nutzung: stapelFrei ? null : stapelText, verbrauch: "stapel" });
  grund.push({ ikon: "karten", name: "Lernseiten und Lernkarten", nutzung: null });
  if (an.has("pruefungen")) grund.push({ ikon: "liste", name: "Checkliste vor jeder Schularbeit", nutzung: null });
  for (const f of FUNKTIONS_LISTE) if (gf[f] && sichtbar(f)) grund.push({ ikon: "haken", name: FUNKTIONEN[f].name, nutzung: null });
  const mitSonst = [an.has("gruppen") && "Gruppen", an.has("challenges") && "Challenges", an.has("pruefungen") && "Kalender"].filter(Boolean) as string[];
  if (mitSonst.length) grund.push({ ikon: "personen", name: mitSonst.join(", "), nutzung: null });

  /* ---------- Listen in den Paketkarten ---------- */
  const gratisListe = [
    tutorAn && `KI-Tutor, ${gl.tutor_fragen_tag ?? 10} Fragen am Tag`,
    stapelAn && `${gl.stapel_pro_monat ?? 3} Lernstapel im Monat`,
    "Lernseiten und Lernkarten",
    mitSonst.length ? `Checkliste, ${mitSonst.join(", ")}` : null,
  ].filter(Boolean) as string[];
  const ueben = [!gf.ki_uebungen && sichtbar("ki_uebungen") && "KI-Übungen", !gf.probetest && sichtbar("probetest") && "Probetest", !gf.matura && sichtbar("matura") && "Matura"].filter(Boolean);
  const hoeren = [!gf.podcast && sichtbar("podcast") && "Podcasts", stapelAn && stapelPlus && `${pl.stapel_pro_monat} Lernstapel`].filter(Boolean);
  const plusListe = [
    tutorAn && tutorPlus && `Tutor: ${pl.tutor_fragen_tag} Fragen am Tag`,
    tutorAn && (!gf.tutor_foto || !gf.tutor_muendlich) && "Fotos und mündlich im Tutor",
    ueben.length > 0 && ueben.join(", "),
    hoeren.length > 0 && hoeren.join(", "),
  ].filter(Boolean) as string[];

  /* ---------- Welcher Plan, Kopf, Plus-Karte ---------- */
  const sp = stand.startphase;
  const gb = gruenderBis(sp);
  const istPlus = stand.plan.schluessel === "plus";
  let quelleText = "";
  if (stand.quelle === "zuweisung" && zuweisung)
    quelleText =
      zuweisung.z.grund === "code" ? "Einlösecode" : zuweisung.z.zielArt === "schule" ? "über deine Schule" : zuweisung.z.zielArt === "klasse" ? "über deine Klasse" : "vom Admin zugewiesen";
  const bisText = stand.bis ? ` · bis ${datumDeutsch(stand.bis)}` : "";

  let zustand: Mitgliedschaft["zustand"];
  let mein: MeinPlan;
  let planName = stand.plan.name;
  let planQuelle = "";
  let kopf: Mitgliedschaft["kopf"];
  const offen = kacheln.filter((k) => !k.frei).length;
  if (admin) {
    zustand = "admin";
    mein = "zeile";
    planName = "Admin";
    planQuelle = "Als Admin ist alles frei";
    kopf = { vor: "Als Admin ist ", mark: "alles", nach: " frei.", text: "Du siehst hier, was Schüler:innen und Lehrkräfte in ihrem Plan haben." };
  } else if (stand.quelle === "startphase") {
    zustand = "startphase";
    mein = "gratis";
    planName = "Gratis";
    planQuelle = `Startphase · Plus offen bis ${datumDeutsch(sp.bis)}`;
    const danach = stand.gruender && gb ? ` Danach hast du als Gründer:in noch ${sp.gruenderMonate === 1 ? "einen Monat" : `${sp.gruenderMonate} Monate`} Plus.` : "";
    kopf = { vor: "Gerade ist ", mark: "alles", nach: " drin.", text: `Startphase: Plus ist bis ${datumDeutsch(sp.bis)} für alle offen.${danach}` };
  } else if (stand.quelle === "gruender") {
    zustand = "gruender";
    mein = "plus";
    planQuelle = `Gründer-Plus${bisText}`;
    kopf = { vor: "Du hast ", mark: "Plus", nach: ".", text: `Dein Gründer-Plus läuft ab am ${datumDeutsch(stand.bis!)}. Danach bist du wieder bei Gratis.` };
  } else if (istPlus) {
    zustand = "plus";
    mein = "plus";
    planQuelle = `${quelleText || "Plus"}${bisText}`;
    kopf = {
      vor: "Du hast ",
      mark: "Plus",
      nach: ".",
      text: stand.bis ? `Dein Plus (${quelleText || "zugewiesen"}) gilt bis ${datumDeutsch(stand.bis)}. Danach bist du wieder bei Gratis.` : `Dein Plus (${quelleText || "zugewiesen"}) läuft ohne Ablauf.`,
    };
  } else if (stand.quelle === "gratis") {
    zustand = "gratis";
    mein = "gratis";
    planQuelle = "ohne Ablauf";
    kopf = {
      vor: "Dein Plan: ",
      mark: "Gratis",
      nach: ".",
      text: offen ? `Das Grundpaket bleibt. ${offen} Plus-${offen === 1 ? "Funktion ist" : "Funktionen sind"} gerade nicht freigeschaltet.` : "Das Grundpaket bleibt.",
    };
  } else {
    // Schul-Plan, Gruppen-Pass oder ein anderer zugewiesener Plan: steht als Zeile unter den Paketen
    zustand = "anderer";
    mein = "zeile";
    planQuelle = `${stand.grund || quelleText || "zugewiesen"}${bisText}`;
    kopf = { vor: "Du hast ", mark: stand.plan.name, nach: ".", text: `${stand.grund || stand.plan.name}: alles aus Plus ist für dich frei${stand.bis ? `, bis ${datumDeutsch(stand.bis)}` : ""}.` };
  }

  const plus: Mitgliedschaft["plus"] =
    zustand === "startphase"
      ? { unter: `bis ${datumDeutsch(sp.bis)} für alle offen`, etikett: aktiv, stempel: true, knopf: null }
      : mein === "plus"
        ? { unter: zustand === "gruender" ? "Gründer-Plus, geschenkt" : quelleText || "zugewiesen", etikett: aktiv, stempel: false, knopf: stand.bis ? `Aktiv bis ${datumDeutsch(stand.bis)}` : "Aktiv" }
        : zustand === "gratis"
          ? { unter: "als Abo · Details folgen", etikett: ZU, stempel: false, knopf: null }
          : { unter: `in ${admin ? "deinem Konto" : stand.plan.name} enthalten`, etikett: { art: "inklusive", text: "inklusive" }, stempel: false, knopf: "Ist schon dabei" };

  /* ---------- Zeitleiste: nur in der Startphase oder solange Gründer-Plus läuft ---------- */
  let zeit: Mitgliedschaft["zeit"] = null;
  if (zustand === "startphase") {
    const seit = konto?.am ? heuteInWien(konto.am) : heute;
    const segmente: Segment[] = [{ name: "Startphase", unter: `bis ${datumDeutsch(sp.bis)} · alles offen`, art: "halb", p: anteil(seit < sp.bis ? seit : heute, heute, sp.bis) }];
    if (stand.gruender && gb) segmente.push({ name: "Gründer-Plus", unter: `${datumDeutsch(naechsterTag(sp.bis))}–${datumDeutsch(gb)} · für dich`, art: "leise" });
    segmente.push({ name: "Danach", unter: "Gratis oder Plus", art: "leise" });
    zeit = { tage: sp.tageRest, tageText: sp.tageRest === 1 ? "Tag alles offen" : "Tage alles offen", segmente };
  } else if (zustand === "gruender" && stand.bis) {
    const tage = tageZwischen(heute, stand.bis);
    zeit = {
      tage,
      tageText: tage === 1 ? "Tag Plus übrig" : "Tage Plus übrig",
      segmente: [
        { name: "Startphase", unter: "vorbei", art: "voll" },
        { name: "Gründer-Plus", unter: `läuft ab am ${datumDeutsch(stand.bis)}`, art: "halb", p: anteil(sp.bis, heute, stand.bis) },
        { name: "Danach", unter: "Gratis oder Plus", art: "leise" },
      ],
    };
  }

  return {
    admin,
    zustand,
    mein,
    planName,
    planQuelle,
    kopf,
    gratisListe,
    plusListe,
    plus,
    zeit,
    kacheln,
    grund,
    aktivBis: aktiv.art === "inklusive" ? null : stand.bis,
  };
}
