import { NurWennAn } from "@/components/Abgeschaltet";

/** Termine einlesen: nur, wenn der Feature-Schalter „termine“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="termine">{children}</NurWennAn>;
}
