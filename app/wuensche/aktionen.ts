"use server";
/**
 * Server-Funktionen für die Wunsch-Box. Jede prüft zuerst, wer eingeloggt ist.
 */
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { anKursLehrkraefte } from "@/lib/einreichungen";
import { darfKurs, kursFuerFach, kursIdsDesSchuelers } from "@/lib/kurse";
import { adminBenachrichtigen } from "@/lib/mail";
import { db } from "@/lib/db";
import { user, wunsch, wunschStimme } from "@/lib/db/schema";
import { nutzerPflicht } from "@/lib/session";
import { WUNSCH_MAX_PRO_TAG, wuenscheHeute, wunschSchema, zielPruefen } from "@/lib/wuensche";
import { idAusText, pruefeFormular, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { gruppeMitRechten, gruppePruefen } from "@/lib/gruppen";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { gruppenSeitenNeuLaden } from "@/lib/gruppen-link";

export type WunschErgebnis = { ok: boolean; text: string };

function neuLaden(klasseId?: number | null) {
  revalidatePath("/wuensche");
  if (klasseId) gruppenSeitenNeuLaden();
  revalidatePath("/admin/wuensche");
  revalidatePath("/unterricht/rueckmeldungen");
}

/** Neuer Wunsch aus dem Formular (Felder "text" und "fuer"). */
export async function wunschAbschicken(_vorher: WunschErgebnis | null, formular: FormData): Promise<WunschErgebnis> {
  await funktionPflicht("wuensche_fragen");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await nutzerPflicht();
  // aus einer Gruppe/Klasse (/wuensche?gruppe=…): nur deren Mitglieder sehen den Wunsch
  const gruppeRoh = formular.get("gruppe");
  const klasseId = gruppeRoh ? idAusText(gruppeRoh) : null;
  if (gruppeRoh) {
    try {
      await gruppePruefen(ich, klasseId ?? 0, "beitragen");
    } catch (e) {
      return { ok: false, text: fehlerText(e, "wuensche") };
    }
  }
  const geprueft = wunschSchema.safeParse({ text: formular.get("text") ?? "", fuer: formular.get("fuer") ?? "" });
  if (!geprueft.success) return { ok: false, text: geprueft.error.issues[0].message };
  const ziel = await zielPruefen(geprueft.data.fuer, ich.rolle === "admin");
  if (!ziel) return { ok: false, text: "Dieses Fach oder Thema gibt es nicht." };
  if ((await wuenscheHeute(ich.id)) >= WUNSCH_MAX_PRO_TAG) {
    return { ok: false, text: `Du hast heute schon ${WUNSCH_MAX_PRO_TAG} Wünsche geschickt. Morgen geht's wieder.` };
  }
  // Schüler: der Wunsch geht an die Lehrkräfte ihres Kurses in diesem Fach (sonst an den Admin)
  const kursId = ich.rolle === "mitglied" ? await kursFuerFach(ich.id, ziel.fach) : null;
  await db.transaction(async (tx) => {
    const [neu] = await tx
      .insert(wunsch)
      .values({ userId: ich.id, fach: ziel.fach, thema: ziel.thema, text: geprueft.data.text, kursId, klasseId })
      .returning({ id: wunsch.id });
    // Der eigene Wunsch zählt als erste Stimme
    await tx.insert(wunschStimme).values({ wunschId: neu.id, userId: ich.id });
  });
  neuLaden(klasseId);
  const wo = [ziel.fach, ziel.thema].filter(Boolean).join(" / ") || "allgemein";
  after(() =>
    kursId
      ? anKursLehrkraefte(kursId, {
          betreff: (kurs) => `Neuer Stoff-Wunsch in ${kurs}`,
          ueberzeile: (kurs) => `Wunsch · ${kurs}`,
          titel: "Jemand wünscht sich Stoff.",
          absaetze: (kurs) => [`${ich.benutzername} aus ${kurs} wünscht sich etwas (${wo}):`],
          zitat: geprueft.data.text,
          knopf: "Wünsche ansehen",
          pfad: "/unterricht/rueckmeldungen",
          art: "wunsch",
          en: {
            betreff: (kurs) => `New material request in ${kurs}`,
            ueberzeile: (kurs) => `Request · ${kurs}`,
            titel: "Someone would like some material.",
            absaetze: (kurs) => [`${ich.benutzername} from ${kurs} would like something (${[ziel.fach, ziel.thema].filter(Boolean).join(" / ") || "general"}):`],
            knopf: "View requests",
          },
        })
      : adminBenachrichtigen("wunsch", `Neuer Wunsch von ${ich.benutzername}`, `${ich.benutzername} wünscht sich (${wo}):\n\n${geprueft.data.text}`, {
          text: "Wünsche ansehen",
          pfad: "/admin/wuensche",
        }),
  );
  return { ok: true, text: "Danke! Dein Wunsch ist angekommen." };
}

/** „Ich auch“ an- oder abschalten (nur bei offenen Wünschen anderer). */
export async function wunschStimmen(id: number, an: boolean): Promise<void> {
  await funktionPflicht("wuensche_fragen");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  an = pruefeWahr(an, "an");
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  const [w] = await db
    .select({ status: wunsch.status, userId: wunsch.userId, kursId: wunsch.kursId, klasseId: wunsch.klasseId, welt: user.demoWelt })
    .from(wunsch)
    .leftJoin(user, eq(user.id, wunsch.userId))
    .where(eq(wunsch.id, id));
  if (!w || w.status !== "offen" || w.userId === ich.id) return;
  // nur Wünsche, die diese Person in ihrer Liste sieht: gleiche Welt (Demo/echt), allgemein oder aus einem eigenen Kurs
  if ((w.welt ?? null) !== (ich.demo ?? null)) return;
  if (w.klasseId !== null) {
    // aus einer Gruppe: nur deren Mitglieder
    if (!(await gruppeMitRechten(ich, w.klasseId))) return;
  } else if (w.kursId !== null && ich.rolle !== "admin") {
    const sichtbar = ich.rolle === "lehrkraft" ? await darfKurs(ich, w.kursId) : (await kursIdsDesSchuelers(ich.id)).includes(w.kursId);
    if (!sichtbar) return;
  }
  if (an) {
    await db.insert(wunschStimme).values({ wunschId: id, userId: ich.id }).onConflictDoNothing();
  } else {
    await db.delete(wunschStimme).where(and(eq(wunschStimme.wunschId, id), eq(wunschStimme.userId, ich.id)));
  }
  neuLaden(w.klasseId);
}

/** Eigenen, noch offenen Wunsch zurückziehen. */
export async function wunschZurueckziehen(id: number): Promise<void> {
  await funktionPflicht("wuensche_fragen");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  await db.delete(wunsch).where(and(eq(wunsch.id, id), eq(wunsch.userId, ich.id), eq(wunsch.status, "offen")));
  neuLaden();
}
