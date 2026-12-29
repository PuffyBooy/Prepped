/**
 * Tafel (lib/tafel.ts): Beispiele nie ohne Erklärung.   npx tsx tests/einheit/tafel.ts
 */
import assert from "node:assert/strict";
import { tafelSchritte } from "@/lib/tafel";
import type { SeitenBlock } from "@/lib/bloecke";

let fehler = 0;
function fall(name: string, f: () => void) {
  try {
    f();
    console.log("  ✓", name);
  } catch (e) {
    fehler++;
    console.log("  ✗", name, "\n   ", (e as Error).message);
  }
}
const ue = (id: string, text: string) => ({ id, typ: "ueberschrift", text }) as unknown as SeitenBlock;
const tx = (id: string, md: string) => ({ id, typ: "text", md }) as unknown as SeitenBlock;
const arten = (b: SeitenBlock[]) =>
  tafelSchritte(b).schritte.map((s) => (s.art === "titel" ? `T${s.neueTafel ? "!" : ""}:${s.text}` : s.art === "text" ? s.md.slice(0, 12) : s.art));

fall("Beispiel vor der Erklärung rutscht dahinter", () => {
  const r = arten([ue("a", "Brüche"), tx("b", "Beispiel: 1/2 + 1/4 = 3/4 und mehr Text hier."), tx("c", "Brüche addiert man, indem man gleichnamig macht.")]);
  assert.deepEqual(r, ["T!:Brüche", "Brüche addie", "Beispiel: 1/"]);
});
fall("Tafel nur mit Beispielen hängt an die vorige", () => {
  const r = arten([ue("a", "Regel"), tx("b", "Eine Regel, die lang genug ist, um allein zu stehen."), ue("c", "Mehr"), tx("d", "Beispiel: Zahl 5 mal 3 gleich 15, rechne es selbst nach.")]);
  assert.deepEqual(r, ["T!:Regel", "Eine Regel, ", "T:Mehr", "Beispiel: Za"]);
});
fall("Tafel mit Erklärung bleibt unverändert", () => {
  const r = arten([ue("a", "A"), tx("b", "Erklärung, die lang genug ist für einen eigenen Schritt."), tx("c", "Beispiel: etwas Langes, das man gut an der Tafel zeigen kann.")]);
  assert.deepEqual(r, ["T!:A", "Erklärung, d", "Beispiel: et"]);
});
if (fehler) process.exit(1);
