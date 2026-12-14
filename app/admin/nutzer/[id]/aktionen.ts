"use server";
/**
 * Etappe 8: Konten zusammenführen (Admin → Personen → Person). JEDE Funktion prüft zuerst mit adminPflicht(), dass
 * wirklich der Admin aufruft. Die Arbeit macht lib/konten-zusammenfuehren.ts.
 */
import { revalidatePath } from "next/cache";
import { pruefeText } from "@/lib/eingaben";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { kontenZusammenfuehren } from "@/lib/konten-zusammenfuehren";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { personenkarte, personZuKennung, type Personenkarte } from "@/lib/personenkarte";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { grosseAktionPflicht } from "@/lib/grosse-aktion";

/** Was der Vergleich nebeneinander zeigt */
export type KontoKurz = {
  id: string;
  kurzId: string;
  nummer: number;
  benutzername: string;
  name: string;
  email: string | null;
  rolle: string;
  registriert: string;
  letzterLogin: string | null;
  anmeldewege: string[];
  passkeys: number;
  schulen: string[];
  gruppen: string[];
};

const kurz = (k: Personenkarte): KontoKurz => ({
  id: k.id,
  kurzId: k.kurzId,
  nummer: k.nummer,
  benutzername: k.benutzername,
  name: k.name,
  email: k.email,
  rolle: k.rolle,
  registriert: k.registriert.toISOString(),
  letzterLogin: k.letzterLogin ? k.letzterLogin.toISOString() : null,
  anmeldewege: k.anmeldewege.map((w) => w.text),
  passkeys: k.passkeys,
  schulen: k.schulen.map((s) => s.name),
  gruppen: k.gruppen.map((g) => g.name),
});

export type VergleichErgebnis = { ok: true; a: KontoKurz; b: KontoKurz } | { ok: false; text: string };

/** Das zweite Konto über eine Kennung finden und beide nebeneinander zurückgeben */
export async function kontenVergleichenAktion(hierId: string, kennung: string): Promise<VergleichErgebnis> {
  hierId = pruefeText(hierId, "hierId", 100);
  kennung = pruefeText(kennung, "kennung", 200);
  try {
    await adminPflicht();
    const andereId = await personZuKennung(kennung);
    if (!andereId) return { ok: false, text: "Kein Konto passt genau zu dieser Kennung (P-ID, #Nummer, Benutzername oder Mail)." };
    if (andereId === hierId) return { ok: false, text: "Das ist dasselbe Konto." };
    const [a, b] = await Promise.all([personenkarte(hierId), personenkarte(andereId)]);
    if (!a || !b) return { ok: false, text: "Eines der Konten gibt es nicht (mehr)." };
    return { ok: true, a: kurz(a), b: kurz(b) };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

export type ZusammenfuehrenErgebnis = { ok: boolean; text: string; ziel?: string };

/**
 * Konto `aufloesenId` (B) in `behaltenId` (A) aufgehen lassen. `bestaetigung` = die Nummer von B (#1234 oder 1234),
 * wie im Dialog eingetippt. Nicht rückgängig zu machen.
 */
export async function kontenZusammenfuehrenAktion(behaltenId: string, aufloesenId: string, bestaetigung: string): Promise<ZusammenfuehrenErgebnis> {
  behaltenId = pruefeText(behaltenId, "behaltenId", 100);
  aufloesenId = pruefeText(aufloesenId, "aufloesenId", 100);
  bestaetigung = pruefeText(bestaetigung, "bestaetigung", 20);
  try {
    // große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
    const ich = await grosseAktionPflicht();
    if (behaltenId === aufloesenId) throw new NutzerFehler("Zwei verschiedene Konten nötig.");
    if (aufloesenId === ich.id) throw new NutzerFehler("Dein eigenes Konto kann nicht aufgelöst werden – tausch die Seiten.");
    const [a, b] = await Promise.all([personenkarte(behaltenId), personenkarte(aufloesenId)]);
    if (!a || !b) throw new NutzerFehler("Eines der Konten gibt es nicht (mehr).");
    if (bestaetigung.trim().replace(/^#/, "") !== String(b.nummer)) throw new NutzerFehler(`Zum Bestätigen bitte genau die Nummer #${b.nummer} eintippen.`);
    const bericht = await kontenZusammenfuehren(a.id, b.id);
    const teile = bericht.tabellen.map((t) => `${t.tabelle}.${t.spalte}: ${t.umgehaengt}${t.geloescht ? ` (+${t.geloescht} doppelt gelöscht)` : ""}`);
    await protokollieren(
      "warnung",
      "konten",
      `Konten zusammengeführt: ${b.benutzername} #${b.nummer} ${kurzIdAnzeigen("P", b.kurzId)} → ${a.benutzername} #${a.nummer} ${kurzIdAnzeigen("P", a.kurzId)}. ` +
        `${bericht.umgehaengt} Einträge umgehängt, ${bericht.geloescht} doppelte gelöscht. ${teile.join("; ")}`,
      { id: ich.id, name: ich.benutzername },
      { zielId: a.id },
    );
    revalidatePath("/admin/nutzer", "layout");
    return {
      ok: true,
      text: `Zusammengeführt: ${bericht.umgehaengt} Einträge umgehängt, ${bericht.geloescht} doppelte gelöscht. #${b.nummer} gibt es nicht mehr.`,
      ziel: `/admin/nutzer/${a.kurzId.toLowerCase()}`,
    };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}
