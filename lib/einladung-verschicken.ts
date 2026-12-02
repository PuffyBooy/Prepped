import "server-only";
import { einladungAnlegen, einladungPfad, zugangscodeAnzeige, zugangscodeWaehlen } from "@/lib/einladungen";
import { adminBenachrichtigen, mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailEinladung } from "@/lib/mail-vorlagen";
import { klassenBezug, protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { bremse, warteText } from "@/lib/versuchsbremse";

/** Einladung anlegen, protokollieren und (falls E-Mail angegeben) verschicken – für Admin und Lehrkräfte gleich. */
export async function einladungMitMail(
  ich: AktuellerNutzer,
  d: { rolle: "lehrkraft" | "mitglied"; klasseId: number | null; klasseName: string | null; email: string; notiz: string; maxNutzungen: number; tage: number; code?: string },
): Promise<{ ok: boolean; text: string; link?: string; code?: string }> {
  if (d.email) {
    const warten = bremse("einladungMail", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
  }
  const gewaehlt = await zugangscodeWaehlen(d.code ?? "");
  if ("fehler" in gewaehlt) return { ok: false, text: gewaehlt.fehler };
  const e = await einladungAnlegen({
    code: gewaehlt.code,
    rolle: d.rolle,
    klasseId: d.klasseId,
    email: d.email || null,
    notiz: d.notiz || d.email || "",
    maxNutzungen: d.maxNutzungen,
    tage: d.tage,
    von: ich.id,
  });
  const link = await seitenUrl(einladungPfad(e.token));
  const rolle = d.rolle === "lehrkraft" ? "Lehrkraft" : "Schüler:in";
  await protokollieren(
    "info",
    "einladungen",
    `${ich.benutzername} hat eine Einladung als ${rolle} erstellt${d.klasseName ? ` (Klasse ${d.klasseName})` : ""}${d.email ? ` für ${d.email}` : ""}`,
    { id: ich.id, name: ich.benutzername },
    await klassenBezug(d.klasseId),
  );
  if (d.rolle === "lehrkraft" && ich.rolle !== "admin") {
    await adminBenachrichtigen("einladung", `${ich.benutzername} lädt eine Lehrkraft ein`, `${ich.benutzername} hat eine Einladung als Lehrkraft erstellt${d.email ? ` für ${d.email}` : ""}.`, {
      text: "Einladungen ansehen",
      pfad: "/admin/einladungen",
    });
  }
  const code = zugangscodeAnzeige(e.code);
  if (!d.email) return { ok: true, text: "Erstellt. Weitergeben als Link oder als Code:", link, code };
  const ok = await mailEinreihen(d.email, mailEinladung(ich.benutzername, rolle, d.klasseName, d.tage, link, code), "einladung");
  return ok
    ? { ok: true, text: `Einladung an ${d.email} wird verschickt. Link und Code zum Kopieren:`, link, code }
    : { ok: false, text: "Erstellt, aber der E-Mail-Versand ist nicht eingerichtet. Gib Link oder Code selbst weiter:", link, code };
}
