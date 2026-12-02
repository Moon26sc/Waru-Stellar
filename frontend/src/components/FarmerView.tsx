import { useState, useRef } from "react";
import {
  Check,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  SlidersHorizontal,
  X,
  Droplets,
  Loader2,
} from "lucide-react";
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

const PEN_PER_XLM_REF = 0.46; // Referencia visual orientativa para campo

const PROCESS_STEPS = [
  "Revisando lectura de humedad y ahorro de agua",
  "Sellando evidencia hídrica en la red Stellar",
  "Acreditando bono en tu billetera",
];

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
  const [simDrawerOpen, setSimDrawerOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [lastResult, setLastResult] = useState<ValidationResponse | null>(null);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);

  if (!plot) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center text-sm text-[#5B6B68]">
        Cargando tu parcela...
      </div>
    );
  }

  const myMilestones = milestones.filter((m) => m.plot_code === plot.code);
  const myPaid = myMilestones.filter((m) => m.status === "PAID");
  const totalSaved = myPaid.reduce((acc, m) => acc + m.liters_saved, 0);
  const totalEarnedXlm = myPaid.reduce((acc, m) => acc + m.payout_amount, 0);

  const previewSaved = Math.max(0, plot.baseline_liters - litersApplied);
  const isDry = moisturePct < plot.optimal_min_moisture;
  const isOverwater = moisturePct > plot.optimal_max_moisture;
  const isOptimal = !isDry && !isOverwater;
  const previewXlm =
    isOptimal && previewSaved > 0 ? Math.min(previewSaved * 0.004, 15) : 0;

  // Posiciones porcentuales para el medidor horizontal (escala 20% a 90%)
  const toGaugePct = (val: number) =>
    Math.max(0, Math.min(100, ((val - 20) / 70) * 100));
  const optimalLeft = toGaugePct(plot.optimal_min_moisture);
  const optimalWidth =
    toGaugePct(plot.optimal_max_moisture) - optimalLeft;
  const markerLeft = toGaugePct(moisturePct);

  const statusHeadline = isOptimal
    ? "Tu suelo está en el punto ideal"
    : isOverwater
      ? "Alerta: exceso de agua detectado"
      : "Suelo seco: requiere riego moderado";

  const statusSubcopy = isOptimal
    ? `Ahorraste ${previewSaved.toLocaleString("es-PE")} litros frente al riego habitual. Ya puedes cobrar tu bono.`
    : isOverwater
      ? "La humedad superó el límite recomendado. Reduce el flujo en el próximo ciclo para habilitar tu bono."
      : "La humedad está por debajo del rango saludable del cultivo.";

  const clearStepTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setShowTechDetails(false);
    setActiveStep(0);
    clearStepTimers();

    timersRef.current.push(
      window.setTimeout(() => setActiveStep(1), 900),
      window.setTimeout(() => setActiveStep(2), 2500)
    );

    try {
      const res = await onValidateAndPayout({
        plotCode: plot.code,
        moisturePct,
        litersApplied,
        temperatureC,
        farmerWallet: walletAddress || undefined,
      });
      setLastResult(res);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      clearStepTimers();
      setSubmitting(false);
    }
  };

  const applyOptimalPreset = () => {
    setMoisturePct(56);
    setLitersApplied(Math.round(plot.baseline_liters * 0.68));
    setTemperatureC(26.8);
    setErrorMsg(null);
  };

  const applyOverwaterPreset = () => {
    setMoisturePct(78);
    setLitersApplied(plot.baseline_liters + 350);
    setTemperatureC(25.4);
    setErrorMsg(null);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-20">
      {/* Cabecera de saludo y balance tipo billetera */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-xs text-[#5B6B68]">
              {plot.code} · {plot.crop_type}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[#162321]">
              Hola, {plot.farmer_name.split(" ")[0]}
            </h1>
          </div>
          <span className="text-xs text-[#5B6B68] font-mono">
            {temperatureC.toFixed(1)} °C
          </span>
        </div>

        {/* Tarjeta protagonista de saldo acumulado */}
        <div className="bg-[#0B4F55] text-white rounded-lg p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-white/75">Tus bonos acumulados</p>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="font-mono text-3xl font-semibold tracking-tight">
                  {totalEarnedXlm.toFixed(2)} XLM
                </span>
                <span className="text-xs text-white/75 font-mono">
                  ≈ S/ {(totalEarnedXlm * PEN_PER_XLM_REF).toFixed(2)}
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-white/75">Agua ahorrada</p>
              <p className="mt-1 font-mono text-lg font-medium">
                {totalSaved.toLocaleString("es-PE")} L
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-white/80">
            <span>Sin comisiones de cobro</span>
            <span className="font-mono">
              {myPaid.length}{" "}
              {myPaid.length === 1 ? "ciclo pagado" : "ciclos pagados"}
            </span>
          </div>
        </div>
      </section>

      {/* Estado actual del suelo: medidor horizontal claro bajo sol */}
      <section className="bg-white border border-[#E3DFD3] rounded-lg p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span
              className={`inline-block text-[11px] font-medium uppercase tracking-[0.08em] ${
                isOptimal ? "text-[#157A5E]" : "text-[#B85D3B]"
              }`}
            >
              Lectura actual del sensor
            </span>
            <h2 className="text-lg font-semibold text-[#162321]">
              {statusHeadline}
            </h2>
          </div>
          <div className="text-right shrink-0">
            <span
              className={`font-mono text-3xl font-semibold ${
                isOptimal ? "text-[#157A5E]" : "text-[#B85D3B]"
              }`}
            >
              {moisturePct}%
            </span>
            <p className="text-[11px] text-[#5B6B68]">humedad</p>
          </div>
        </div>

        {/* Barra de rango Seco · Óptimo · Exceso */}
        <div className="space-y-2">
          <div className="relative h-3 rounded-full bg-[#EFECE3] overflow-hidden">
            <div
              className="absolute top-0 bottom-0 bg-[#157A5E]/25 border-x border-[#157A5E]/50"
              style={{
                left: `${optimalLeft}%`,
                width: `${optimalWidth}%`,
              }}
            />
            <div
              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${
                isOptimal ? "bg-[#157A5E]" : "bg-[#B85D3B]"
              }`}
              style={{ left: `${markerLeft}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-[#5B6B68]">
            <span>Seco (&lt;{plot.optimal_min_moisture}%)</span>
            <span className="font-medium text-[#157A5E]">
              Óptimo ({plot.optimal_min_moisture}%–{plot.optimal_max_moisture}%)
            </span>
            <span>Exceso (&gt;{plot.optimal_max_moisture}%)</span>
          </div>
        </div>

        <p className="text-sm text-[#5B6B68] leading-relaxed">{statusSubcopy}</p>

        {/* Resumen limpio del ciclo actual */}
        <div className="grid grid-cols-2 gap-4 py-3.5 border-y border-[#ECE8DD] text-sm">
          <div>
            <p className="text-xs text-[#5B6B68]">Riego de hoy</p>
            <p className="font-mono font-semibold text-[#162321] mt-0.5">
              {litersApplied.toLocaleString("es-PE")} L{" "}
              <span className="text-xs font-normal text-[#5B6B68]">
                / {plot.baseline_liters.toLocaleString("es-PE")} L base
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#5B6B68]">Bono de este ciclo</p>
            <p
              className={`font-mono font-semibold mt-0.5 ${
                previewXlm > 0 ? "text-[#157A5E]" : "text-[#5B6B68]"
              }`}
            >
              {previewXlm > 0
                ? `+${previewXlm.toFixed(2)} XLM (~S/ ${(previewXlm * PEN_PER_XLM_REF).toFixed(2)})`
                : "No aplica"}
            </p>
          </div>
        </div>

        {/* Botón principal o secuencia de confianza de 3 pasos */}
        {submitting ? (
          <div className="rounded-md bg-[#FAF9F5] border border-[#E3DFD3] p-4 space-y-3">
            <p className="text-xs font-medium text-[#0B4F55]">
              Procesando tu ciclo en tiempo real...
            </p>
            <ol className="space-y-2.5">
              {PROCESS_STEPS.map((label, idx) => {
                const done = idx < activeStep;
                const current = idx === activeStep;
                return (
                  <li
                    key={label}
                    className={`flex items-center gap-2.5 text-xs ${
                      done
                        ? "text-[#157A5E]"
                        : current
                          ? "text-[#162321] font-medium"
                          : "text-[#9AA5A2]"
                    }`}
                  >
                    <span className="w-4 h-4 flex items-center justify-center shrink-0">
                      {done ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : current ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B4F55]" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D4CFC0]" />
                      )}
                    </span>
                    <span>{label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <button
            onClick={handleSubmit}
            className={`w-full py-3 px-4 rounded-md text-sm font-medium transition cursor-pointer ${
              isOptimal && previewSaved > 0
                ? "bg-[#157A5E] hover:bg-[#11634C] text-white"
                : "bg-[#162321] hover:bg-[#2A3B38] text-white"
            }`}
          >
            {isOptimal && previewSaved > 0
              ? `Registrar riego y cobrar +${previewXlm.toFixed(2)} XLM`
              : "Enviar lectura del ciclo"}
          </button>
        )}

        {errorMsg && (
          <p className="text-xs text-[#B85D3B] bg-[#FDF4F0] border border-[#B85D3B]/30 rounded-md p-3">
            {errorMsg}
          </p>
        )}
      </section>

      {/* Comprobante estilo recibo bancario */}
      {lastResult && (
        <section
          className={`rounded-lg border p-5 space-y-3 ${
            lastResult.approved
              ? "bg-white border-[#157A5E]/40"
              : "bg-[#FDF7F4] border-[#B85D3B]/35"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              {lastResult.approved ? (
                <span className="w-6 h-6 rounded-full bg-[#157A5E]/15 text-[#157A5E] flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" />
                </span>
              ) : (
                <span className="w-6 h-6 rounded-full bg-[#B85D3B]/15 text-[#B85D3B] flex items-center justify-center">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </span>
              )}
              <div>
                <h3 className="text-sm font-semibold text-[#162321]">
                  {lastResult.approved
                    ? "Bono acreditado en tu billetera"
                    : "Ciclo registrado sin bono"}
                </h3>
                <p className="text-xs text-[#5B6B68]">
                  {lastResult.approved
                    ? `Ahorro validado: ${lastResult.milestone.liters_saved.toLocaleString("es-PE")} L`
                    : "No se cumplió el rango óptimo de humedad"}
                </p>
              </div>
            </div>

            {lastResult.approved && (
              <span className="font-mono text-base font-semibold text-[#157A5E]">
                +{lastResult.milestone.payout_amount.toFixed(2)} XLM
              </span>
            )}
          </div>

          <p className="text-sm text-[#162321]/85 leading-relaxed">
            {lastResult.milestone.ai_summary}
          </p>

          {/* Respaldo técnico oculto por defecto para no abrumar al agricultor */}
          <div className="pt-2 border-t border-[#ECE8DD]">
            <button
              onClick={() => setShowTechDetails((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5B6B68] hover:text-[#162321] cursor-pointer"
            >
              <span>Ver respaldo técnico</span>
              {showTechDetails ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {showTechDetails && (
              <div className="mt-2.5 space-y-1.5 text-xs font-mono text-[#5B6B68] bg-[#FAF9F5] p-3 rounded-md border border-[#E3DFD3]">
                <p className="truncate">
                  Huella SHA-256: {lastResult.milestone.evidence_hash}
                </p>
                {lastResult.stellar && (
                  <a
                    href={lastResult.stellar.explorerTxUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0B4F55] hover:underline"
                  >
                    Verificar transacción en Stellar Expert
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Historial compacto de riegos y pagos del productor */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#162321]">
            Tus últimos movimientos
          </h2>
          <span className="text-xs text-[#5B6B68]">
            {readings.length} lecturas registradas
          </span>
        </div>

        <div className="bg-white border border-[#E3DFD3] rounded-lg divide-y divide-[#ECE8DD]">
          {myMilestones.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-[#5B6B68]">
              Cuando registres tu primer riego aparecerá aquí tu comprobante.
            </div>
          ) : (
            myMilestones.slice(0, 6).map((m) => (
              <div
                key={m.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      m.status === "PAID" ? "bg-[#157A5E]" : "bg-[#B85D3B]"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#162321] truncate">
                      {m.status === "PAID"
                        ? `Ahorro de ${m.liters_saved.toLocaleString("es-PE")} L`
                        : "Riego fuera de rango"}
                    </p>
                    <p className="text-xs text-[#5B6B68]">
                      {new Date(m.created_at).toLocaleString("es-PE", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`font-mono text-sm font-semibold ${
                      m.status === "PAID" ? "text-[#157A5E]" : "text-[#5B6B68]"
                    }`}
                  >
                    {m.payout_amount > 0
                      ? `+${m.payout_amount.toFixed(2)} XLM`
                      : "S/ 0.00"}
                  </p>
                  {m.tx_hash && (
                    <a
                      href={`https://stellar.expert/explorer/testnet/tx/${m.tx_hash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-[#0B4F55] hover:underline"
                    >
                      Recibo
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Cajón flotante discreto: Simulador IoT separado del producto real */}
      <div className="fixed bottom-4 right-4 z-40">
        {simDrawerOpen ? (
          <div className="w-80 bg-white border border-[#162321]/20 rounded-lg shadow-lg p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ECE8DD] pb-2.5">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#0B4F55]" />
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#162321]">
                  Simulador Sensor IoT
                </span>
              </div>
              <button
                onClick={() => setSimDrawerOpen(false)}
                className="text-[#5B6B68] hover:text-[#162321] cursor-pointer"
                aria-label="Cerrar simulador"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={applyOptimalPreset}
                className="py-1.5 px-2.5 rounded-md text-xs font-medium bg-[#EDF7F3] text-[#157A5E] border border-[#157A5E]/25 hover:bg-[#DFF1EA] cursor-pointer"
              >
                Riego óptimo
              </button>
              <button
                onClick={applyOverwaterPreset}
                className="py-1.5 px-2.5 rounded-md text-xs font-medium bg-[#FDF4F0] text-[#B85D3B] border border-[#B85D3B]/25 hover:bg-[#F9E7DF] cursor-pointer"
              >
                Sobrerriego
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#5B6B68]">Humedad del sensor</span>
                  <span className="font-mono font-medium">{moisturePct}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={90}
                  value={moisturePct}
                  onChange={(e) => setMoisturePct(Number(e.target.value))}
                  className="w-full accent-[#0B4F55] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#5B6B68]">Agua aplicada</span>
                  <span className="font-mono font-medium">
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
                  className="w-full accent-[#0B4F55] cursor-pointer"
                />
              </div>
            </div>

            <p className="text-[11px] text-[#5B6B68]">
              Solo para evaluación: ajusta la señal entrante del sensor sin
              alterar la interfaz real de campo.
            </p>
          </div>
        ) : (
          <button
            onClick={() => setSimDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#162321] hover:bg-[#0B4F55] text-white text-xs font-medium shadow-md transition cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Simulador IoT · Demo</span>
          </button>
        )}
      </div>
    </div>
  );
}