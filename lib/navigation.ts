import type { SymbolName } from "@/components/nav/Symbol";
import type { Rolle } from "@/lib/session";
import { pfadAn } from "@/lib/funktion-pfade";
import { gruppenPfad } from "@/lib/kurz-id";

/**
 * Die Navigation pro Rolle (Etappe 1). Nur Daten – die Kopfzeile
 * (components/Kopfzeile.tsx) zeigt sie breit oben, die Leiste unten (components/nav/UntenLeiste.tsx) am Handy.
 *
 * Schüler:      Heute | Lernen ▾ | [+ Hochladen] | Gruppen ▾ | Tutor | Konto ▾      Handy unten: Heute · Lernen · (+) · Gruppen · Tutor
 * Lehrkraft:    Unterricht ▾ | Baukasten ▾ | Abgaben | Postfach | Tutor | Konto ▾  Handy unten: Unterricht · Baukasten · Abgaben · Tutor
 * Admin:        wie Lehrkraft, dazu „Admin“ (Seitenleiste in lib/admin-menue.ts; am Handy unten ein Blatt mit den Bereichen)
 * Schul-Admin:  wie Lehrkraft, dazu „Schule ▾“ – die Rolle gibt es noch nicht (Etappe 2), das Menü ist vorbereitet.
 *
 * Jeder Eintrag zeigt auf eine Seite, die es gibt. Was erst in späteren Etappen kommt (Lernkarten-Übersicht, Schule im
 * Konto, Vorlagen …), fehlt bis dahin. Die Gruppen-Seiten (/gruppen…) kommen mit dem Gruppen-Teil von Etappe 1.
 */

/** unter: zweite Zeile im Aufklapp-Menü (klein, grau) – am Handy weggelassen */
export type NavEintrag = { href: string; text: string; kurz?: string; symbol: SymbolName; zahl?: number; unter?: string };
export type NavAbschnitt = { titel?: string; eintraege: NavEintrag[] };
/** link: ein Ziel · menue: klappt auf (breit) bzw. öffnet ein Blatt (Handy) · hochladen: der hervorgehobene Knopf */
export type NavPunkt =
  | ({ art: "link"; id: string } & NavEintrag)
  | ({ art: "hochladen"; id: string } & NavEintrag)
  | {
      art: "menue";
      id: string;
      text: string;
      kurz?: string;
      symbol: SymbolName;
      zahl?: number;
      abschnitte: NavAbschnitt[];
      /** weitere Pfade, die zu diesem Menü gehören (z. B. die Fachseiten /mathematik/… zu „Lernen“) */
      auch?: string[];
    };

export type NavGruppe = { id: number; name: string; kurzId: string; art?: string };
export type NavZahlen = { offeneAbgaben: number; postfachNeu: number; zurFreigabe: number };
export type Navigation = { oben: NavPunkt[]; unten: NavPunkt[]; konto: NavEintrag[] };

/** Rolle „Schul-Admin“ (Etappe 2). Solange es sie nicht gibt, bleibt das Menü „Schule“ verborgen. */
const SCHUL_ADMIN_ROLLE = "schuladmin";
export const istSchulAdmin = (rolle: string) => rolle === SCHUL_ADMIN_ROLLE;

/** Adressen der Gruppen (Etappe 1, Gruppen-Teil) */
export const GRUPPEN = { liste: "/gruppen", neu: "/gruppen/neu", beitreten: "/gruppen/beitreten", eine: (g: { name: string; kurzId: string }) => gruppenPfad(g) };

/** Die Ziele eines Menüs, z. B. um festzustellen, ob man gerade „darin“ ist */
export const menueHrefs = (p: NavPunkt) => (p.art === "menue" ? [...p.abschnitte.flatMap((a) => a.eintraege.map((e) => e.href)), ...(p.auch ?? [])] : [p.href]);

