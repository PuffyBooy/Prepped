import "server-only";
import { promises as fs } from "node:fs";
import sharp from "sharp";

/**
 * iPhone-Fotos (HEIC/HEIF) für die KI lesbar machen: Die Claude-API nimmt nur JPEG, PNG, WebP und GIF, und sharp kann
 * HEIC nicht öffnen (Patente). heic-decode (libheif als WebAssembly) entpackt das Bild, sharp macht daraus ein JPEG
 * (längste Kante höchstens 2000 px, damit es unter der Bildgrenze der KI bleibt). Gibt null zurück, wenn es nicht geht.
 */
export async function heicZuJpeg(daten: Buffer, maxKante = 2000): Promise<Buffer | null> {
  try {
    const decode = (await import("heic-decode")).default;
    const { width, height, data } = await decode({ buffer: daten });
    return await sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), { raw: { width, height, channels: 4 } })
      .resize(maxKante, maxKante, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    return null;
  }
}

export type KiBildTyp = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

/** Ein Bild-Material für die KI lesen: HEIC/HEIF wird dabei zu JPEG. null, wenn ein HEIC nicht entpackt werden kann. */
export async function kiBildLesen(pfad: string, typ: string): Promise<{ typ: KiBildTyp; daten: Buffer } | null> {
  const daten = await fs.readFile(pfad);
  if (typ === "image/heic" || typ === "image/heif") {
    const jpeg = await heicZuJpeg(daten);
    return jpeg ? { typ: "image/jpeg", daten: jpeg } : null;
  }
  return { typ: typ as KiBildTyp, daten };
}
