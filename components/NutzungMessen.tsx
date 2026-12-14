"use client";
import { useEffect, useRef } from "react";
import { COOKIE_GEAENDERT, COOKIE_WAHL, type CookieWahl, wahlLesen } from "@/lib/cookie-wahl";
import { nutzungVorgemerkte, nutzungVormerken, phLoeschen } from "@/lib/browser/nutzung";
import type { NutzungKonfig } from "@/lib/nutzung";

type PostHog = typeof import("posthog-js/dist/module.full.no-external").default;
type Fenster = Window & {
  __preppedNutzung?: { ereignis: (name: string, eigenschaften?: Record<string, string | number | boolean>) => void; stoppen: () => void };
};

/** Seiten, deren Adresse Geheimnisse tragen kann (Links aus Mails) – dort nur der Pfad, nie der Rest */
const NUR_PFAD = /^\/(eingeladen|einladung|eltern|passwort-neu|email-bestaetigen|e|g)(\/|$)/;
/** Profil /@benutzername: Benutzernamen (oft von Kindern) nie mitschicken */
const PROFIL = /^\/@[^/]*/;

function statistikErlaubt(): boolean {
  const roh = document.cookie.split("; ").find((c) => c.startsWith(COOKIE_WAHL + "="));
  return Boolean(wahlLesen(roh?.slice(COOKIE_WAHL.length + 1))?.statistik);
}

function sessionAus(): boolean {
  try {
    return sessionStorage.getItem("prepped_nutzung_aus") === "1";
  } catch {
    return false;
  }
}

/** Adresse ohne Abfrage-Teil und Anker – außer utm_* (Herkunft von Werbung/Links) */
function adresseSaeubern(roh: unknown): unknown {
  if (typeof roh !== "string") return roh;
  try {
    const u = new URL(roh, location.origin);
    if (u.origin !== location.origin) return u.origin;
    if (PROFIL.test(u.pathname)) return u.origin + u.pathname.replace(PROFIL, "/@");
    const utm = NUR_PFAD.test(u.pathname) ? [] : [...u.searchParams].filter(([k]) => k.startsWith("utm_"));
    const q = new URLSearchParams(utm).toString();
    return u.origin + u.pathname + (q ? "?" + q : "");
  } catch {
    return undefined;
  }
}

/** Merkmale der Person in PostHog: Rolle und (falls bekannt) Land – wie PostHogs eigene GeoIP-Merkmale benannt */
function personMerkmale(konfig: Pick<NutzungKonfig, "rolle" | "herkunft">): Record<string, string> {
  const m: Record<string, string> = { rolle: konfig.rolle ?? "unbekannt" };
  const h = konfig.herkunft;
  if (h.$geoip_country_code) m.$geoip_country_code = h.$geoip_country_code;
  if (h.$geoip_country_name) m.$geoip_country_name = h.$geoip_country_name;
  return m;
}

/**
 * Nutzungsmessung mit PostHog (lib/nutzung.ts): lädt das SDK NUR, wenn im Cookie-Banner „Statistik“ erlaubt ist und
 * die Person gemessen werden darf (nicht unter 14, kein von einer Lehrkraft angelegtes Konto, keine Demo, kein „Als Nutzer ansehen“). Alles geht über
 * /api/nutzung (eigener Server, ohne IP und Cookies weiter). Keine PostHog-Cookies: Kennung im localStorage („ph_…“),
 * beim Widerruf gelöscht. Klicks ohne Text der Elemente, Sitzungsaufzeichnung mit allen Texten und Eingaben maskiert,
 * Bilder/Videos ausgeblendet.
 */
