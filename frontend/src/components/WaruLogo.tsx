interface WaruLogoProps {
  subtleTag?: string;
}

export function WaruLogo({ subtleTag }: WaruLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Waru"
      >
        <path
          d="M5 10L11.5 26L18 12.5L24.5 26L31 10"
          stroke="#0B4F55"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 26L18 18.5L24.5 26"
          stroke="#157A5E"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="flex items-baseline gap-2">
        <span className="text-lg font-semibold tracking-[-0.03em] text-[#162321]">
          waru
        </span>
        {subtleTag && (
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5B6B68]">
            {subtleTag}
          </span>
        )}
      </div>
    </div>
  );
}