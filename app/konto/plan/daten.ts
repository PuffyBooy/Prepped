import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { tageslimitFuer } from "@/lib/einstellungen";
import { gruenderBis, planNach, zuweisungenVon, type PlanStand } from "@/lib/plaene";
import { FUNKTIONS_LISTE, type Funktion } from "@/lib/plaene-katalog";
import { aktiveFunktionen, type SchalterSchluessel } from "@/lib/schalter";
import { stapelDiesenMonat } from "@/lib/stoff-bau";
import { fragenHeute } from "@/lib/tutor";
import type { AktuellerNutzer } from "@/lib/session";
import { heuteInWien, ZEITZONE } from "@/lib/zeit";
import type { IkonName } from "@/components/Ikon";
import { kontoPlan } from "../konto-daten";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import { TEXTE } from "./texte";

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

/** Gruppe und Vorschau je Funktion; Name und Text in ./texte.ts (kacheln) */
const KACHEL_ART: Record<Funktion, { gruppe: Gruppe; vorschau: Vorschau }> = {
  tutor_foto: { gruppe: "Tutor", vorschau: "foto" },
  tutor_muendlich: { gruppe: "Tutor", vorschau: "muendlich" },
  ki_uebungen: { gruppe: "Üben", vorschau: "uebungen" },
  probetest: { gruppe: "Üben", vorschau: "probetest" },
  matura: { gruppe: "Üben", vorschau: "matura" },
  podcast: { gruppe: "Hören & Hochladen", vorschau: "podcast" },
  stapel_mehr_seiten: { gruppe: "Hören & Hochladen", vorschau: "mehr_seiten" },
  stapel_nochmal: { gruppe: "Hören & Hochladen", vorschau: "nochmal" },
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
function aktivEtikett(stand: PlanStand, heute: string, t: (typeof TEXTE)["de"]): Etikett {
  if (stand.quelle === "admin" || !stand.bis) return { art: "inklusive", text: t.inklusive };
  const d = t.datum(stand.bis);
  if (stand.quelle === "startphase") return { art: "aktiv", text: t.aktivBis(d) };
  if (stand.quelle === "gruender" || tageZwischen(heute, stand.bis) <= 30) return { art: "ablauf", text: t.laeuftAb(d) };
  return { art: "aktiv", text: t.aktivBis(d) };
}

export async function mitgliedschaftLaden(ich: AktuellerNutzer, sprache: Sprache = "de"): Promise<Mitgliedschaft> {
  const t = TEXTE[sprache];
  const datumDeutsch = t.datum;
  const ZU: Etikett = { art: "zu", text: t.nochNichtFrei };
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
  const aktiv = aktivEtikett(stand, heute, t);
  const monat = new Intl.DateTimeFormat(SPRACHEN[sprache].intl, { month: "long", timeZone: ZEITZONE }).format(new Date());
  const tutorAn = sichtbar("tutor_fragen_tag");
  const stapelAn = sichtbar("stapel_pro_monat");
  const fragenText = admin ? null : t.fragenHeute(fragen, tageslimit);
  const stapelText = admin ? null : t.stapelMonat(monat, stapel, stand.limits.stapel_pro_monat);

  /* ---------- Plus-Kacheln: Grenzen, die Plus erhöht, und Funktionen, die Gratis nicht hat ---------- */
  const kacheln: PlusKachel[] = [];
  const tutorPlus = (pl.tutor_fragen_tag ?? 0) > (gl.tutor_fragen_tag ?? 0);
  const stapelPlus = (pl.stapel_pro_monat ?? 0) > (gl.stapel_pro_monat ?? 0);
  if (tutorAn && tutorPlus) {
    const frei = stand.limits.tutor_fragen_tag >= pl.tutor_fragen_tag;
    kacheln.push({
      schluessel: "tutor_fragen_tag",
      gruppe: "Tutor",
      name: t.tutorFragen(pl.tutor_fragen_tag),
      text: t.tutorStatt(gl.tutor_fragen_tag),
      vorschau: "fragen",
      zahl: pl.tutor_fragen_tag,
      frei,
      etikett: frei ? aktiv : ZU,
      nutzung: frei ? fragenText : null,
    });
  }
  for (const f of FUNKTIONS_LISTE) {
    if (gf[f] || !sichtbar(f)) continue;
    kacheln.push({ schluessel: f, ...t.kacheln[f], ...KACHEL_ART[f], frei: stand.flags[f], etikett: stand.flags[f] ? aktiv : ZU, nutzung: null });
    // die Stapel-Grenze gehört zu „Hören & Hochladen“, gleich nach den Podcasts
    if (f === "podcast" && stapelAn && stapelPlus) kacheln.push(stapelKachel());
  }
  if (stapelAn && stapelPlus && !kacheln.some((k) => k.schluessel === "stapel_pro_monat")) kacheln.push(stapelKachel());
  function stapelKachel(): PlusKachel {
    const frei = stand.limits.stapel_pro_monat >= pl.stapel_pro_monat;
    return {
      schluessel: "stapel_pro_monat",
      gruppe: "Hören & Hochladen",
      name: t.stapelName(pl.stapel_pro_monat),
      text: t.stapelStatt(gl.stapel_pro_monat, pl.stapel_max_dateien),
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
  if (tutorAn) grund.push({ ikon: "tutor", name: t.kiTutor(gl.tutor_fragen_tag ?? 10), nutzung: tutorFrei ? null : fragenText, verbrauch: "tutor" });
  if (stapelAn) grund.push({ ikon: "stoff", name: t.stapelName(gl.stapel_pro_monat ?? 3), nutzung: stapelFrei ? null : stapelText, verbrauch: "stapel" });
  grund.push({ ikon: "karten", name: t.lernseiten, nutzung: null });
  if (an.has("pruefungen")) grund.push({ ikon: "liste", name: t.checkliste, nutzung: null });
  for (const f of FUNKTIONS_LISTE) if (gf[f] && sichtbar(f)) grund.push({ ikon: "haken", name: t.funktionen[f], nutzung: null });
  const mitSonst = [an.has("gruppen") && t.sonst.gruppen, an.has("challenges") && t.sonst.challenges, an.has("pruefungen") && t.sonst.kalender].filter(Boolean) as string[];
  if (mitSonst.length) grund.push({ ikon: "personen", name: mitSonst.join(", "), nutzung: null });

  /* ---------- Listen in den Paketkarten ---------- */
  const gratisListe = [
    tutorAn && t.kiTutor(gl.tutor_fragen_tag ?? 10),
    stapelAn && t.stapelName(gl.stapel_pro_monat ?? 3),
    t.lernseiten,
    mitSonst.length ? t.checklisteUnd(mitSonst.join(", ")) : null,
  ].filter(Boolean) as string[];
  const ueben = [!gf.ki_uebungen && sichtbar("ki_uebungen") && t.kiUebungen, !gf.probetest && sichtbar("probetest") && t.probetest, !gf.matura && sichtbar("matura") && t.matura].filter(Boolean);
  const hoeren = [!gf.podcast && sichtbar("podcast") && t.podcasts, stapelAn && stapelPlus && t.lernstapel(pl.stapel_pro_monat)].filter(Boolean);
  const plusListe = [
    tutorAn && tutorPlus && t.tutorPlus(pl.tutor_fragen_tag),
    tutorAn && (!gf.tutor_foto || !gf.tutor_muendlich) && t.fotosMuendlich,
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
      zuweisung.z.grund === "code" ? t.quelle.code : zuweisung.z.zielArt === "schule" ? t.quelle.schule : zuweisung.z.zielArt === "klasse" ? t.quelle.klasse : t.quelle.admin;
  const bisText = stand.bis ? t.bis(datumDeutsch(stand.bis)) : "";

  let zustand: Mitgliedschaft["zustand"];
  let mein: MeinPlan;
  let planName = t.planName(stand.plan.name);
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
    planName = t.gratis;
    planQuelle = t.startQuelle(datumDeutsch(sp.bis));
    const danach = stand.gruender && gb ? t.danach(sp.gruenderMonate) : "";
    kopf = t.kopfStart(datumDeutsch(sp.bis), danach);
  } else if (stand.quelle === "gruender") {
    zustand = "gruender";
    mein = "plus";
    planQuelle = t.gruenderQuelle(bisText);
    kopf = t.duHast("Plus", t.gruenderText(datumDeutsch(stand.bis!)));
  } else if (istPlus) {
    zustand = "plus";
    mein = "plus";
    planQuelle = `${quelleText || "Plus"}${bisText}`;
    kopf = t.duHast("Plus", stand.bis ? t.plusBis(quelleText || t.zugewiesen, datumDeutsch(stand.bis)) : t.plusOhne(quelleText || t.zugewiesen));
  } else if (stand.quelle === "gratis") {
    zustand = "gratis";
    mein = "gratis";
    planQuelle = t.ohneAblauf;
    kopf = t.kopfGratis(offen);
  } else {
    // Schul-Plan, Gruppen-Pass oder ein anderer zugewiesener Plan: steht als Zeile unter den Paketen
    zustand = "anderer";
    mein = "zeile";
    planQuelle = `${stand.grund || quelleText || t.zugewiesen}${bisText}`;
    kopf = t.duHast(planName, t.andererText(stand.grund || planName, stand.bis ? datumDeutsch(stand.bis) : null));
  }

  const plus: Mitgliedschaft["plus"] =
    zustand === "startphase"
      ? { unter: t.plusStartUnter(datumDeutsch(sp.bis)), etikett: aktiv, stempel: true, knopf: null }
      : mein === "plus"
        ? { unter: zustand === "gruender" ? t.gruenderGeschenkt : quelleText || t.zugewiesen, etikett: aktiv, stempel: false, knopf: t.aktivKnopf(stand.bis ? datumDeutsch(stand.bis) : null) }
        : zustand === "gratis"
          ? { unter: t.alsAbo, etikett: ZU, stempel: false, knopf: null }
          : { unter: admin ? "in deinem Konto enthalten" : t.enthalten(planName), etikett: { art: "inklusive", text: t.inklusive }, stempel: false, knopf: t.istDabei };

  /* ---------- Zeitleiste: nur in der Startphase oder solange Gründer-Plus läuft ---------- */
  let zeit: Mitgliedschaft["zeit"] = null;
  if (zustand === "startphase") {
    const seit = konto?.am ? heuteInWien(konto.am) : heute;
    const segmente: Segment[] = [{ name: t.startphase, unter: t.startSegment(datumDeutsch(sp.bis)), art: "halb", p: anteil(seit < sp.bis ? seit : heute, heute, sp.bis) }];
    if (stand.gruender && gb) segmente.push({ name: t.gruenderPlus, unter: t.gruenderSegment(datumDeutsch(naechsterTag(sp.bis)), datumDeutsch(gb)), art: "leise" });
    segmente.push({ name: t.danachName, unter: t.gratisOderPlus, art: "leise" });
    zeit = { tage: sp.tageRest, tageText: t.tageOffen(sp.tageRest), segmente };
  } else if (zustand === "gruender" && stand.bis) {
    const tage = tageZwischen(heute, stand.bis);
    zeit = {
      tage,
      tageText: t.tagePlus(tage),
      segmente: [
        { name: t.startphase, unter: t.vorbei, art: "voll" },
        { name: t.gruenderPlus, unter: t.laeuftAb(datumDeutsch(stand.bis)), art: "halb", p: anteil(sp.bis, heute, stand.bis) },
        { name: t.danachName, unter: t.gratisOderPlus, art: "leise" },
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
