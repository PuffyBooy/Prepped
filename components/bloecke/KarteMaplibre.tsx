"use client";

/**
 * Kartengrundlage aus der selbst gehosteten PMTiles-Datei (Schalter karte, docs/karten.md): maplibre-gl + pmtiles,
 * nur auf Seiten mit Karte nachgeladen (dynamic import in Karte.tsx). Kacheln, Worker und Stil kommen vom eigenen
 * Server – keine Glyphs/Sprites, keine fremden Kachelserver: Beschriftungen der Marker sind HTML.
 * Gleiche Bedienung wie die SVG-Umrisskarte: Marker als Knöpfe, „Setz den Pin“ per Tippen oder Fadenkreuz in der
 * Kartenmitte (Pfeiltasten verschieben die Karte, Enter setzt den Pin).
 */
import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import { Protocol } from "pmtiles";
import { useEffect, useRef, useState } from "react";
import type { KartenAnsichtProps } from "./Karte";
import { KARTEN_URL } from "./Karte";

/** Worker von maplibre-gl, ausgeliefert vom eigenen Server (app/api/karten/[datei]/route.ts) */
const WORKER_URL = "/api/karten/maplibre-gl-worker.mjs";

let protokoll = false;
function vorbereiten() {
  if (protokoll) return;
  protokoll = true;
  maplibregl.setWorkerUrl(new URL(WORKER_URL, location.origin).href);
  maplibregl.addProtocol("pmtiles", new Protocol().tile);
}

/** Farbe aus einer CSS-Variable (Hex) – Ersatz, wenn sie fehlt */
function farbe(name: string, ersatz: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return /^#[0-9a-f]{3,8}$/i.test(v) || /^rgb/.test(v) ? v : ersatz;
}
function mischen(a: string, b: string, anteil: number): string {
  const hex = (s: string) => {
    const h = s.replace("#", "");
    const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
    return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
  };
  if (!a.startsWith("#") || !b.startsWith("#")) return a;
  const x = hex(a), y = hex(b);
  return `#${x.map((c, i) => Math.round(c * (1 - anteil) + y[i] * anteil).toString(16).padStart(2, "0")).join("")}`;
}

