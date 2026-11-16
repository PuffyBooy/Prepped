/** Das Prepped-Logo: ein abgehaktes Kästchen in Limettengrün und der Schriftzug „prepped“. */
export default function Logo({ groesse = 30 }: { groesse?: number }) {
  return (
    <>
      <svg className="logo-haken" width={groesse} height={groesse} viewBox="0 0 54 54" aria-hidden="true">
        <rect x="3" y="3" width="48" height="48" rx="12" strokeWidth="4" />
        <path d="M15 28l8 8 16-18" fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>prepped</span>
    </>
  );
}
