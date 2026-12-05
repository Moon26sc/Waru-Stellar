interface WaruLogoProps {
  subtleTag?: string;
}

export function WaruLogo({ subtleTag }: WaruLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Waru"
      >
        {/* Trazo principal W: camellones y canal */}
        <path
          d="M5 10L11.5 25L18 12.5L24.5 25L31 10"
          stroke="#0B6E75"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Cresta interna en verde vid */}
        <path
          d="M11.5 25L18 18L24.5 25"
          stroke="#16804E"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Línea de agua del canal Waru Waru */}
        <path
          d="M9 30.5H27"
          stroke="#14919B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        {/* Punto solar mínimo */}
        <circle cx="18" cy="6.5" r="2" fill="#C67D14" />
      </svg>

      <div className="flex items-center gap-2">
        <span className="text-lg font-semibold tracking-[-0.03em] text-waru-ink leading-none">
          waru
        </span>
        {subtleTag && (
          <span className="px-2 py-0.5 rounded-md bg-waru-sand border border-waru-border font-mono text-[10px] font-medium uppercase tracking-[0.11em] text-waru-canal-deep leading-none">
            {subtleTag}
          </span>
        )}
      </div>
    </div>
  );
}