import { NurWennAn } from "@/components/Abgeschaltet";

/** Demo und Rundgang: nur, wenn der Feature-Schalter „demo“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="demo">{children}</NurWennAn>;
}
