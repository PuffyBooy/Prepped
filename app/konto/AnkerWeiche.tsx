"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { KONTO_ANKER } from "@/lib/konto-bereiche";

/**
 * Alte Links auf die lange Konto-Seite (/konto#plan, /konto#erinnerungen aus alten Mails …) führen in den passenden
 * Bereich. Der Teil nach # kommt nie beim Server an, darum macht das der Browser.
 */
export default function AnkerWeiche() {
  const pfad = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (pfad !== "/konto") return;
    const ziel = KONTO_ANKER[decodeURIComponent(location.hash.slice(1))];
    if (ziel) router.replace(ziel);
  }, [pfad, router]);
  return null;
}
