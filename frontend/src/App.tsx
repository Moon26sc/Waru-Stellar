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

  const loadPublicBootstrap = useCallback(async () => {
    try {
      const [plotsData, statsData] = await Promise.all([
        api.getPlots(),
        api.getVaultStats(),
      ]);
      setPlots(plotsData);
      setStats(statsData);
    } catch {
      // Se reintenta si el backend aún está iniciando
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
        `No se pudo conectar con el backend (${(err as Error).message}).`
      );
    }
  }, []);

  useEffect(() => {
    loadPublicBootstrap();
  }, [loadPublicBootstrap]);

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
    loadPublicBootstrap();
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
      <AccessPortal
        plots={plots}
        stats={stats}
        onSelectSession={handleSelectSession}
      />
    );
  }

  const isFarmer = session.role === "farmer";
  const farmerPlot = isFarmer
    ? plots.find((p) => p.code === session.plotCode) || plots[0] || null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-waru-canvas text-waru-ink relative overflow-x-hidden">
      {/* Textura topográfica Waru Waru desvanecida en la parte superior */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-14 h-48 bg-waru-channels [mask-image:linear-gradient(to_bottom,black_15%,transparent)]"
      />

      <Navbar
        session={session}
        onLogout={handleLogout}
        walletAddress={walletAddress}
        onConnectWallet={handleConnectWallet}
        contractId={stats?.contractId || DEFAULT_CONTRACT_ID}
      />

      <main
        className={`relative z-10 flex-1 w-full mx-auto px-4 sm:px-6 py-8 space-y-6 ${
          isFarmer ? "max-w-xl" : "max-w-6xl"
        }`}
      >
        {bannerError && (
          <div className="p-3.5 rounded-lg bg-waru-clay-soft border border-waru-clay/30 text-xs text-waru-clay flex items-center justify-between gap-3">
            <span>{bannerError}</span>
            <button
              onClick={() => setBannerError(null)}
              className="font-semibold underline hover:text-waru-ink transition cursor-pointer shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}

        {isFarmer ? (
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
    </div>
  );
}