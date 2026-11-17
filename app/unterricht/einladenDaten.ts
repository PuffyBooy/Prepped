import "server-only";
import type { AktiverLink } from "./SchuelerEinladen";
import { einladungPfad, klassenEinladungen, qrSvg, zugangscodeAnzeige } from "@/lib/einladungen";
import { seitenUrl } from "@/lib/mail";
import { datumKurz } from "@/lib/zeit";

/** Aktive Schüler-Links dieser Klassen, mit QR-Code (für „Schüler einladen“) */
export async function aktiveLinks(klassen: { id: number; name: string }[]): Promise<AktiverLink[]> {
  const name = new Map(klassen.map((k) => [k.id, k.name]));
  const liste = await klassenEinladungen(klassen.map((k) => k.id));
  return Promise.all(
    liste.map(async (e) => {
      const link = await seitenUrl(einladungPfad(e.token));
      return {
        id: e.id,
        klasse: name.get(e.klasseId!) ?? "",
        link,
        code: zugangscodeAnzeige(e.code) || "–",
        qr: await qrSvg(link),
        genutzt: e.nutzungen,
        max: e.maxNutzungen,
        bis: datumKurz(e.gueltigBis),
      };
    }),
  );
}