export default function NutzungMessen({ konfig }: { konfig: NutzungKonfig }) {
  const ph = useRef<PostHog | null>(null);
  const laedt = useRef(false);
  // Herkunftsland vom Server (lib/herkunft.ts) – immer das aktuelle, auch wenn das SDK schon läuft
  const herkunft = useRef(konfig.herkunft);
  useEffect(() => {
    herkunft.current = konfig.herkunft;
  }, [konfig.herkunft]);

  useEffect(() => {
    const w = window as Fenster;

    function stoppen() {
      const p = ph.current;
      if (p) {
        try {
          p.stopSessionRecording();
          p.opt_out_capturing();
          p.reset(true);
        } catch {
          /* egal */
        }
      }
      phLoeschen();
      // vorgemerkte Ereignisse (lib/browser/nutzung.ts) verwerfen
      nutzungVorgemerkte();
    }

    const darf = () => konfig.erlaubt && statistikErlaubt() && !sessionAus();

    async function starten() {
      if (ph.current) {
        // schon geladen (z. B. nach Widerruf und erneuter Erlaubnis)
        ph.current.opt_in_capturing();
        ph.current.startSessionRecording();
        return;
      }
      if (laedt.current) return;
      laedt.current = true;
      // komplettes SDK inkl. Aufzeichnung gebündelt: lädt keine Skripte von fremden Servern nach
      const { default: posthog } = await import("posthog-js/dist/module.full.no-external");
      posthog.init(konfig.schluessel, {
        api_host: "/api/nutzung",
        ui_host: "https://eu.posthog.com",
        defaults: "2025-11-30",
        persistence: "localStorage",
        person_profiles: "identified_only",
        capture_pageview: "history_change",
        capture_pageleave: true,
        // Klicks ja, aber ohne sichtbaren Text der Elemente (könnte Namen, Gruppennamen, Lerninhalte enthalten);
        // Eingaben nie, Attribute (z. B. value, href mit Tokens) nie
        autocapture: true,
        mask_all_text: true,
        mask_all_element_attributes: true,
        mask_personal_data_properties: true,
        disable_external_dependency_loading: true,
        disable_surveys: true,
        disable_product_tours: true,
        disable_conversations: true,
        advanced_disable_flags: true,
        capture_exceptions: false,
        session_recording: {
          maskAllInputs: true,
          maskTextSelector: "*",
          blockSelector: "img, video, canvas, iframe, svg image, [data-privat]",
          recordHeaders: false,
          recordBody: false,
          recordCrossOriginIframes: false,
        },
        before_send: (e) => {
          if (!e) return null;
          if (sessionAus() || !statistikErlaubt()) return null;
          const p = e.properties ?? {};
          for (const k of ["$current_url", "$referrer", "$initial_referrer", "$prev_pageview_pathname", "$session_entry_url"]) {
            if (k in p) p[k] = adresseSaeubern(p[k]);
          }
          if (typeof p.$pathname === "string" && NUR_PFAD.test(p.$pathname)) p.$pathname = p.$pathname.split("/").slice(0, 2).join("/");
          if (typeof p.$pathname === "string") p.$pathname = p.$pathname.replace(PROFIL, "/@");
          // Aufzeichnungen tragen die Adresse in ihren Meta-Einträgen (data.href) – genauso säubern
          if (e.event === "$snapshot" && Array.isArray(p.$snapshot_data)) {
            for (const s of p.$snapshot_data as { data?: { href?: unknown } }[]) if (s?.data && "href" in s.data) s.data.href = adresseSaeubern(s.data.href);
          }
          // Personen-Merkmale mit der ersten Adresse (posthog-js: $initial_person_info.u/.r, $initial_current_url)
          for (const satz of [e.$set, e.$set_once] as (Record<string, unknown> | undefined)[]) {
            if (!satz) continue;
            for (const k of ["$current_url", "$initial_current_url", "$referrer", "$initial_referrer"]) if (k in satz) satz[k] = adresseSaeubern(satz[k]);
            const info = satz.$initial_person_info as { u?: unknown; r?: unknown } | undefined;
            if (info && typeof info === "object") {
              if ("u" in info) info.u = adresseSaeubern(info.u);
              if ("r" in info) info.r = adresseSaeubern(info.r);
            }
          }
          // keine IP auswerten (der Proxy gibt sie ohnehin nicht weiter) – das Land kommt von unserem Server,
          // $geoip_disable verhindert, dass PostHog den Standort unseres Servers (Deutschland) einträgt
          p.$ip = null;
          for (const k of ["$geoip_country_code", "$geoip_country_name", "$geoip_continent_code", "$geoip_continent_name"]) delete p[k];
          Object.assign(p, herkunft.current);
          e.properties = p;
          return e;
        },
        loaded: (p) => {
          p.register({ umgebung: konfig.umgebung, installation: konfig.installation });
          if (konfig.kennung) p.identify(konfig.kennung, personMerkmale(konfig));
        },
      });
      ph.current = posthog;
      // was vor dem Laden gemeldet wurde (z. B. beim ersten Anzeigen einer Seite), jetzt nachschicken
      for (const [name, eigenschaften] of nutzungVorgemerkte()) if (darf()) posthog.capture(name, eigenschaften);
    }

    function pruefen(wahl?: CookieWahl | null) {
      const erlaubt = konfig.erlaubt && !sessionAus() && (wahl ? wahl.statistik : statistikErlaubt());
      if (erlaubt) void starten().catch(() => {});
      else stoppen();
    }

    w.__preppedNutzung = {
      ereignis: (name, eigenschaften) => {
        if (!darf()) return;
        if (ph.current) ph.current.capture(name, eigenschaften);
        // PostHog lädt gerade: aufheben und nach dem Laden schicken
        else if (laedt.current) nutzungVormerken(name, eigenschaften);
      },
      stoppen,
    };
    pruefen();
    const geaendert = (e: Event) => pruefen((e as CustomEvent<CookieWahl>).detail);
    window.addEventListener(COOKIE_GEAENDERT, geaendert);
    return () => window.removeEventListener(COOKIE_GEAENDERT, geaendert);
  }, [konfig]);

  // Kennung wechselt (anmelden/abmelden): verknüpfen bzw. trennen
  const { kennung, rolle } = konfig;
  const landCode = konfig.herkunft.$geoip_country_code;
  const landName = konfig.herkunft.$geoip_country_name;
  useEffect(() => {
    const p = ph.current;
    if (!p) return;
    if (kennung) p.identify(kennung, personMerkmale({ rolle, herkunft: { $geoip_disable: true, $geoip_country_code: landCode, $geoip_country_name: landName } }));
    else if (p.get_property("$user_state") === "identified") p.reset();
  }, [kennung, rolle, landCode, landName]);

  return null;
}
