/**
 * Erzeugt die Banner oben im README (docs/assets/banner.svg englisch, banner-de.svg deutsch) im Look der Marke:
 * Papier, Tinte, Limette, Sticker mit hartem Schatten. Logo und Wortmarke kommen aus lib/logo.ts (Schrift als Umriss),
 * sehen also genau so aus wie in der App. Ändert sich das Logo: `npx tsx scripts/readme-banner.ts`.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { FARBE, SYMBOL, wortmarkeRahmen, wortmarkeTeile, zeichenTeile } from "../lib/logo";

const REPO = join(__dirname, "..");
const { tinte: TINTE, papier: PAPIER, limette: LIME } = FARBE;
const GRAU = "#55554f";

const TECHNIK = ["Next.js", "TypeScript", "PostgreSQL", "Claude API", "Docker"];

/** Sticker-Pille: weiße (oder limettene) Fläche, 2-px-Rand, harter Schatten. Breite grob nach Zeichenzahl (Monospace). */
function pille(x: number, y: number, text: string, fuellung = "#ffffff") {
  const b = Math.round(text.length * 7.7 + 28);
  return {
    breite: b,
    svg:
      `<g transform="translate(${x} ${y})">` +
      `<rect x="3" y="3" width="${b}" height="30" rx="9" fill="${TINTE}"/>` +
      `<rect width="${b}" height="30" rx="9" fill="${fuellung}" stroke="${TINTE}" stroke-width="2"/>` +
      `<text x="${b / 2}" y="20" text-anchor="middle" class="m" font-size="13" font-weight="700" fill="${TINTE}">${text}</text></g>`,
  };
}

function banner({ zeile, live }: { zeile: string; live: string }) {
  const wm = wortmarkeRahmen();
  const wmHoehe = 84;
  const wmBreite = Math.round(wmHoehe * wm.verhaeltnis);

  let x = 72;
  const technik = TECHNIK.map((t) => {
    const p = pille(x, 238, t);
    x += p.breite + 12;
    return p.svg;
  }).join("");

  const livePille = (() => {
    const b = Math.round(live.length * 7.7 + 46);
    return (
      `<g transform="translate(72 36)">` +
      `<rect width="${b}" height="30" rx="15" fill="${TINTE}"/>` +
      `<circle cx="18" cy="15" r="5" fill="${LIME}"/><circle cx="18" cy="15" r="5" fill="${LIME}" class="pl"/>` +
      `<text x="32" y="20" class="m" font-size="13" font-weight="700" fill="${PAPIER}">${live}</text></g>`
    );
  })();

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="320" viewBox="0 0 1200 320">
  <defs>
    <pattern id="punkte" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="${TINTE}" fill-opacity=".08"/></pattern>
    <clipPath id="r"><rect width="1200" height="320" rx="18"/></clipPath>
    <style>
      .t{font-family:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif} .m{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
      .in{animation:in .9s ease-out both} .d1{animation-delay:.1s} .d2{animation-delay:.3s} .d3{animation-delay:.55s}
      .pl{animation:pl 2s ease-out infinite;transform-origin:center;transform-box:fill-box}
      .wippen{animation:wippen 4s ease-in-out infinite alternate;transform-origin:50% 55%;transform-box:fill-box}
      @keyframes in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
      @keyframes pl{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(3)}}
      @keyframes wippen{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
    </style>
  </defs>
  <g clip-path="url(#r)">
    <rect width="1200" height="320" fill="${PAPIER}"/><rect width="1200" height="320" fill="url(#punkte)"/>
    <circle cx="1010" cy="160" r="150" fill="${LIME}" fill-opacity=".35"/>
    <g class="in d1">${livePille}</g>
    <g class="in d2">
      <svg x="66" y="92" width="${wmBreite}" height="${wmHoehe}" viewBox="${wm.viewBox}" overflow="visible">${wortmarkeTeile()}</svg>
      <text x="72" y="212" class="t" font-size="25" font-weight="700" fill="${TINTE}" letter-spacing="-.3">${zeile}</text>
    </g>
    <g class="in d3">${technik}</g>
    <g class="in d3"><g class="wippen"><svg x="890" y="40" width="240" height="240" viewBox="0 0 100 100" overflow="visible">${zeichenTeile({ linien: SYMBOL.linien, funken: true })}</svg></g></g>
    <text x="1128" y="300" text-anchor="end" class="m" font-size="12" fill="${GRAU}">by Alexander Höbe · github.com/PuffyBooy</text>
  </g>
  <rect x="1" y="1" width="1198" height="318" rx="17" fill="none" stroke="${TINTE}" stroke-width="2"/>
</svg>
`;
}

writeFileSync(join(REPO, "docs/assets/banner.svg"), banner({ zeile: "Learning platform for schools in Austria, with an AI tutor", live: "LIVE · prepped.at" }));
writeFileSync(join(REPO, "docs/assets/banner-de.svg"), banner({ zeile: "Lernplattform für Schulen in Österreich, mit KI-Tutor", live: "LIVE · prepped.at" }));
console.log("docs/assets/banner.svg\ndocs/assets/banner-de.svg");
