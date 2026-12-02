import { NurWennAn } from "@/components/Abgeschaltet";

/** Abgaben der Schüler: nur, wenn der Feature-Schalter „abgaben“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="abgaben">{children}</NurWennAn>;
}
