import { NurWennAn } from "@/components/Abgeschaltet";

/** Unterricht (alle Seiten darunter): nur, wenn der Feature-Schalter „unterricht“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="unterricht">{children}</NurWennAn>;
}
