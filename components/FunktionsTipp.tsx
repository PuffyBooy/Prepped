import { funktionsTippFuer, tippLink } from "@/lib/funktions-tipps";
import type { TippOrt } from "@/lib/funktions-tipps-regeln";
import type { AktuellerNutzer } from "@/lib/session";
import FunktionsTippZeile from "@/components/FunktionsTippZeile";

/**
 * Eine ruhige Zeile „Tipp: …“ mit einem Knopf, wenn gerade eine Funktion passt, die die Person noch nie benutzt hat
 * (lib/funktions-tipps.ts hat die Regeln). Meistens kommt nichts. Nie auf „Heute“ – die Startseite soll ruhig bleiben.
 *   <FunktionsTipp ort="uebungen" ich={ich} />
 */
export default async function FunktionsTipp({ ort, ich }: { ort: TippOrt; ich: AktuellerNutzer }) {
  const id = await funktionsTippFuer(ort, ich);
  if (!id) return null;
  return <FunktionsTippZeile id={id} href={tippLink(id)} />;
}
