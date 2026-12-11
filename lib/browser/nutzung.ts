/**
 * Kleine Brücke zur Nutzungsmessung (components/NutzungMessen.tsx) für andere Teile der App – ohne PostHog-Code zu laden.
 * Ist die Messung aus (keine Einwilligung, unter 14, kein Schlüssel), passiert nichts.
 */
type Fenster = Window & {
  __preppedNutzung?: { ereignis: (name: string, eigenschaften?: Record<string, string | number | boolean>) => void; stoppen: () => void };
};

/** Eigenes Ereignis, z. B. „registrierung_schritt_2“. Keine Personendaten oder Eingaben als Eigenschaften! */
export function nutzungEreignis(name: string, eigenschaften?: Record<string, string | number | boolean>) {
  try {
    (window as Fenster).__preppedNutzung?.ereignis(name, eigenschaften);
  } catch {
    /* Messung darf nie stören */
  }
}

/** Ab sofort nicht mehr messen und die Kennung am Gerät löschen (z. B. „unter 14“ bei der Registrierung) */
export function nutzungStoppen() {
  try {
    (window as Fenster).__preppedNutzung?.stoppen();
    sessionStorage.setItem("prepped_nutzung_aus", "1");
  } catch {
    /* egal */
  }
  phLoeschen();
}

/** PostHog-Einträge im localStorage/sessionStorage entfernen */
export function phLoeschen() {
  for (const speicher of [globalThis.localStorage, globalThis.sessionStorage]) {
    try {
      for (const k of Object.keys(speicher ?? {})) if (k.startsWith("ph_") || k.startsWith("__ph")) speicher.removeItem(k);
    } catch {
      /* privat */
    }
  }
}
