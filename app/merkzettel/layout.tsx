import { NurWennAn } from "@/components/Abgeschaltet";

/** Merkzettel: nur, wenn der Feature-Schalter „merkzettel“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="merkzettel">{children}</NurWennAn>;
}
