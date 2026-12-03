import { NurWennAn } from "@/components/Abgeschaltet";

/** Etappe 9 · „Freunde einladen“ nur mit dem Schalter „einladen_programm“ (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="einladen_programm">{children}</NurWennAn>;
}
