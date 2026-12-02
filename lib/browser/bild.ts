/**
 * Fotos werden im Browser verkleinert (max. 2000 px), damit der Upload am Handy schnell geht.
 * immer = true: auch kleine Fotos neu speichern – dabei fallen Standort- und Kamera-Daten (EXIF) schon im Browser weg
 * (Etappe 4: Schüler-Upload in Gruppen; am Server macht das sonst lib/verkleinern.ts etwas später).
 */
export async function verkleinern(datei: File, opt: { immer?: boolean } = {}): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(datei.type)) return datei;
  try {
    const bild = await createImageBitmap(datei);
    const faktor = Math.min(1, 2000 / Math.max(bild.width, bild.height));
    if (faktor === 1 && datei.size < 2_500_000 && !opt.immer) return datei;
    const c = document.createElement("canvas");
    c.width = Math.round(bild.width * faktor);
    c.height = Math.round(bild.height * faktor);
    c.getContext("2d")!.drawImage(bild, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], datei.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : datei;
  } catch {
    return datei;
  }
}
