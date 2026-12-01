import { useState } from "react";
import { Sprout, Landmark, ArrowRight, ShieldCheck, Lock } from "lucide-react";
import { WaruLogo } from "./WaruLogo";
import type { Plot, UserSession } from "../types/waru";

interface AccessPortalProps {
  plots: Plot[];
  onSelectSession: (session: UserSession) => void;
}

export function AccessPortal({ plots, onSelectSession }: AccessPortalProps) {
  const [selectedPlotCode, setSelectedPlotCode] = useState(
    plots[0]?.code || "ICA-PARC-01"
  );

  const activePlot =
    plots.find((p) => p.code === selectedPlotCode) || plots[0];

  const handleFarmerLogin = () => {
    onSelectSession({
      role: "farmer",
      displayName: activePlot?.farmer_name || "Carlos Mendoza",
      plotCode: activePlot?.code || "ICA-PARC-01",
      organization: activePlot
        ? `Parcela ${activePlot.code} · ${activePlot.crop_type}`
        : "Parcela ICA-PARC-01",
    });
  };

  const handleSponsorLogin = () => {
    onSelectSession({
      role: "sponsor",
      displayName: "Gerencia de Sostenibilidad",
      organization: "AgroExportadora Ica S.A.",
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8F6] flex flex-col justify-between">
      <header className="max-w-5xl w-full mx-auto px-6 pt-8 flex items-center justify-between">
        <WaruLogo />
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#526661] bg-white px-3 py-1.5 rounded-full border border-[#E2E8E4]">
          <Lock className="w-3.5 h-3.5 text-[#0D5C63]" />
          Acceso segmentado por rol (RBAC)
        </span>
      </header>

      <main className="max-w-5xl w-full mx-auto px-6 py-12 space-y-8">
        <div className="max-w-2xl space-y-2.5">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F1F1C]">
            Eficiencia hídrica verificable y micro-pagos en Stellar
          </h1>
          <p className="text-sm sm:text-base text-[#526661]">
            Selecciona el portal al que deseas ingresar. Cada perfil accede
            únicamente a su información operativa y se sincroniza de forma
            auditable a través del contrato{" "}
            <span className="font-mono text-[#0D5C63]">WaruVault</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tarjeta Portal Agricultor */}
          <div className="bg-white rounded-2xl p-6 border border-[#E2E8E4] flex flex-col justify-between gap-6 hover:border-[#14919B]/50 transition">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] border border-[#10B981]/20 flex items-center justify-center text-[#0D5C63]">
                <Sprout className="w-5 h-5" />
              </div>

              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#14919B]">
                  Portal Privado · Productor
                </span>
                <h2 className="text-xl font-semibold text-[#0F1F1C] mt-1">
                  Portal Agricultor
                </h2>
                <p className="text-sm text-[#526661] mt-1.5">
                  Monitorea la humedad de tu parcela, valida ciclos de riego
                  eficiente y recibe micro-pagos directos en tu billetera.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#526661]">
                  Cuenta demo de agricultor:
                </label>
                <select
                  value={selectedPlotCode}
                  onChange={(e) => setSelectedPlotCode(e.target.value)}
                  className="w-full bg-[#F7F8F6] border border-[#E2E8E4] rounded-xl px-3 py-2 text-sm text-[#0F1F1C] focus:outline-none focus:border-[#14919B]"
                >
                  {plots.length > 0 ? (
                    plots.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.farmer_name} — {p.code} ({p.crop_type})
                      </option>
                    ))
                  ) : (
                    <option value="ICA-PARC-01">
                      Carlos Mendoza — ICA-PARC-01 (Uva de mesa)
                    </option>
                  )}
                </select>
              </div>

              <ul className="text-xs text-[#526661] space-y-1.5 pt-1">
                <li>• Acceso exclusivo a su propia parcela e historial</li>
                <li>• Sin acceso a presupuestos ni bóvedas corporativas</li>
              </ul>
            </div>

            <button
              onClick={handleFarmerLogin}
              className="w-full py-3 px-4 rounded-xl bg-[#0D5C63] hover:bg-[#09464B] text-white text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Ingresar como Agricultor
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Tarjeta Portal Patrocinador B2B */}
          <div className="bg-white rounded-2xl p-6 border border-[#E2E8E4] flex flex-col justify-between gap-6 hover:border-[#14919B]/50 transition">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-xl bg-[#0D5C63]/10 border border-[#0D5C63]/15 flex items-center justify-center text-[#0D5C63]">
                <Landmark className="w-5 h-5" />
              </div>

              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#0D5C63]">
                  Portal Corporativo · B2B
                </span>
                <h2 className="text-xl font-semibold text-[#0F1F1C] mt-1">
                  Portal Patrocinador
                </h2>
                <p className="text-sm text-[#526661] mt-1.5">
                  Administra el fondo de incentivos en Soroban, audita los
                  litros ahorrados en la cuenca y exporta reportes para
                  Certificado Azul.
                </p>
              </div>

              <div className="rounded-xl bg-[#F7F8F6] border border-[#E2E8E4] px-3.5 py-2.5 text-xs">
                <div className="font-medium text-[#0F1F1C]">
                  AgroExportadora Ica S.A.
                </div>
                <div className="text-[#526661] mt-0.5">
                  Sesión demo · Programa de Valor Compartido Hídrico
                </div>
              </div>

              <ul className="text-xs text-[#526661] space-y-1.5 pt-1">
                <li>• Gestión de bóveda y fondeo vía Freighter Wallet</li>
                <li>• Auditoría agregada por código de parcela y exportación CSV</li>
              </ul>
            </div>

            <button
              onClick={handleSponsorLogin}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-[#F7F8F6] text-[#0D5C63] border border-[#0D5C63] text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Ingresar como Patrocinador B2B
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 text-xs text-[#526661] bg-white/80 border border-[#E2E8E4] rounded-xl p-4">
          <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
          <p>
            <strong className="text-[#0F1F1C]">
              Privacidad Off-Chain + Transparencia On-Chain:
            </strong>{" "}
            Los datos personales, acuerdos comerciales y reportes internos se
            aíslan por sesión en el servidor. En Stellar Testnet solo se
            registran direcciones públicas, códigos de parcela, litros
            verificados y la huella criptográfica SHA-256 de cada hito.
          </p>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto px-6 pb-6 text-xs text-[#526661]">
        Waru · Stellar Codember Perú 2026 · Modo Demo Testnet habilitado para
        evaluación
      </footer>
    </div>
  );
}