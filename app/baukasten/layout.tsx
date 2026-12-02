import { NurWennAn } from "@/components/Abgeschaltet";

/** Baukasten: nur, wenn der Feature-Schalter „stoff“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="stoff">{children}</NurWennAn>;
}
