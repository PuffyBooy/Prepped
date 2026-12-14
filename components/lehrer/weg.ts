"use client";
import { useCallback, useSyncExternalStore } from "react";

/**
 * „Weggeklickt“ für ungefragte Hinweise (Stolperstellen, Klassen-Puls): merkt sich im Browser (localStorage), dass
 * ein Hinweis weg ist. Der Schlüssel enthält, worum es geht (z. B. Tag oder Aufgabe) – ein neuer Hinweis kommt wieder.
 * Vor dem Laden im Browser gilt „nicht weg“ (Server-Ansicht); danach liest useSyncExternalStore den echten Stand.
 */
const EREIGNIS = "prepped-weg";

function abo(f: () => void) {
  window.addEventListener(EREIGNIS, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(EREIGNIS, f);
    window.removeEventListener("storage", f);
  };
}

function lesen(schluessel: string) {
  try {
    return localStorage.getItem(`weg:${schluessel}`) === "1";
  } catch {
    return false;
  }
}

export function useWeggeklickt(schluessel: string): [boolean, () => void] {
  const weg = useSyncExternalStore(
    abo,
    () => lesen(schluessel),
    () => false,
  );
  const wegklicken = useCallback(() => {
    try {
      localStorage.setItem(`weg:${schluessel}`, "1");
    } catch {
      /* privates Fenster: dann nur bis zum Neuladen */
    }
    window.dispatchEvent(new Event(EREIGNIS));
  }, [schluessel]);
  return [weg, wegklicken];
}
