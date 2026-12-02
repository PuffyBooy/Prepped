import { ImageResponse } from "next/og";
import { alsDatenUrl } from "@/lib/logo";
import { PRESSE_LOGOS, presseDatei, presseDateien } from "@/lib/presse";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => presseDateien().map((datei) => ({ datei }));

/** Logo-Downloads für /presse: SVG direkt aus lib/logo.ts, PNG daraus gerendert (transparenter Hintergrund). */
export async function GET(_req: Request, { params }: { params: Promise<{ datei: string }> }) {
  const { datei } = await params;
  const d = presseDatei(datei);
  if (!d) return new Response("Nicht gefunden", { status: 404 });
  const logo = PRESSE_LOGOS[d.name];
  const kopf = { "Content-Disposition": `attachment; filename="${datei}"`, "Cache-Control": "public, max-age=86400" };
  if (d.endung === "svg") return new Response(logo.svg(), { headers: { ...kopf, "Content-Type": "image/svg+xml; charset=utf-8" } });
  const bild = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og braucht ein schlichtes img */}
        <img src={alsDatenUrl(logo.svg())} width={logo.breite} height={logo.hoehe} alt="" />
      </div>
    ),
    { width: logo.breite, height: logo.hoehe },
  );
  return new Response(await bild.arrayBuffer(), { headers: { ...kopf, "Content-Type": "image/png" } });
}