function lernen(z: NavZahlen, fachPfade: string[], selbst: boolean): NavPunkt {
  return {
    art: "menue",
    id: "lernen",
    auch: fachPfade,
    text: "Lernen",
    symbol: "faecher",
    zahl: z.offeneAbgaben,
    abschnitte: [
      {
        eintraege: [
          { href: "/faecher", text: "Alle Fächer", symbol: "faecher" },
          { href: "/pruefungen", text: "Prüfungen & Kalender", kurz: "Prüfungen", symbol: "pruefungen" },
          { href: "/abgaben", text: "Abgaben", symbol: "abgaben", zahl: z.offeneAbgaben },
          { href: "/uebungen", text: "Übungen", symbol: "ziel" },
          { href: "/uebungen/fehlerheft", text: "Fehlerheft", symbol: "stift" },
          { href: "/uebungen/matura", text: "Matura", symbol: "matura" },
          // Etappe 14 (Schalter probeschularbeit, notenrechner, tagesziel – lib/funktion-pfade.ts blendet sie sonst aus)
          { href: "/uebungen/probeschularbeit", text: "Probeschularbeit", symbol: "uhr" },
          { href: "/uebungen/notenrechner", text: "Notenrechner", symbol: "liste" },
          { href: "/uebungen/dranbleiben", text: "Dranbleiben", symbol: "flagge" },
          { href: "/formelsammlung", text: "Formelsammlung", symbol: "formel" },
          { href: "/merkzettel", text: "Merkzettel", symbol: "stern" },
          // Selbst bauen (Schalter selbst_bauen – lib/funktion-pfade.ts blendet es sonst aus): selbst gebaute Lernseiten
          ...(selbst ? [{ href: "/hochladen/meins", text: "Mein Stoff", symbol: "hochladen" as const }] : []),
        ],
      },
    ],
  };
}

/**
 * Gruppen ▾ in zwei Abschnitten: „Zusammen lernen“ (eigene Gruppen, gründen, mit Code beitreten) und „Schule“
 * (Klasse, Kurse, Frage an die Lehrkraft) – jeweils mit einer Zeile Erklärung. „Meine Klasse“ nur, wenn es eine gibt.
 */
function gruppen(meine: NavGruppe[], mitLehrkraft: boolean): NavPunkt {
  const klassen = meine.filter((g) => g.art === "klasse");
  const klasse: NavEintrag[] =
    klassen.length === 1
      ? [{ href: GRUPPEN.eine(klassen[0]), text: "Meine Klasse", unter: "Deine Schulklasse und ihre Termine", symbol: "schule" }]
      : klassen.length > 1
        ? [{ href: `${GRUPPEN.liste}#klassen`, text: "Meine Klassen", unter: "Deine Schulklassen und ihre Termine", symbol: "schule" }]
        : [];
  return {
    art: "menue",
    id: "gruppen",
    text: "Gruppen",
    symbol: "klassen",
    abschnitte: [
      {
        titel: "Zusammen lernen",
        eintraege: [
          { href: GRUPPEN.liste, text: "Meine Gruppen", unter: "Lerngruppen mit Freund:innen", symbol: "personen" },
          { href: GRUPPEN.neu, text: "Gruppe gründen", kurz: "Gründen", unter: "Du lädst die anderen ein", symbol: "plus" },
          { href: GRUPPEN.beitreten, text: "Mit Code beitreten", kurz: "Mit Code", unter: "Code von Gruppe oder Lehrkraft", symbol: "einladungen" },
        ],
      },
      {
        titel: "Schule",
        eintraege: [
          ...klasse,
          { href: "/kurse", text: "Meine Kurse", unter: "Fächer mit Stoff & Abgaben der Lehrkraft", symbol: "kurse" },
          ...(mitLehrkraft ? [{ href: "/fragen", text: "Frage an die Lehrkraft", kurz: "Frage stellen", unter: "Was im Unterricht unklar war", symbol: "frage" as const }] : []),
        ],
      },
    ],
  };
}