/** Schlichter Stil für die Protomaps-Basiskarte (Schichten earth, water, landcover, boundaries, roads) ohne Schrift */
function stil(): StyleSpecification {
  const papier = farbe("--paper", "#f2f2ec");
  const karte = farbe("--card", "#ffffff");
  const linie = farbe("--line", "#d6d6cf");
  const leise = farbe("--muted", "#55554f");
  const blau = farbe("--diagramm", "#3b6fd8");
  const meer = mischen(papier, blau, 0.22);
  return {
    version: 8,
    sources: { basis: { type: "vector", url: `pmtiles://${new URL(KARTEN_URL, location.origin).href}` } },
    layers: [
      { id: "meer", type: "background", paint: { "background-color": meer } },
      { id: "land", type: "fill", source: "basis", "source-layer": "earth", paint: { "fill-color": karte } },
      { id: "gruen", type: "fill", source: "basis", "source-layer": "landcover", paint: { "fill-color": mischen(karte, "#5a9a5a", 0.12), "fill-opacity": 0.8 } },
      { id: "wasser", type: "fill", source: "basis", "source-layer": "water", paint: { "fill-color": meer } },
      { id: "strassen", type: "line", source: "basis", "source-layer": "roads", minzoom: 6, filter: ["in", ["get", "kind"], ["literal", ["highway", "major_road"]]], paint: { "line-color": linie, "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.4, 12, 2] } },
      { id: "grenzen-land", type: "line", source: "basis", "source-layer": "boundaries", filter: ["<=", ["to-number", ["get", "kind_detail"], 2], 2], paint: { "line-color": leise, "line-width": 1.2 } },
      { id: "grenzen-region", type: "line", source: "basis", "source-layer": "boundaries", minzoom: 4, filter: ["all", [">", ["to-number", ["get", "kind_detail"], 2], 2], ["<=", ["to-number", ["get", "kind_detail"], 4], 4]], paint: { "line-color": leise, "line-width": 0.7, "line-dasharray": [3, 2] } },
    ],
  };
}

export default function KarteMaplibre({ bereich, marker, beschriftet, pin, loesung, onPin, label, texte: t, onFehler }: KartenAnsichtProps) {
  const box = useRef<HTMLDivElement>(null);
  const karte = useRef<maplibregl.Map | null>(null);
  const [bereit, setBereit] = useState(false);
  const pinRef = useRef(onPin);
  const fehlerRef = useRef(onFehler);
  useEffect(() => {
    pinRef.current = onPin;
    fehlerRef.current = onFehler;
  });

  // Karte einmal anlegen
  useEffect(() => {
    if (!box.current) return;
    let m: maplibregl.Map;
    try {
      vorbereiten();
      m = new maplibregl.Map({
        container: box.current,
        style: stil(),
        bounds: [
          [bereich.west, bereich.sued],
          [Math.min(180, bereich.ost), bereich.nord],
        ],
        fitBoundsOptions: { padding: 12 },
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: false,
        maxZoom: 14,
      });
    } catch {
      fehlerRef.current?.();
      return;
    }
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    let geladen = false;
    m.on("load", () => {
      geladen = true;
      m.addSource("kt-linie", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "kt-linie", type: "line", source: "kt-linie", paint: { "line-color": farbe("--ink", "#111111"), "line-width": 2, "line-dasharray": [2, 2] } });
      setBereit(true);
    });
    m.on("error", () => {
      if (!geladen) fehlerRef.current?.();
    });
    m.on("click", (e) => pinRef.current?.(e.lngLat.lng, e.lngLat.lat));
    karte.current = m;
    return () => {
      m.remove();
      karte.current = null;
    };
    // Der Ausschnitt gilt nur beim Anlegen (danach darf man frei verschieben)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Marker, Pin und Lösung als HTML (gleiche Klassen wie die Umrisskarte)
  useEffect(() => {
    const m = karte.current;
    if (!m) return;
    const alle: maplibregl.Marker[] = [];
    for (const x of marker) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = `kt-marker${x.aktiv ? " aktiv" : ""}${x.neu ? " neu" : ""}`;
      el.setAttribute("aria-label", x.label);
      el.setAttribute("aria-pressed", String(Boolean(x.aktiv)));
      el.dataset.marker = x.name;
      el.innerHTML = `<span class="kt-punkt" aria-hidden="true"></span>`;
      if (beschriftet) {
        const n = document.createElement("span");
        n.className = "kt-name";
        n.setAttribute("aria-hidden", "true");
        n.textContent = x.name;
        el.appendChild(n);
      }
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        x.onClick?.();
      });
      alle.push(new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([x.lon, x.lat]).addTo(m));
    }
    if (pin) {
      const el = document.createElement("span");
      el.className = "kt-pin";
      el.dataset.pin = "";
      el.innerHTML = "<span></span>";
      alle.push(new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([pin.lon, pin.lat]).addTo(m));
    }
    if (loesung) {
      const el = document.createElement("span");
      el.className = "kt-ziel";
      el.dataset.loesung = "";
      el.innerHTML = `<span class="kt-punkt"></span>`;
      const n = document.createElement("span");
      n.className = "kt-name";
      n.textContent = loesung.name;
      el.appendChild(n);
      alle.push(new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([loesung.lon, loesung.lat]).addTo(m));
    }
    const quelle = bereit ? (m.getSource("kt-linie") as maplibregl.GeoJSONSource | undefined) : undefined;
    quelle?.setData({
      type: "FeatureCollection",
      features: pin && loesung ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[pin.lon, pin.lat], [loesung.lon, loesung.lat]] } }] : [],
    });
    return () => alle.forEach((x) => x.remove());
  }, [marker, beschriftet, pin, loesung, bereit]);

  const mitte = () => {
    const m = karte.current;
    if (!m || !onPin) return;
    const c = m.getCenter();
    onPin(c.lng, c.lat);
  };

  return (
    <div className="kt-karte-rahmen">
      <div className={`kt-flaeche kt-gl${onPin ? " pin-modus" : ""}`} data-bereit={bereit ? "" : undefined}>
        <div
          ref={box}
          className="kt-gl-box"
          role="application"
          aria-label={onPin ? `${label}. ${t.pinHinweis}` : label}
          onKeyDown={(e) => {
            if (onPin && (e.key === "Enter" || e.key === " ") && e.target === e.currentTarget.querySelector("canvas")) {
              e.preventDefault();
              mitte();
            }
          }}
        />
        {onPin && <span className="kt-gl-kreuz" aria-hidden />}
        {!bereit && <span className="kt-laedt klein">{t.laedt}</span>}
      </div>
      {onPin && (
        <button type="button" className="knopf geist klein kt-kreuz-knopf" onClick={mitte}>
          {t.pinMitte}
        </button>
      )}
    </div>
  );
}
