import { useState } from "react";
import {
  Droplets,
  Coins,
  Gauge,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Sparkles,
  Loader2,
  MapPin,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
} from "recharts";
import type {
  Milestone,
  Plot,
  TelemetryReading,
  ValidationResponse,
} from "../types/waru";

interface FarmerViewProps {
  plot: Plot | null;
  readings: TelemetryReading[];
  milestones: Milestone[];
  walletAddress: string | null;
  onValidateAndPayout: (params: {
    plotCode: string;
    moisturePct: number;
    litersApplied: number;
    temperatureC: number;
    farmerWallet?: string;
  }) => Promise<ValidationResponse>;
}

export function FarmerView({
  plot,
  readings,
  milestones,
  walletAddress,
  onValidateAndPayout,
}: FarmerViewProps) {
  const [moisturePct, setMoisturePct] = useState(56);
  const [litersApplied, setLitersApplied] = useState(2750);
  const [temperatureC, setTemperatureC] = useState(27.2);
  const [payToConnectedWallet, setPayToConnectedWallet] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<ValidationResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!plot) {
    return (
      <div className="p-8 text-center text-[#526661]">
        Cargando datos de tu parcela...
      </div>
    );
  }

  // Solo hitos pertenecientes a esta parcela
  const myMilestones = milestones.filter((m) => m.plot_code === plot.code);
  const myPaidMilestones = myMilestones.filter((m) => m.status === "PAID");

  const totalSavedPlot = myPaidMilestones.reduce(
    (acc, m) => acc + m.liters_saved,
    0
  );
  const totalEarnedPlot = myPaidMilestones.reduce(
    (acc, m) => acc + m.payout_amount,
    0
  );

  const previewSaved = Math.max(0, plot.baseline_liters - litersApplied);
  const previewOptimal =
    moisturePct >= plot.optimal_min_moisture &&
    moisturePct <= plot.optimal_max_moisture;
  const previewPayout =
    previewOptimal && previewSaved > 0
      ? Math.min(previewSaved * 0.004, 15)
      : 0;

  const chartData =
    readings.length > 0
      ? readings.map((r, i) => ({
          label: `C${i + 1}`,
          humedad: r.moisture_pct,
          litros: r.liters_applied,
        }))
      : [
          { label: "Base 1", humedad: 51, litros: 3100 },
          { label: "Base 2", humedad: 55, litros: 2900 },
          { label: "Actual", humedad: moisturePct, litros: litersApplied },
        ];

  const handlePresetOptimal = () => {
    setMoisturePct(56);
    setLitersApplied(Math.round(plot.baseline_liters * 0.68));
    setTemperatureC(26.8);
    setErrorMsg(null);
  };

  const handlePresetOverwater = () => {
    setMoisturePct(78);
    setLitersApplied(plot.baseline_liters + 350);
    setTemperatureC(25.4);
    setErrorMsg(null);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await onValidateAndPayout({
        plotCode: plot.code,
        moisturePct,
        litersApplied,
        temperatureC,
        farmerWallet:
          payToConnectedWallet && walletAddress ? walletAddress : undefined,
      });
      setLastResult(res);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado privado de la parcela */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F1F1C]">
            Hola, {plot.farmer_name}
          </h1>
          <p className="text-sm text-[#526661] mt-0.5">
            Gestiona el riego eficiente de tu parcela y recibe tus recompensas
            en tiempo real.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 bg-white border border-[#E2E8E4] rounded-xl px-3.5 py-2 text-xs">
          <MapPin className="w-4 h-4 text-[#0D5C63]" />
          <span className="font-mono font-semibold text-[#0F1F1C]">
            {plot.code}
          </span>
          <span className="text-[#526661]">· {plot.crop_type}</span>
        </div>
      </div>

      {/* Franja de 3 KPIs propios */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8E4]">
          <div className="flex items-center justify-between text-[#526661] text-xs font-medium">
            <span>Humedad de tu suelo</span>
            <Gauge className="w-4 h-4 text-[#14919B]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-[#0F1F1C]">
              {moisturePct}%
            </span>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                previewOptimal
                  ? "bg-[#ECFDF5] text-[#10B981]"
                  : "bg-[#FEF3C7] text-[#D97706]"
              }`}
            >
              {previewOptimal ? "Rango óptimo" : "Fuera de rango"}
            </span>
          </div>
          <p className="text-xs text-[#526661] mt-2">
            Objetivo {plot.crop_type}:{" "}
            <span className="font-mono">
              {plot.optimal_min_moisture}%–{plot.optimal_max_moisture}%
            </span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E2E8E4]">
          <div className="flex items-center justify-between text-[#526661] text-xs font-medium">
            <span>Tu agua ahorrada verificada</span>
            <Droplets className="w-4 h-4 text-[#14919B]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-[#0F1F1C]">
              {totalSavedPlot.toLocaleString("es-PE")} L
            </span>
          </div>
          <p className="text-xs text-[#526661] mt-2">
            Línea base de referencia:{" "}
            <span className="font-mono">
              {plot.baseline_liters.toLocaleString("es-PE")} L
            </span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E2E8E4]">
          <div className="flex items-center justify-between text-[#526661] text-xs font-medium">
            <span>Tus recompensas acumuladas</span>
            <Coins className="w-4 h-4 text-[#10B981]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-[#10B981]">
              +{totalEarnedPlot.toFixed(2)}
            </span>
            <span className="font-mono text-sm font-medium text-[#526661]">
              XLM
            </span>
          </div>
          <p className="text-xs text-[#526661] mt-2 font-mono truncate">
            Billetera: {plot.farmer_wallet.slice(0, 8)}...
            {plot.farmer_wallet.slice(-6)}
          </p>
        </div>
      </div>

      {/* Panel principal: 2 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Izquierda: Gráfica y Simulador de sensores */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#E2E8E4] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F1F1C]">
                Telemetría de Humedad del Suelo
              </h2>
              <p className="text-xs text-[#526661]">
                Banda verde indica el rango óptimo validado para tu cultivo
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handlePresetOptimal}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#ECFDF5] text-[#0D5C63] border border-[#10B981]/30 hover:bg-[#D1FAE5] transition cursor-pointer"
              >
                Simular riego óptimo
              </button>
              <button
                onClick={handlePresetOverwater}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FEF3C7] text-[#B45309] border border-[#D97706]/30 hover:bg-[#FDE68A] transition cursor-pointer"
              >
                Simular sobrerriego
              </button>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="waruMoisture" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14919B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#14919B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDF1EE" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#526661" }}
                />
                <YAxis
                  domain={[20, 95]}
                  tick={{ fontSize: 11, fill: "#526661" }}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8E4",
                    fontSize: "12px",
                  }}
                />
                <ReferenceArea
                  y1={plot.optimal_min_moisture}
                  y2={plot.optimal_max_moisture}
                  fill="#10B981"
                  fillOpacity={0.12}
                />
                <Area
                  type="monotone"
                  dataKey="humedad"
                  stroke="#14919B"
                  strokeWidth={2.5}
                  fill="url(#waruMoisture)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EDF1EE]">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#526661] font-medium">
                  Humedad medida
                </span>
                <span className="font-mono font-semibold text-[#0F1F1C]">
                  {moisturePct}%
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={90}
                value={moisturePct}
                onChange={(e) => setMoisturePct(Number(e.target.value))}
                className="w-full accent-[#0D5C63] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#526661] font-medium">
                  Agua aplicada (ciclo)
                </span>
                <span className="font-mono font-semibold text-[#0F1F1C]">
                  {litersApplied.toLocaleString("es-PE")} L
                </span>
              </div>
              <input
                type="range"
                min={1500}
                max={5000}
                step={50}
                value={litersApplied}
                onChange={(e) => setLitersApplied(Number(e.target.value))}
                className="w-full accent-[#0D5C63] cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Derecha: Validador dMRV y Liberación */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#E2E8E4] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F1F1C]">
                Validación de Ciclo y Cobro
              </h2>
              <p className="text-xs text-[#526661]">
                Envía la lectura de tu parcela para liberar tu incentivo
              </p>
            </div>

            <div className="rounded-xl bg-[#F7F8F6] border border-[#E2E8E4] p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#526661]">Ahorro estimado</span>
                <span className="font-mono font-semibold text-[#0F1F1C]">
                  {previewSaved.toLocaleString("es-PE")} L
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#526661]">Estado de humedad</span>
                <span
                  className={`font-medium ${
                    previewOptimal ? "text-[#10B981]" : "text-[#D97706]"
                  }`}
                >
                  {previewOptimal ? "Cumple criterio" : "Sobrerriego / Estrés"}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E2E8E4]">
                <span className="text-[#526661] font-medium">
                  Recompensa estimada
                </span>
                <span className="font-mono text-base font-semibold text-[#0D5C63]">
                  +{previewPayout.toFixed(2)} XLM
                </span>
              </div>
            </div>

            {walletAddress ? (
              <label className="flex items-center gap-2 text-xs text-[#526661] cursor-pointer">
                <input
                  type="checkbox"
                  checked={payToConnectedWallet}
                  onChange={(e) => setPayToConnectedWallet(e.target.checked)}
                  className="rounded accent-[#0D5C63]"
                />
                <span>
                  Recibir en mi Freighter conectada (
                  <span className="font-mono">
                    {walletAddress.slice(0, 4)}...{walletAddress.slice(-4)}
                  </span>
                  )
                </span>
              </label>
            ) : (
              <p className="text-xs text-[#526661] bg-[#F7F8F6] px-3 py-2 rounded-lg border border-[#E2E8E4]">
                Tu recompensa se depositará automáticamente en la billetera
                registrada de tu parcela (sin comisiones para ti).
              </p>
            )}
          </div>

          <div className="space-y-3">
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-[#0D5C63] hover:bg-[#09464B] disabled:opacity-60 text-white font-medium text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Validando y confirmando en Stellar...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Validar y liberar micro-pago
                </>
              )}
            </button>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmación instantánea */}
      {lastResult && (
        <div
          className={`rounded-2xl p-5 border ${
            lastResult.approved
              ? "bg-[#ECFDF5] border-[#10B981]/30"
              : "bg-[#FEF3C7]/60 border-[#D97706]/30"
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                {lastResult.approved ? (
                  <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-[#D97706]" />
                )}
                <h3 className="font-semibold text-[#0F1F1C]">
                  {lastResult.approved
                    ? `Pago recibido en Testnet: +${lastResult.milestone.payout_amount.toFixed(2)} XLM`
                    : "Ciclo rechazado — sin liberación de pago"}
                </h3>
              </div>
              <p className="text-sm text-[#0F1F1C]/85">
                {lastResult.milestone.ai_summary}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-[#526661]">
                <span>
                  Evidencia SHA-256:{" "}
                  {lastResult.milestone.evidence_hash.slice(0, 16)}...
                </span>
                {lastResult.approved && <span>Fee de red: ~0.00001 XLM</span>}
              </div>
            </div>

            {lastResult.stellar && (
              <a
                href={lastResult.stellar.explorerTxUrl}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#10B981]/40 text-sm font-medium text-[#0D5C63] hover:bg-[#F7F8F6] transition"
              >
                Ver comprobante
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Historial privado del agricultor */}
      <div className="bg-white rounded-2xl border border-[#E2E8E4] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8E4]">
          <h2 className="text-base font-semibold text-[#0F1F1C]">
            Tus últimos pagos y validaciones
          </h2>
        </div>
        <div className="divide-y divide-[#EDF1EE]">
          {myMilestones.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-[#526661]">
              Aún no registras ciclos validados en esta sesión.
            </p>
          ) : (
            myMilestones.slice(0, 6).map((m) => (
              <div
                key={m.id}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <div className="font-medium text-[#0F1F1C]">
                    {m.status === "PAID"
                      ? `Ahorro verificado: ${m.liters_saved.toLocaleString("es-PE")} L`
                      : "Ciclo rechazado por sobrerriego / estrés"}
                  </div>
                  <div className="text-xs font-mono text-[#526661]">
                    {new Date(m.created_at).toLocaleString("es-PE", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span
                    className={`font-mono font-semibold ${
                      m.status === "PAID"
                        ? "text-[#10B981]"
                        : "text-[#D97706]"
                    }`}
                  >
                    {m.payout_amount > 0
                      ? `+${m.payout_amount.toFixed(2)} XLM`
                      : "0.00 XLM"}
                  </span>
                  {m.tx_hash && (
                    <a
                      href={`https://stellar.expert/explorer/testnet/tx/${m.tx_hash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono text-[#14919B] hover:underline"
                    >
                      Recibo <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}