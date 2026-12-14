import "server-only";
import { schalterAn } from "@/lib/schalter";
import type { PhysikSchalter } from "@/components/bloecke/physik-kontext";

/** Paket C Physik: die drei Schalter bewegung, kraefte, welle für eine Person (für PhysikAn und die Baukasten-Palette) */
export async function physikSchalter(ich: { id: string; rolle: string } | null): Promise<PhysikSchalter> {
  const [bewegung, kraefte, welle] = await Promise.all([schalterAn("bewegung", ich), schalterAn("kraefte", ich), schalterAn("welle", ich)]);
  return { bewegung, kraefte, welle };
}
