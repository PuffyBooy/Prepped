import { NurWennAn } from "@/components/Abgeschaltet";

/** Postfach: nur, wenn der Feature-Schalter „postfach“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="postfach">{children}</NurWennAn>;
}
