"use server";
/**
 * Etappe 10: Fach-Typ ändern (components/FachTypWahl.tsx, lib/fach-typ-speicher.ts) – Admin immer, Lehrkräfte bei
 * Fächern, in denen sie ein eigenes Thema haben. Leer = wieder aus dem Fachnamen ableiten.
 */
import { revalidatePath } from "next/cache";
import { pruefeText } from "@/lib/eingaben";
import { istFachTyp } from "@/lib/fach-typ";
import { darfFachTypAendern, fachTypSetzen } from "@/lib/fach-typ-speicher";
import { fachLesen } from "@/lib/inhalte";
import { protokollieren } from "@/lib/protokoll";
import { schalterAn } from "@/lib/schalter";
import { nutzerLesen } from "@/lib/session";

export async function fachTypAktion(slug: string, typ: string): Promise<{ ok: boolean; text: string }> {
  slug = pruefeText(slug, "slug", 120);
  typ = pruefeText(typ, "typ", 40);
  const ich = await nutzerLesen();
  if (!ich || ich.ansichtVon) return { ok: false, text: "Bitte melde dich an." };
  const fach = await fachLesen(slug);
  if (!fach) return { ok: false, text: "Dieses Fach gibt es nicht." };
  if (!(await darfFachTypAendern(ich, slug))) return { ok: false, text: "Den Typ dieses Fachs kannst du nicht ändern." };
  if (ich.rolle !== "admin" && !(await schalterAn("lernseiten_ansichten", ich))) return { ok: false, text: "Diese Funktion ist gerade abgeschaltet." };
  if (typ && !istFachTyp(typ)) return { ok: false, text: "Unbekannter Typ." };
  await fachTypSetzen(slug, typ && istFachTyp(typ) ? typ : null, ich.id);
  await protokollieren("info", "stoff", `Fach-Typ von „${fach.name}“: ${typ || "automatisch"}`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/", "layout");
  return { ok: true, text: "Gespeichert." };
}
