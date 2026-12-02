"use server";
import { demoGesperrt } from "@/lib/session";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { mitschrift } from "@/lib/db/schema";
import { darfEinreichung, einreichungAblehnen, einreichungAnnehmen } from "@/lib/einreichungen";
import { klassenBezug, kursBezug, protokollieren } from "@/lib/protokoll";
import { lehrkraftPflicht } from "@/lib/session";
import { darfThemaBearbeiten } from "@/lib/stoff";
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { NutzerFehler } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";

export type Ergebnis = { ok: boolean; text: string };

/** Bezug einer Einreichung: wer sie geschickt hat, und die Schule von Kurs bzw. Klasse */
const einreichungBezug = (m: { userId: string | null; kursId: number | null; klasseId: number | null }) =>
  m.kursId ? kursBezug(m.kursId, m.userId) : klassenBezug(m.klasseId, m.userId);

async function pruefen(id: number) {
  const ich = await lehrkraftPflicht();
  const [m] = Number.isInteger(id) && id > 0 ? await db.select().from(mitschrift).where(eq(mitschrift.id, id)) : [];
  if (!m || !(await darfEinreichung(ich, m))) throw new NutzerFehler("Diese Einreichung gibt es für dich nicht.");
  return { ich, m };
}

function neuLaden() {
  revalidatePath("/unterricht/einreichungen");
  revalidatePath("/admin/mitschriften");
  revalidatePath("/mitschriften");
}

export async function annehmenAktion(id: number, themaId: string, antwort: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  themaId = pruefeText(themaId, "themaId");
  antwort = pruefeText(antwort, "antwort");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { ich, m } = await pruefen(id);
  if (m.status !== "neu") return { ok: false, text: "Schon erledigt." };
  if (themaId && !(await darfThemaBearbeiten(ich, themaId))) return { ok: false, text: "Dieses Thema gehört nicht dir." };
  await einreichungAnnehmen(ich, id, themaId || null, antwort.trim().slice(0, 500));
  await protokollieren("info", "stoff", `Einreichung „${m.dateiname}“ angenommen und freigegeben${themaId ? ` (→ ${themaId})` : ""}`, { id: ich.id, name: ich.benutzername }, await einreichungBezug(m));
  neuLaden();
  if (themaId) revalidatePath(`/unterricht/stoff/thema/${themaId}`);
  return { ok: true, text: "Angenommen – die Datei ist jetzt in deinem Material." };
}

export async function ablehnenAktion(id: number, antwort: string): Promise<Ergebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  antwort = pruefeText(antwort, "antwort");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const { ich, m } = await pruefen(id);
  if (m.status !== "neu") return { ok: false, text: "Schon erledigt." };
  await einreichungAblehnen(ich, id, antwort.trim().slice(0, 500));
  await protokollieren("info", "stoff", `Einreichung „${m.dateiname}“ abgelehnt`, { id: ich.id, name: ich.benutzername }, await einreichungBezug(m));
  neuLaden();
  return { ok: true, text: "Abgelehnt." };
}