const unterricht: NavPunkt = {
  art: "menue",
  id: "unterricht",
  text: "Unterricht",
  symbol: "kurse",
  abschnitte: [
    {
      eintraege: [
        { href: "/unterricht#klassen", text: "Meine Klassen", symbol: "klassen" },
        { href: "/unterricht#kurse", text: "Meine Kurse", symbol: "kurse" },
        { href: "/unterricht/termine", text: "Prüfungen & Termine", kurz: "Termine", symbol: "termine" },
        { href: "/pruefungen", text: "Alle Prüfungen", kurz: "Prüfungen", symbol: "pruefungen" },
        { href: "/unterricht/einladungen", text: "Schüler einladen", symbol: "einladungen" },
      ],
    },
  ],
};

function stoff(z: NavZahlen): NavPunkt {
  return {
    art: "menue",
    id: "stoff",
    // „Baukasten“: ein Name für Menü, Seite (/unterricht/stoff) und Editor (/baukasten/<seite>)
    text: "Baukasten",
    symbol: "stoff",
    zahl: z.zurFreigabe,
    auch: ["/baukasten"],
    abschnitte: [
      {
        eintraege: [
          { href: "/unterricht/stoff#neu", text: "Neues Thema", symbol: "plus" },
          { href: "/unterricht/stoff", text: "Meine Themen", symbol: "stoff" },
          { href: "/unterricht/material", text: "Material", symbol: "material" },
          { href: "/unterricht/einreichungen", text: "Zur Freigabe", symbol: "einreichungen", zahl: z.zurFreigabe },
          { href: "/faecher", text: "Fächer (Schüler-Sicht)", kurz: "Schüler-Sicht", symbol: "faecher" },
          { href: "/merkzettel", text: "Merkzettel", symbol: "stern" },
        ],
      },
    ],
  };
}

/** Menü „Schule“ für Schul-Admins (vorbereitet: zeigt auf die heutigen Admin-Seiten, bis es eigene gibt) */
const schule: NavPunkt = {
  art: "menue",
  id: "schule",
  text: "Schule",
  symbol: "uebersicht",
  abschnitte: [
    {
      eintraege: [
        { href: "/admin", text: "Übersicht", symbol: "uebersicht" },
        { href: "/admin/nutzer", text: "Personen", symbol: "personen" },
        { href: "/admin/klassen", text: "Klassen", symbol: "klassen" },
        { href: GRUPPEN.liste, text: "Gruppen der Schule", kurz: "Gruppen", symbol: "klassen" },
        { href: "/admin/rechtliches", text: "Einstellungen", symbol: "einstellungen" },
      ],
    },
  ],
};

/** Plattform-Admin: am Handy ein Blatt mit den Bereichen der Seitenleiste */
export function adminPunkt(bereiche: { name: string; href: string; symbol: SymbolName }[]): NavPunkt {
  return { art: "menue", id: "admin", text: "Admin", symbol: "einstellungen", abschnitte: [{ eintraege: bereiche.map((b) => ({ href: b.href, text: b.name, symbol: b.symbol })) }] };
}

/**
 * Konto ▾ – Mein Konto · Meine Chats · Merkzettel · Mitgliedschaft · Einstellungen · Hilfe (Abmelden hängt die Kopfzeile an).
 * Konto neu: die früheren „Schnell erreichbar“-Links der Konto-Seite stehen hier.
 */
function konto(rolle: Rolle): NavEintrag[] {
  return [
    { href: "/konto", text: "Mein Konto", symbol: "konto" },
    ...(rolle === "mitglied" ? [{ href: "/chats", text: "Meine Chats", symbol: "tutor" as const }] : []),
    { href: "/merkzettel", text: "Merkzettel", symbol: "stern" },
    // Etappe 9: Einladungs-Programm (Schalter „einladen_programm“, lib/funktion-pfade.ts)
    ...(rolle === "mitglied" ? [{ href: "/freunde", text: "Freunde einladen", symbol: "einladungen" as const }] : []),
    ...(rolle !== "admin" ? [{ href: "/konto/plan", text: "Mitgliedschaft", symbol: "plus" as const }] : []),
    { href: "/konto/darstellung", text: "Einstellungen", symbol: "einstellungen" },
    { href: "/hilfe", text: "Hilfe", symbol: "frage" },
  ];
}

