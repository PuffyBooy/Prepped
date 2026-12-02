import { NurWennAn } from "@/components/Abgeschaltet";

/** Prüfungen & Kalender: nur, wenn der Feature-Schalter „pruefungen“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="pruefungen">{children}</NurWennAn>;
}
