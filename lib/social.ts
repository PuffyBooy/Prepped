/**
 * Offizielle Social-Media-Profile von Prepped: Fußzeile der öffentlichen Seiten (components/oeffentlich/Rahmen.tsx)
 * und „sameAs“ in den strukturierten Daten (lib/suchmaschinen.ts PROFILE). Reihenfolge: Instagram, TikTok, LinkedIn.
 * Adressen: Instagram und TikTok @preppedat (Buffer-Kanäle), LinkedIn-Seite prepped-at.
 */
export const SOCIAL = [
  { id: "instagram", name: "Instagram", href: "https://www.instagram.com/preppedat/" },
  { id: "tiktok", name: "TikTok", href: "https://www.tiktok.com/@preppedat" },
  { id: "linkedin", name: "LinkedIn", href: "https://www.linkedin.com/company/prepped-at/" },
] as const;

export type SocialId = (typeof SOCIAL)[number]["id"];
