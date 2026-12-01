import { useEffect, useState, useCallback } from "react";
import { AccessPortal } from "./components/AccessPortal";
import { Navbar } from "./components/Navbar";
import { FarmerView } from "./components/FarmerView";
import { SponsorView } from "./components/SponsorView";
import { api } from "./services/api";
import { connectFreighterWallet } from "./services/freighter";
import type {
  Milestone,
  Plot,
  TelemetryReading,
  UserSession,
  VaultStats,
} from "./types/waru";

const DEFAULT_CONTRACT_ID =
  import.meta.env.VITE_CONTRACT_ID ||
  "CBUISZFACCGUNSN4GOJ42OE6TUDVURWSXJT4AY7GZGBO5D35SBET3XRP";

const SESSION_KEY = "waru_active_session";

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    return saved ? (JSON.parse(saved) as UserSession) : null;
  });

  const [plots, setPlots] = useState<Plot[]>([]);
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [stats, setStats] = useState<VaultStats | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const loadPlots = useCallback(async () => {
    try {
      const plotsData = await api.getPlots();
      setPlots(plotsData);
    } catch {
      // Se reintenta al iniciar sesión si el backend aún está levantando
    }
  }, []);

  const loadRoleData = useCallback(async (activeSession: UserSession) => {
    try {
      if (activeSession.role === "farmer") {
        const [readingsRes, milestonesData] = await Promise.all([
          api.getPlotReadings(activeSession.plotCode),
          api.getMilestones(),
        ]);
        setReadings(readingsRes.readings);
        setMilestones(
          milestonesData.filter((m) => m.plot_code === activeSession.plotCode)
        );
      } else {
        const [statsData, milestonesData] = await Promise.all([
          api.getVaultStats(),
          api.getMilestones(),
        ]);
        setStats(statsData);
        setMilestones(milestonesData);
      }
      setBannerError(null);
    } catch (err) {
      setBannerError(
        `No se pudo conectar con el backend (${(err as Error).message}). Verifica que corra en localhost:4000.`
      );
    }
  }, []);

  useEffect(() => {
    loadPlots();
  }, [loadPlots]);

  useEffect(() => {
    if (session) {
      loadRoleData(session);
    }
  }, [session, loadRoleData]);

  const handleSelectSession = (nextSession: UserSession) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setBannerError(null);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setBannerError(null);
  };

  const handleConnectWallet = async () => {
    try {
      const address = await connectFreighterWallet();
      setWalletAddress(address);
      setBannerError(null);
    } catch (err) {
      setBannerError((err as Error).message);
    }
  };

  const handleValidateAndPayout = async (params: {
    plotCode: string;
    moisturePct: number;
    litersApplied: number;
    temperatureC: number;
    farmerWallet?: string;
  }) => {
    const res = await api.validateAndPayout(params);
    if (session) {
      await loadRoleData(session);
    }
    return res;
  };

  if (!session) {
    return (
      <AccessPortal plots={plots} onSelectSession={handleSelectSession} />
    );
  }

  const farmerPlot =
    session.role === "farmer"
      ? plots.find((p) => p.code === session.plotCode) || plots[0] || null
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6]">
      <Navbar
        session={session}
        onLogout={handleLogout}
        walletAddress={walletAddress}
        onConnectWallet={handleConnectWallet}
        contractId={stats?.contractId || DEFAULT_CONTRACT_ID}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {bannerError && (
          <div className="p-3.5 rounded-xl bg-[#FEF3C7] border border-[#D97706]/30 text-xs text-[#92400E] flex items-center justify-between gap-3">
            <span>{bannerError}</span>
            <button
              onClick={() => setBannerError(null)}
              className="font-semibold underline cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {session.role === "farmer" ? (
          <FarmerView
            plot={farmerPlot}
            readings={readings}
            milestones={milestones}
            walletAddress={walletAddress}
            onValidateAndPayout={handleValidateAndPayout}
          />
        ) : (
          <SponsorView
            stats={stats}
            milestones={milestones}
            walletAddress={walletAddress}
            onConnectWallet={handleConnectWallet}
            onRefreshData={() => loadRoleData(session)}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E8E4] bg-white py-4 text-center text-xs text-[#526661]">
        Waru · Stellar Codember Perú 2026 · Contrato en Testnet:{" "}
        <a
          href={`https://stellar.expert/explorer/testnet/contract/${stats?.contractId || DEFAULT_CONTRACT_ID}`}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-[#14919B] hover:underline"
        >
          {(stats?.contractId || DEFAULT_CONTRACT_ID).slice(0, 10)}...
          {(stats?.contractId || DEFAULT_CONTRACT_ID).slice(-6)}
        </a>
      </footer>
    </div>
  );
}  