type Daten = {
  zahlen: NavZahlen;
  /** Klassen und Gruppen der Person (Menü „Gruppen“) */
  gruppen: NavGruppe[];
  /** Fachseiten (/mathematik …): gehören für Schüler zu „Lernen“ */
  fachPfade: string[];
  /** Bereiche des Admin-Menüs (Blatt „Admin“ am Handy) */
  adminBereiche: { name: string; href: string; symbol: SymbolName }[];
  /** eingeschaltete Feature-Schalter (lib/schalter.ts aktiveFunktionen); Links zu abgeschalteten Funktionen fallen weg */
  funktionen?: string[];
  /** Schüler:in hat eine Lehrkraft (lib/kurse.ts hatLehrkraft) – sonst kein „Frage an die Lehrkraft“ */
  mitLehrkraft?: boolean;
};

/** Links zu abgeschalteten Funktionen entfernen (lib/funktion-pfade.ts); leere Abschnitte und Menüs fallen mit weg */
function nurAktive(punkte: NavPunkt[], funktionen: string[] | undefined): NavPunkt[] {
  if (!funktionen) return punkte;
  return punkte.flatMap((p): NavPunkt[] => {
    if (p.art !== "menue") return pfadAn(p.href, funktionen) ? [p] : [];
    const abschnitte = p.abschnitte.map((a) => ({ ...a, eintraege: a.eintraege.filter((e) => pfadAn(e.href, funktionen)) })).filter((a) => a.eintraege.length > 0);
    return abschnitte.length ? [{ ...p, abschnitte }] : [];
  });
}

export function navigation(rolle: Rolle | string, daten: Daten): Navigation {
  const nav = navigationRoh(rolle, daten);
  const f = daten.funktionen;
  return { oben: nurAktive(nav.oben, f), unten: nurAktive(nav.unten, f), konto: nav.konto.filter((e) => pfadAn(e.href, f)) };
}

function navigationRoh(rolle: Rolle | string, { zahlen: z, gruppen: meineGruppen, fachPfade, adminBereiche, mitLehrkraft = true, funktionen }: Daten): Navigation {
  const tutor: NavPunkt = { art: "link", id: "tutor", href: "/tutor", text: "Tutor", symbol: "tutor" };
  if (rolle === "mitglied") {
    const heute: NavPunkt = { art: "link", id: "heute", href: "/", text: "Heute", symbol: "start" };
    // Selbst bauen (Schalter selbst_bauen): „+ Hochladen“ baut gleich Lernseiten (/hochladen), sonst wie bisher Mitschriften
    const selbst = Boolean(funktionen?.includes("selbst_bauen"));
    const hoch: NavPunkt = { art: "hochladen", id: "hochladen", href: selbst ? "/hochladen" : "/mitschriften", text: "Hochladen", symbol: "hochladen" };
    const l = lernen(z, fachPfade, selbst);
    const g = gruppen(meineGruppen, mitLehrkraft);
    return { oben: [heute, l, hoch, g, tutor], unten: [heute, l, hoch, g, tutor], konto: konto("mitglied") };
  }
  const st = stoff(z);
  const abgaben: NavPunkt = { art: "link", id: "abgaben", href: "/unterricht/texte", text: "Abgaben", symbol: "abgaben" };
  const postfach: NavPunkt = { art: "link", id: "postfach", href: "/postfach", text: "Postfach", symbol: "postfach", zahl: z.postfachNeu };
  const oben: NavPunkt[] = [unterricht, st, abgaben, postfach, tutor];
  const unten: NavPunkt[] = [unterricht, st, abgaben, tutor];
  if (istSchulAdmin(rolle)) {
    oben.push(schule);
    unten.push(schule);
  }
  if (rolle === "admin") {
    oben.push({ art: "link", id: "admin", href: "/admin", text: "Admin", symbol: "einstellungen" });
    unten.push(adminPunkt(adminBereiche));
  }
  return { oben, unten, konto: konto(rolle === "admin" ? "admin" : "lehrkraft") };
}
