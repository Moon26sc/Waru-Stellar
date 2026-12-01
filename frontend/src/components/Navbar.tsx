import { useState } from "react";
import {
  Check,
  Copy,
  Sprout,
  Landmark,
  Wallet,
  LogOut,
} from "lucide-react";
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

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#E2E8E4]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <WaruLogo />

          {/* Insignia de rol activo (sin acceso al otro portal) */}
          <div className="hidden md:flex items-center gap-2 pl-4 border-l border-[#E2E8E4]">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${
                session.role === "farmer"
                  ? "bg-[#ECFDF5] text-[#0D5C63]"
                  : "bg-[#0D5C63]/10 text-[#0D5C63]"
              }`}
            >
              {session.role === "farmer" ? (
                <Sprout className="w-3.5 h-3.5" />
              ) : (
                <Landmark className="w-3.5 h-3.5" />
              )}
              {session.role === "farmer"
                ? "Portal Agricultor"
                : "Portal Patrocinador"}
            </span>
            <div className="text-xs leading-tight">
              <div className="font-medium text-[#0F1F1C]">
                {session.displayName}
              </div>
              <div className="text-[#526661] text-[11px]">
                {session.organization}
              </div>
            </div>
          </div>
        </div>

        {/* Acciones de sesión y wallet */}
        <div className="flex items-center gap-2">
          {session.role === "sponsor" && (
            <button
              onClick={handleCopyContract}
              title="Copiar Contract ID de Soroban"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] bg-[#F7F8F6] hover:bg-[#EDF1EE] text-xs font-mono text-[#526661] transition cursor-pointer"
            >
              <span>{shortAddr(contractId)}</span>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            onClick={handleConnect}
            disabled={connecting}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
              walletAddress
                ? "bg-[#ECFDF5] text-[#0D5C63] border border-[#10B981]/30 font-mono text-xs"
                : "bg-[#0D5C63] hover:bg-[#09464B] text-white"
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span className="hidden sm:inline">
              {walletAddress
                ? shortAddr(walletAddress)
                : connecting
                  ? "Conectando..."
                  : "Conectar Freighter"}
            </span>
          </button>

          <button
            onClick={onLogout}
            title="Cerrar sesión y cambiar de portal"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8E4] bg-white hover:bg-[#F7F8F6] text-xs sm:text-sm font-medium text-[#526661] hover:text-[#0F1F1C] transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </div>
    </header>
  );
}