// Rechner für die Suche nach Bedeutung (lib/bedeutung.ts startet ihn bei Bedarf als eigenen Prozess).
// Lädt das Sprachmodell, rechnet Vektoren und beendet sich nach FREIGEBEN_MS ohne Arbeit – so bekommt der Server den
// Arbeitsspeicher (bis zu ~600 MB beim Rechnen, 2 Threads) sicher zurück, und die Webseite selbst bleibt schlank.
import { env, pipeline } from "@huggingface/transformers";

env.cacheDir = process.env.MODELL_ORDNER;
env.allowLocalModels = false;
const FREIGEBEN_MS = Number(process.env.FREIGEBEN_MS) || 10 * 60_000;
let extraktor = null;
let zuletzt = Date.now();

setInterval(() => {
  if (Date.now() - zuletzt > FREIGEBEN_MS) process.exit(0);
}, 15_000).unref();
process.on("disconnect", () => process.exit(0));

process.on("message", async (m) => {
  zuletzt = Date.now();
  try {
    // kleiner Speicher-Vorrat und Zweierstapel: etwas langsamer, aber deutlich weniger Spitze (gemessen)
    extraktor ??= await pipeline("feature-extraction", process.env.MODELL, {
      dtype: "q8",
      session_options: { enableCpuMemArena: false, enableMemPattern: false, intraOpNumThreads: 2, interOpNumThreads: 1 },
    });
    const vektoren = [];
    for (let i = 0; i < m.texte.length; i += 2) {
      const r = await extraktor(m.texte.slice(i, i + 2), { pooling: "mean", normalize: true });
      const d = r.dims[1];
      for (let k = 0; k < r.dims[0]; k++) vektoren.push(Array.from(r.data.subarray(k * d, (k + 1) * d)));
    }
    zuletzt = Date.now();
    process.send({ id: m.id, vektoren });
  } catch (e) {
    process.send({ id: m.id, fehler: String(e?.message ?? e) });
  }
});
