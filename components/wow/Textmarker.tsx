"use client";
import { useEffect, useRef, useState } from "react";
import { bewegungAn, wowAn } from "./bewegung";

/**
 * Idee 7 „Textmarker“: das Wichtige wird mit Limette angestrichen, sobald es ins Bild kommt.
 * Mit Bewegung läuft der Strich von links nach rechts; ohne Bewegung ist er gleich da.
 * Ist der Schalter „wow_momente“ aus, bleibt es normaler Text (ohne Markierung).
 */
export function Textmarker({ children, verzoegerung = 0 }: { children: React.ReactNode; verzoegerung?: number }) {
  const ref = useRef<HTMLElement>(null);
  const [zustand, setZustand] = useState<"" | "bereit" | "an">("");
  useEffect(() => {
    const el = ref.current;
    if (!el || !wowAn()) return;
    if (!bewegungAn() || !("IntersectionObserver" in window)) {
      const t = setTimeout(() => setZustand("an"), 0);
      return () => clearTimeout(t);
    }
    const t0 = setTimeout(() => setZustand("bereit"), 0);
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect();
          setTimeout(() => setZustand("an"), verzoegerung);
        }
      },
      { threshold: 0.8 },
    );
    io.observe(el);
    return () => {
      clearTimeout(t0);
      io.disconnect();
    };
  }, [verzoegerung]);
  return (
    <mark ref={ref} className={`wow-marker${zustand ? ` ${zustand}` : ""}`}>
      {children}
    </mark>
  );
}

/** Handschriftliche Randnotiz mit Pfeil (sparsam: höchstens eine pro Seite). Dekorativ, Text bleibt lesbar. */
export function Randnotiz({ children, pfeil = "links", className }: { children: React.ReactNode; pfeil?: "links" | "oben" | "unten"; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [an, setAn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !wowAn()) return;
    if (!bewegungAn() || !("IntersectionObserver" in window)) {
      const t = setTimeout(() => setAn(true), 0);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        io.disconnect();
        setAn(true);
      }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const pfade = { links: "M60 6 C38 4 20 14 8 32 M8 32 l2-10 M8 32 l9-4", oben: "M10 34 C14 18 26 8 44 6 M44 6 l-9 -3 M44 6 l-6 7", unten: "M10 6 C14 22 26 32 44 34 M44 34 l-9 3 M44 34 l-6 -7" };
  return (
    <span ref={ref} className={`wow-randnotiz pfeil-${pfeil}${an ? " an" : ""}${className ? ` ${className}` : ""}`}>
      <svg viewBox="0 0 64 40" aria-hidden="true">
        <path d={pfade[pfeil]} />
      </svg>
      <span>{children}</span>
    </span>
  );
}
