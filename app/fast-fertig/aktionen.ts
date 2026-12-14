"use server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { benutzernamePruefen, benutzernameSchluessel, VERGEBEN_TEXT } from "@/lib/benutzername";
import { klarnameFehler } from "@/lib/namenspruefung";
import { ALTER_FEHLT, elternEmailMerken, elternEmailPruefen, elternMailAnfordern } from "@/lib/eltern";
import { einladungZuordnen } from "@/lib/einladungslinks";
import { BENUTZERNAME_MUSTER } from "@/lib/passwort";
import { protokollieren } from "@/lib/protokoll";
import { nutzerLesen } from "@/lib/session";

export type FastFertigStatus = { fehler?: string; vorschlaege?: string[]; ok?: boolean; /** über einen Einladungslink gekommen (nur für die Nutzungsmessung) */ eingeladen?: boolean };

const NAME = /^[\p{L}][\p{L}\p{M} .'-]*$/u;
const schema = z.object({
  benutzername: z.string().trim().toLowerCase().regex(BENUTZERNAME_MUSTER, "Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich."),
  vorname: z.string().trim().min(1, "Bitte gib deinen Vornamen ein.").max(60).regex(NAME, "Vorname: bitte nur Buchstaben."),
  nachname: z.string().trim().min(1, "Bitte gib deinen Nachnamen ein.").max(60).regex(NAME, "Nachname: bitte nur Buchstaben."),
  hinweisGelesen: z.literal("ja", { message: "Bitte bestätige den Hinweis zur Statistik und die Datenschutzerklärung." }),
});

/**
 * Etappe 9 · „Fast fertig“: Ein neues Konto über Google/Apple bekommt hier seinen Benutzernamen (Regeln wie beim
 * Registrieren, lib/benutzername.ts), Vor- und Nachname, die Frage „mindestens 14?“ samt Eltern-Mail (wie beim
 * Registrieren, lib/eltern.ts) und bestätigt den Hinweis zur Statistik. Danach wird ein Einladungslink zugeordnet.
 */
export async function fastFertig(_vorher: FastFertigStatus, formular: FormData): Promise<FastFertigStatus> {
  const ich = await nutzerLesen();
  if (!ich || !ich.ohneBenutzername || ich.ansichtVon) return { fehler: "Das geht nur direkt nach dem Anmelden mit Google oder Apple." };
  const g = schema.safeParse({
    benutzername: formular.get("benutzername") ?? "",
    vorname: formular.get("vorname") ?? "",
    nachname: formular.get("nachname") ?? "",
    hinweisGelesen: formular.get("hinweisGelesen"),
  });
  if (!g.success) return { fehler: g.error.issues[0]?.message ?? "Bitte prüfe deine Eingaben." };
  const d = g.data;
  const mind14Roh = formular.get("mind14");
  const mind14 = mind14Roh === "ja" ? true : mind14Roh === "nein" ? false : null;
  const elternRoh = mind14 === false ? String(formular.get("elternEmail") ?? "").trim() : "";
  const eltern = elternRoh ? elternEmailPruefen(elternRoh, ich.email) : null;
  if (eltern && "fehler" in eltern) return { fehler: `E-Mail deiner Eltern: ${eltern.fehler}` };
  // Pflicht für Schüler:innen (fast alles in Prepped ist KI; unter 14 braucht sie das OK der Eltern, lib/eltern.ts)
  if (mind14 === null && ich.rolle === "mitglied") return { fehler: ALTER_FEHLT };

  const klarFehler = klarnameFehler(d.vorname, d.nachname);
  if (klarFehler) return { fehler: klarFehler };
  const p = await benutzernamePruefen(d.benutzername, { vorname: d.vorname, nachname: d.nachname, eigeneId: ich.id });
  if (!p.ok) return { fehler: p.fehler, vorschlaege: p.vorschlaege };
  try {
    const [neu] = await db
      .update(user)
      .set({
        username: d.benutzername,
        displayUsername: d.benutzername,
        benutzernameSchluessel: benutzernameSchluessel(d.benutzername),
        vorname: d.vorname,
        nachname: d.nachname,
        ...(mind14 !== null ? { mind14 } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(user.id, ich.id), isNull(user.username)))
      .returning({ id: user.id });
    if (!neu) return { fehler: "Dein Benutzername ist schon gespeichert. Lade die Seite neu." };
  } catch (e) {
    if (/benutzername_schluessel|username_unique|unique/i.test(String((e as { cause?: unknown })?.cause ?? "") + String(e))) return { fehler: VERGEBEN_TEXT };
    console.error("[fast-fertig]", e);
    return { fehler: "Das hat nicht geklappt. Versuch es bitte nochmal." };
  }

  // Unter 14 mit Adresse der Eltern: Mail mit dem Zustimmungs-Link gleich schicken (unabhängig vom Schalter
  // „eltern_zustimmung“, wie beim Registrieren); klappt das nicht, die Adresse wenigstens merken
  if (eltern && "email" in eltern && ich.rolle === "mitglied") {
    try {
      const r = await elternMailAnfordern({ id: ich.id, benutzername: d.benutzername, vorname: d.vorname, email: ich.email }, eltern.email);
      if (!r.ok) await elternEmailMerken(ich.id, eltern.email);
    } catch (e) {
      console.error("[fast-fertig] Eltern:", e);
    }
  }
  // über einen persönlichen Einladungslink gekommen? (Cookie aus /e/<…>)
  const einlader = await einladungZuordnen(ich.id);
  await protokollieren("info", "konten", `${d.benutzername} hat sich mit Google/Apple registriert`, { id: ich.id, name: d.benutzername });
  return { ok: true, eingeladen: Boolean(einlader) };
}
