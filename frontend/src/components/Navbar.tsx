import { useState } from "react";
import { Check, Copy, Wallet, LogOut } from "lucide-react";
import { WaruLogo } from "./WaruLogo";
import type { UserSession } from "../types/waru";

interface NavbarProps {
  session: UserSession;
  onLogout: () => void;
  walletAddress: string | null;
  onConnectWallet: () => Promise<void>;
  contractId: string;
}

export function Navbar({
  session,
  onLogout,
  walletAddress,
  onConnectWallet,
  contractId,
}: NavbarProps) {
  const [copied, setCopied] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const shortAddr = (addr: string) => `${addr.slice(0, 4)}...${addr.slice(-4)}`;

  const handleCopyContract = async () => {
    await navigator.clipboard.writeText(contractId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await onConnectWallet();
    } finally {
      setConnecting(false);
    }
  };

  const isFarmer = session.role === "farmer";

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F5]/95 backdrop-blur border-b border-[#E3DFD3]">
      <div
        className={`${
          isFarmer ? "max-w-xl" : "max-w-6xl"
        } mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-3">
          <WaruLogo subtleTag={isFarmer ? "Campo" : "Bóveda B2B"} />
          {!isFarmer && (
            <span className="hidden md:inline-block text-xs text-[#5B6B68] pl-3 border-l border-[#E3DFD3]">
              {session.organization}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isFarmer && (
            <button
              onClick={handleCopyContract}
              title="Copiar Contract ID"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E3DFD3] bg-white hover:bg-[#F3F1EA] text-xs font-mono text-[#5B6B68] transition cursor-pointer"
            >
              <span>{shortAddr(contractId)}</span>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#157A5E]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {!isFarmer && (
            <button
              onClick={handleConnect}
              disabled={connecting}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                walletAddress
                  ? "bg-white text-[#0B4F55] border border-[#0B4F55]/30 font-mono"
                  : "bg-[#0B4F55] hover:bg-[#083B40] text-white"
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>
                {walletAddress
                  ? shortAddr(walletAddress)
                  : connecting
                    ? "Conectando..."
                    : "Conectar Freighter"}
              </span>
            </button>
          )}

          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#5B6B68] hover:text-[#162321] hover:bg-[#EFECE3] transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </div>
    </header>
  );
}