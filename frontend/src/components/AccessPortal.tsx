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
    <div className="min-h-screen bg-waru-canvas text-waru-ink flex flex-col relative overflow-x-hidden">
      {/* Franja superior con motivo geométrico Waru Waru muy sutil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-waru-channels [mask-image:linear-gradient(to_bottom,black_30%,transparent)]"
      />

      {/* Barra superior */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pt-7 pb-4 flex items-center justify-between border-b border-waru-border/70">
        <WaruLogo subtleTag="Testnet" />
        <div className="flex items-center gap-2.5 bg-waru-surface/90 border border-waru-border rounded-full px-3.5 py-1.5">
          <span className="w-2 h-2 rounded-full bg-waru-vid waru-live-dot" />
          <span className="font-mono text-[11px] text-waru-ink">
            Cuenca Ica · Chincha
          </span>
        </div>
      </header>

      {/* Composición editorial 50/50 */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
        {/* Columna izquierda: narrativa Waru + franja viva on-chain */}
        <section className="lg:col-span-7 space-y-8">
          <div className="space-y-5">
            {/* Etiqueta editorial con esquema SVG mínimo de camellón y canal Waru Waru */}
            <div className="inline-flex items-center gap-3">
              <svg
                width="34"
                height="16"
                viewBox="0 0 34 16"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M1 11.5C4.5 11.5 5.5 4.5 9.5 4.5C13.5 4.5 14.5 11.5 18 11.5C21.5 11.5 22.5 4.5 26.5 4.5C30 4.5 31 11.5 33 11.5"
                  stroke="#16804E"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M5 14H14M20 14H29"
                  stroke="#14919B"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="17" cy="3" r="1.75" fill="#C67D14" />
              </svg>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-waru-canal font-medium">
                Inspirado en los Waru Waru · Stellar Soroban
              </p>
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-waru-ink">
              Cada litro ahorrado en campo se convierte en{" "}
              <span className="text-waru-canal">ingreso directo</span>.
            </h1>

            <p className="text-base text-waru-muted max-w-xl leading-relaxed">
              Waru conecta lecturas de humedad agrícola con bóvedas corporativas
              en Soroban: cuando el riego se mantiene en rango óptimo, el bono
              se acredita al productor en segundos y el ahorro queda auditado
              para el Certificado Azul.
            </p>
          </div>

          {/* Banda de métricas reales leídas desde el contrato Soroban */}
          <div className="rounded-xl bg-waru-canal-deep bg-waru-channels-dark text-white p-6 sm:p-7 border border-waru-canal/40 shadow-[0_14px_34px_rgba(7,79,85,0.14)] max-w-xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/15">
              <span className="font-mono text-[11px] uppercase tracking-[0.13em] text-[#A7E6E8]">
                Impacto verificado on-chain
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#B7F2D4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
                En vivo · Testnet
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-6">
              <div>
                <p className="text-xs text-[#C6E5E7]">Agua verificada</p>
                <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tracking-tight text-white">
                  {stats
                    ? `${stats.totalLitersSaved.toLocaleString("es-PE")}`
                    : "—"}
                  {stats && (
                    <span className="ml-1 text-sm font-normal text-[#8EE2E5]">
                      L
                    </span>
                  )}
                </p>
              </div>

              <div className="border-l border-white/15 pl-4 sm:pl-6">
                <p className="text-xs text-[#C6E5E7]">Bonos pagados</p>
                <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tracking-tight text-[#7CEAB2]">
                  {stats ? stats.milestoneCount : "—"}
                </p>
              </div>

              <div className="border-l border-white/15 pl-4 sm:pl-6">
                <p className="text-xs text-[#C6E5E7]">Fondo disponible</p>
                <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tracking-tight text-[#FBD38D]">
                  {stats ? `${stats.vaultBalanceXlm.toFixed(0)}` : "—"}
                  {stats && (
                    <span className="ml-1 text-xs font-normal text-[#FDE6B8]">
                      XLM
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Columna derecha: accesos separados por rol con identidad cromática propia */}
        <section className="lg:col-span-5 bg-waru-surface border border-waru-border rounded-xl shadow-[0_12px_32px_rgba(19,42,39,0.06)] overflow-hidden divide-y divide-waru-border">
          <div className="px-6 py-4 bg-waru-sand/70 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-waru-ink">
              Ingresar a un portal
            </span>
            <span className="font-mono text-[11px] text-waru-muted">
              Sesiones aisladas
            </span>
          </div>

          {/* Acceso 1: Productor (Verde Vid — Campo) */}
          <div className="p-6 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-waru-ink">
                  Soy agricultor
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-waru-vid-soft text-waru-vid font-mono text-[11px] font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-waru-vid" />
                  Campo
                </span>
              </div>
              <p className="text-sm text-waru-muted leading-relaxed">
                Revisa la humedad de tu parcela y cobra tus bonos de ahorro
                hídrico sin comisiones.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="plot-select"
                className="block text-xs font-medium text-waru-muted"
              >
                Parcela registrada (demo)
              </label>
              <select
                id="plot-select"
                value={selectedPlotCode}
                onChange={(e) => setSelectedPlotCode(e.target.value)}
                className="w-full bg-waru-canvas border border-waru-border rounded-lg px-3.5 py-2.5 text-sm text-waru-ink focus:outline-none focus:border-waru-vid focus:ring-2 focus:ring-waru-vid/15 transition"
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
              className="w-full py-2.5 px-4 rounded-lg bg-waru-vid hover:bg-[#11693F] text-white text-sm font-medium flex items-center justify-between transition cursor-pointer shadow-[0_4px_12px_rgba(22,128,78,0.22)]"
            >
              <span>Abrir mi parcela</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {/* Acceso 2: Patrocinador B2B (Azul Canal — Certificado Azul) */}
          <div className="p-6 space-y-4 bg-waru-canal-soft/25">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-waru-ink">
                  Soy patrocinador corporativo
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-waru-canal-soft text-waru-canal font-mono text-[11px] font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-waru-canal-bright" />
                  Bóveda B2B
                </span>
              </div>
              <p className="text-sm text-waru-muted leading-relaxed">
                Fondea la bóveda en Soroban y audita el ahorro por cuenca para
                reportes ESG y Certificado Azul.
              </p>
            </div>

            <button
              onClick={handleSponsorLogin}
              className="w-full py-2.5 px-4 rounded-lg bg-waru-surface hover:bg-waru-canal text-waru-canal-deep hover:text-white border border-waru-canal/30 text-sm font-medium flex items-center justify-between transition cursor-pointer group"
            >
              <span>Entrar como AgroExportadora Ica S.A.</span>
              <ArrowUpRight className="w-4 h-4 text-waru-canal group-hover:text-white transition" />
            </button>
          </div>
        </section>
      </main>

      {/* Pie sobrio de privacidad */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 py-6 border-t border-waru-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-waru-muted">
        <span>
          Datos personales y contratos aislados off-chain · Trazabilidad pública
          en Stellar Testnet.
        </span>
        <span className="font-mono text-waru-canal">
          Stellar Codember Perú 2026
        </span>
      </footer>
    </div>
  );
}