import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { WaruLogo } from "./WaruLogo";
import type { Plot, UserSession, VaultStats } from "../types/waru";

interface AccessPortalProps {
  plots: Plot[];
  stats: VaultStats | null;
  onSelectSession: (session: UserSession) => void;
}

export function AccessPortal({
  plots,
  stats,
  onSelectSession,
}: AccessPortalProps) {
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
        ? `${activePlot.code} · ${activePlot.crop_type}`
        : "ICA-PARC-01 · Uva de mesa",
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
    <div className="min-h-screen bg-[#FAF9F5] text-[#162321] flex flex-col">
      {/* Barra mínima superior */}
      <header className="max-w-6xl w-full mx-auto px-6 sm:px-10 pt-8 flex items-center justify-between">
        <WaruLogo subtleTag="Testnet" />
        <span className="font-mono text-[11px] text-[#5B6B68]">
          Cuenca Ica · Chincha
        </span>
      </header>

      {/* Composición editorial 50/50 */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Columna izquierda: propósito + datos reales en vivo */}
        <section className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#0B4F55]">
              Inspirado en los Waru Waru · Construido en Stellar
            </p>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#162321]">
              Cada litro ahorrado en campo se convierte en ingreso directo.
            </h1>
            <p className="text-base text-[#5B6B68] max-w-xl leading-relaxed">
              Waru conecta sensores de humedad agrícola con bóvedas corporativas
              en Soroban: cuando el riego se mantiene en rango óptimo, el bono
              se acredita al productor en segundos y el ahorro queda auditado
              para el Certificado Azul.
            </p>
          </div>

          {/* Métricas vivas del contrato separadas por líneas finas */}
          <div className="pt-6 border-t border-[#E3DFD3] grid grid-cols-3 gap-6 max-w-lg">
            <div>
              <p className="text-xs text-[#5B6B68]">Agua verificada</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold text-[#162321]">
                {stats
                  ? `${stats.totalLitersSaved.toLocaleString("es-PE")} L`
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6B68]">Bonos pagados</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold text-[#157A5E]">
                {stats ? stats.milestoneCount : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6B68]">Fondo disponible</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold text-[#0B4F55]">
                {stats ? `${stats.vaultBalanceXlm.toFixed(0)} XLM` : "—"}
              </p>
            </div>
          </div>
        </section>

        {/* Columna derecha: accesos separados por rol sin tarjetas repetitivas */}
        <section className="lg:col-span-5 bg-white border border-[#E3DFD3] rounded-lg divide-y divide-[#E3DFD3]">
          <div className="px-6 py-4 flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-[0.1em] text-[#5B6B68]">
              Ingresar a un portal
            </span>
            <span className="font-mono text-[11px] text-[#5B6B68]">
              Sesiones aisladas
            </span>
          </div>

          {/* Acceso 1: Productor */}
          <div className="p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[#162321]">
                Soy agricultor
              </h2>
              <p className="text-sm text-[#5B6B68]">
                Revisa la humedad de tu parcela y cobra tus bonos de ahorro
                hídrico.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="plot-select"
                className="block text-xs text-[#5B6B68]"
              >
                Parcela registrada (demo)
              </label>
              <select
                id="plot-select"
                value={selectedPlotCode}
                onChange={(e) => setSelectedPlotCode(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E3DFD3] rounded-md px-3 py-2 text-sm text-[#162321] focus:outline-none focus:border-[#0B4F55]"
              >
                {plots.length > 0 ? (
                  plots.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.farmer_name} · {p.code} ({p.crop_type})
                    </option>
                  ))
                ) : (
                  <option value="ICA-PARC-01">
                    Carlos Mendoza · ICA-PARC-01 (Uva de mesa)
                  </option>
                )}
              </select>
            </div>

            <button
              onClick={handleFarmerLogin}
              className="w-full py-2.5 px-4 rounded-md bg-[#0B4F55] hover:bg-[#083B40] text-white text-sm font-medium flex items-center justify-between transition cursor-pointer"
            >
              <span>Abrir mi parcela</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {/* Acceso 2: Patrocinador B2B */}
          <div className="p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[#162321]">
                Soy patrocinador corporativo
              </h2>
              <p className="text-sm text-[#5B6B68]">
                Fondea la bóveda en Soroban y audita el ahorro por cuenca para
                reportes ESG.
              </p>
            </div>

            <button
              onClick={handleSponsorLogin}
              className="w-full py-2.5 px-4 rounded-md bg-[#FAF9F5] hover:bg-[#F1EEE5] text-[#162321] border border-[#D4CFC0] text-sm font-medium flex items-center justify-between transition cursor-pointer"
            >
              <span>Entrar como AgroExportadora Ica S.A.</span>
              <ArrowUpRight className="w-4 h-4 text-[#0B4F55]" />
            </button>
          </div>
        </section>
      </main>

      {/* Pie sobrio de privacidad */}
      <footer className="max-w-6xl w-full mx-auto px-6 sm:px-10 py-6 border-t border-[#E3DFD3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5B6B68]">
        <span>
          Datos personales y contratos aislados off-chain · Trazabilidad pública
          en Stellar Testnet.
        </span>
        <span className="font-mono">Stellar Codember Perú 2026</span>
      </footer>
    </div>
  );
}