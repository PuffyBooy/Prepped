import "server-only";
/**
 * Bezahlen für Plus – Server-Funktionen, die die Oberfläche aufruft (Typen: lib/zahlung-vertrag.ts).
 * VERTRAG: Signaturen nicht ändern ohne Absprache; Umsetzung im Backend-Teil (Stripe in lib/zahlung.ts).
 */
import type { AktuellerNutzer } from "@/lib/session";
import type {
  AdminBezahlUebersicht,
  BezahlStand,
  ElternAnfrageAnzeige,
  ElternAnfrageEingabe,
  KasseEingabe,
  TextErgebnis,
  UrlErgebnis,
} from "@/lib/zahlung-vertrag";

type Ich = Pick<AktuellerNutzer, "id" | "rolle" | "benutzername" | "vorname" | "email">;

/** Stand für Konto → Mitgliedschaft (Knopf zeigen? Preis? eigenes Abo?) */
export async function bezahlStand(ich: Ich): Promise<BezahlStand> {
  void ich;
  throw new Error("noch nicht gebaut");
}

/** Kasse für mich selbst starten (Lehrkraft oder volljährige:r Schüler:in). Liefert die Stripe-Kassen-Adresse. */
export async function kasseFuerMich(ich: Ich, e: KasseEingabe): Promise<UrlErgebnis> {
  void ich;
  void e;
  throw new Error("noch nicht gebaut");
}

/** Schüler:in bittet die Eltern ums Bezahlen: Mail mit Link /eltern/plus?t=… (Versuchsbremse, Protokoll) */
export async function elternZahlungAnfragen(ich: Ich, e: ElternAnfrageEingabe): Promise<TextErgebnis> {
  void ich;
  void e;
  throw new Error("noch nicht gebaut");
}

/** Seite /eltern/plus: was wird angefragt? null = Link ungültig */
export async function elternAnfrageLesen(token: string): Promise<ElternAnfrageAnzeige | null> {
  void token;
  throw new Error("noch nicht gebaut");
}

/** Seite /eltern/plus: Eltern starten die Kasse (POST über Knopf, nicht beim Öffnen) */
export async function kasseFuerEltern(token: string, e: Omit<KasseEingabe, "plan" | "volljaehrig">): Promise<UrlErgebnis> {
  void token;
  void e;
  throw new Error("noch nicht gebaut");
}

/** Kundenportal für mich (eigenes Abo, selbst bezahlt) */
export async function kundenportalFuerMich(ich: Ich): Promise<UrlErgebnis> {
  void ich;
  throw new Error("noch nicht gebaut");
}

/** Kundenportal für Eltern über den Verwalten-Link aus der Bestätigungsmail (/eltern/plus/verwalten?t=…) */
export async function kundenportalFuerEltern(token: string): Promise<UrlErgebnis> {
  void token;
  throw new Error("noch nicht gebaut");
}

/** Admin → Pläne → Bezahlen */
export async function adminBezahlUebersicht(): Promise<AdminBezahlUebersicht> {
  throw new Error("noch nicht gebaut");
}
