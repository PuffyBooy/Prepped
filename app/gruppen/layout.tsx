import "./gruppen.css";
import { NurWennAn } from "@/components/Abgeschaltet";

/** Gruppen: nur, wenn der Feature-Schalter „gruppen“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="gruppen">{children}</NurWennAn>;
}
