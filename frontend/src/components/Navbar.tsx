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
    <header className="sticky top-0 z-30 bg-waru-canvas/95 backdrop-blur-md border-b border-waru-border/85">
      {/* Acento mínimo superior que distingue el rol activo */}
      <div
        className={`h-[3px] w-full ${
          isFarmer ? "bg-waru-vid" : "bg-waru-canal-deep"
        }`}
      />

      <div
        className={`${
          isFarmer ? "max-w-xl" : "max-w-6xl"
        } mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <WaruLogo subtleTag={isFarmer ? "Campo" : "Bóveda B2B"} />
          {!isFarmer && (
            <span className="hidden md:inline-block text-xs font-medium text-waru-muted pl-3 border-l border-waru-border truncate">
              {session.organization}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isFarmer && (
            <button
              onClick={handleCopyContract}
              title="Copiar Contract ID"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono transition cursor-pointer ${
                copied
                  ? "bg-waru-vid-soft border-waru-vid/30 text-waru-vid"
                  : "bg-waru-surface border-waru-border hover:border-waru-canal/35 hover:bg-waru-sand/70 text-waru-muted hover:text-waru-ink"
              }`}
            >
              <span>{copied ? "Copiado" : shortAddr(contractId)}</span>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-waru-vid" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-waru-canal" />
              )}
            </button>
          )}

          {!isFarmer && (
            <button
              onClick={handleConnect}
              disabled={connecting}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                walletAddress
                  ? "bg-waru-canal-soft/80 hover:bg-waru-canal-soft text-waru-canal-deep border border-waru-canal/30 font-mono"
                  : "bg-waru-canal-deep hover:bg-waru-canal text-white shadow-[0_2px_8px_rgba(7,79,85,0.2)]"
              }`}
            >
              {walletAddress ? (
                <span className="w-1.5 h-1.5 rounded-full bg-waru-vid" />
              ) : (
                <Wallet className="w-3.5 h-3.5 text-[#8EE2E5]" />
              )}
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-waru-muted hover:text-waru-ink hover:bg-waru-sand border border-transparent hover:border-waru-border/80 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </div>
    </header>
  );
}