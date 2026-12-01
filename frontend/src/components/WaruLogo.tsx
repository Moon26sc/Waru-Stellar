export function WaruLogo() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Logo de Waru"
      >
        <rect width="36" height="36" rx="10" fill="#0D5C63" fillOpacity="0.08" />
        <path
          d="M7 11L12.5 25L18 13.5L23.5 25L29 11"
          stroke="#0D5C63"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 25L18 18.5L23.5 25"
          stroke="#14919B"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="flex items-center gap-2">
        <span className="text-xl font-semibold tracking-[-0.03em] text-[#0F1F1C]">
          waru
        </span>
        <span className="font-mono text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#0D5C63]/10 text-[#0D5C63] border border-[#0D5C63]/20">
          Testnet
        </span>
      </div>
    </div>
  );
}