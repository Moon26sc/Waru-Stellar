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

const PEN_PER_XLM_REF = 0.46; 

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
      <div className="max-w-xl mx-auto py-16 text-center text-sm text-waru-muted">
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

  const toGaugePct = (val: number) =>
    Math.max(0, Math.min(100, ((val - 20) / 70) * 100));
  const optimalLeft = toGaugePct(plot.optimal_min_moisture);
  const optimalRight = toGaugePct(plot.optimal_max_moisture);
  const optimalWidth = optimalRight - optimalLeft;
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
    <div className="max-w-xl mx-auto space-y-6 pb-24">
      {/* Cabecera de saludo y balance tipo billetera */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-waru-vid-soft text-waru-vid font-mono text-[11px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-waru-vid" />
              {plot.code} · {plot.crop_type}
            </span>
            <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-waru-ink">
              Hola, {plot.farmer_name.split(" ")[0]}
            </h1>
          </div>

          <span className="px-3 py-1 rounded-full bg-waru-surface border border-waru-border text-xs text-waru-ink font-mono">
            {temperatureC.toFixed(1)} °C
          </span>
        </div>

        {/* Tarjeta protagonista de saldo acumulado con tramado Waru Waru */}
        <div className="rounded-xl bg-waru-canal-deep bg-waru-channels-dark text-white p-6 space-y-5 border border-waru-canal/40 shadow-[0_14px_32px_rgba(7,79,85,0.16)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-[#C6E5E7]">Tus bonos acumulados</p>
              <div className="mt-1.5 flex items-baseline flex-wrap gap-2.5">
                <span className="font-mono text-3xl sm:text-[34px] font-semibold tracking-tight text-white">
                  {totalEarnedXlm.toFixed(2)}{" "}
                  <span className="text-lg font-medium text-[#8EE2E5]">
                    XLM
                  </span>
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/10 text-xs text-[#FBD38D] font-mono">
                  ≈ S/ {(totalEarnedXlm * PEN_PER_XLM_REF).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-xs text-[#C6E5E7]">Agua ahorrada</p>
              <p className="mt-1.5 font-mono text-xl font-semibold text-[#7CEAB2]">
                {totalSaved.toLocaleString("es-PE")}{" "}
                <span className="text-sm font-normal">L</span>
              </p>
            </div>
          </div>

          <div className="pt-3.5 border-t border-white/15 flex items-center justify-between text-xs text-[#D4EEF0]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
              Cobro directo sin comisiones
            </span>
            <span className="font-mono text-white">
              {myPaid.length}{" "}
              {myPaid.length === 1 ? "ciclo pagado" : "ciclos pagados"}
            </span>
          </div>
        </div>
      </section>

      {/* Estado actual del suelo: medidor horizontal claro bajo sol */}
      <section className="bg-waru-surface border border-waru-border rounded-xl overflow-hidden shadow-[0_10px_28px_rgba(19,42,39,0.05)]">
        {/* Franja superior indicadora del estado del suelo */}
        <div
          className={`h-1.5 w-full ${
            isOptimal
              ? "bg-waru-vid"
              : isOverwater
                ? "bg-waru-canal-bright"
                : "bg-waru-clay"
          }`}
        />

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOptimal
                      ? "bg-waru-vid waru-live-dot"
                      : isOverwater
                        ? "bg-waru-canal-bright"
                        : "bg-waru-clay"
                  }`}
                />
                <span
                  className={`text-[11px] font-semibold uppercase tracking-[0.09em] ${
                    isOptimal
                      ? "text-waru-vid"
                      : isOverwater
                        ? "text-waru-canal"
                        : "text-waru-clay"
                  }`}
                >
                  Lectura actual del sensor
                </span>
              </div>
              <h2 className="text-lg font-semibold text-waru-ink leading-snug">
                {statusHeadline}
              </h2>
            </div>

            <div
              className={`text-right shrink-0 px-3 py-1.5 rounded-lg border ${
                isOptimal
                  ? "bg-waru-vid-soft/75 border-waru-vid/20"
                  : isOverwater
                    ? "bg-waru-canal-soft/80 border-waru-canal/20"
                    : "bg-waru-clay-soft/80 border-waru-clay/20"
              }`}
            >
              <span
                className={`font-mono text-2xl sm:text-3xl font-semibold leading-none ${
                  isOptimal
                    ? "text-waru-vid"
                    : isOverwater
                      ? "text-waru-canal"
                      : "text-waru-clay"
                }`}
              >
                {moisturePct}%
              </span>
              <p className="text-[11px] text-waru-muted mt-0.5">humedad</p>
            </div>
          </div>

          {/* Barra de rango Seco · Óptimo · Exceso con zonas cromáticas claras */}
          <div className="space-y-2.5 pt-1">
            <div className="relative h-3.5 rounded-full bg-waru-sand overflow-visible">
              <div className="absolute inset-0 rounded-full overflow-hidden flex">
                {/* Zona seca */}
                <div
                  className="h-full bg-waru-clay/20"
                  style={{ width: `${optimalLeft}%` }}
                />
                {/* Zona óptima */}
                <div
                  className="h-full bg-waru-vid/30 border-x-2 border-waru-vid/60"
                  style={{ width: `${optimalWidth}%` }}
                />
                {/* Zona de exceso */}
                <div className="h-full flex-1 bg-waru-canal-bright/25" />
              </div>

              {/* Marcador de lectura actual */}
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full border-[3px] border-white shadow-[0_2px_8px_rgba(19,42,39,0.28)] transition-all duration-200 ${
                  isOptimal
                    ? "bg-waru-vid"
                    : isOverwater
                      ? "bg-waru-canal-bright"
                      : "bg-waru-clay"
                }`}
                style={{ left: `${markerLeft}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] text-waru-muted">
              <span className={isDry ? "font-semibold text-waru-clay" : ""}>
                Seco (&lt;{plot.optimal_min_moisture}%)
              </span>
              <span
                className={`font-semibold ${
                  isOptimal ? "text-waru-vid" : "text-waru-vid/80"
                }`}
              >
                Óptimo ({plot.optimal_min_moisture}%–{plot.optimal_max_moisture}
                %)
              </span>
              <span
                className={isOverwater ? "font-semibold text-waru-canal" : ""}
              >
                Exceso (&gt;{plot.optimal_max_moisture}%)
              </span>
            </div>
          </div>

          <p className="text-sm text-waru-muted leading-relaxed">
            {statusSubcopy}
          </p>

          {/* Resumen limpio del ciclo actual */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-waru-sand/65 border border-waru-border/80 text-sm">
            <div>
              <p className="text-xs text-waru-muted">Riego de hoy</p>
              <p className="font-mono font-semibold text-waru-ink mt-1">
                {litersApplied.toLocaleString("es-PE")} L{" "}
                <span className="text-xs font-normal text-waru-muted">
                  / {plot.baseline_liters.toLocaleString("es-PE")} L base
                </span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-waru-muted">Bono de este ciclo</p>
              <p
                className={`font-mono font-semibold mt-1 ${
                  previewXlm > 0 ? "text-waru-vid" : "text-waru-muted"
                }`}
              >
                {previewXlm > 0
                  ? `+${previewXlm.toFixed(2)} XLM`
                  : "No aplica"}
              </p>
              {previewXlm > 0 && (
                <p className="font-mono text-[11px] text-waru-sol font-medium">
                  ≈ S/ {(previewXlm * PEN_PER_XLM_REF).toFixed(2)}
                </p>
              )}
            </div>
          </div>

          {/* Botón principal o secuencia de confianza de 3 pasos */}
          {submitting ? (
            <div className="rounded-lg bg-waru-canal-soft/55 border border-waru-canal/25 p-4 space-y-3">
              <p className="text-xs font-semibold text-waru-canal-deep">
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
                          ? "text-waru-vid font-medium"
                          : current
                            ? "text-waru-ink font-semibold"
                            : "text-waru-muted/60"
                      }`}
                    >
                      <span className="w-4 h-4 flex items-center justify-center shrink-0">
                        {done ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : current ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-waru-canal" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-waru-border" />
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
              className={`w-full py-3.5 px-4 rounded-lg text-sm font-semibold transition cursor-pointer ${
                isOptimal && previewSaved > 0
                  ? "bg-waru-vid hover:bg-[#11693F] text-white shadow-[0_6px_16px_rgba(22,128,78,0.26)]"
                  : "bg-waru-canal-deep hover:bg-waru-canal text-white"
              }`}
            >
              {isOptimal && previewSaved > 0
                ? `Registrar riego y cobrar +${previewXlm.toFixed(2)} XLM`
                : "Enviar lectura del ciclo"}
            </button>
          )}

          {errorMsg && (
            <p className="text-xs text-waru-clay bg-waru-clay-soft border border-waru-clay/30 rounded-lg p-3">
              {errorMsg}
            </p>
          )}
        </div>
      </section>

      {/* Comprobante estilo recibo bancario */}
      {lastResult && (
        <section
          className={`rounded-xl border overflow-hidden shadow-[0_8px_22px_rgba(19,42,39,0.05)] ${
            lastResult.approved
              ? "bg-waru-surface border-waru-vid/35"
              : "bg-waru-clay-soft/55 border-waru-clay/30"
          }`}
        >
          <div
            className={`px-5 py-4 flex items-start justify-between gap-3 ${
              lastResult.approved
                ? "bg-waru-vid-soft/65 border-b border-waru-vid/15"
                : "bg-waru-clay-soft border-b border-waru-clay/15"
            }`}
          >
            <div className="flex items-center gap-3">
              {lastResult.approved ? (
                <span className="w-8 h-8 rounded-full bg-waru-vid text-white flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" />
                </span>
              ) : (
                <span className="w-8 h-8 rounded-full bg-waru-clay text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              )}
              <div>
                <h3 className="text-sm font-semibold text-waru-ink">
                  {lastResult.approved
                    ? "Bono acreditado en tu billetera"
                    : "Ciclo registrado sin bono"}
                </h3>
                <p className="text-xs text-waru-muted">
                  {lastResult.approved
                    ? `Ahorro validado: ${lastResult.milestone.liters_saved.toLocaleString("es-PE")} L`
                    : "No se cumplió el rango óptimo de humedad"}
                </p>
              </div>
            </div>

            {lastResult.approved && (
              <div className="text-right shrink-0">
                <span className="inline-block px-2.5 py-1 rounded-md bg-waru-sol-soft border border-waru-sol/25 font-mono text-sm font-semibold text-waru-sol">
                  +{lastResult.milestone.payout_amount.toFixed(2)} XLM
                </span>
              </div>
            )}
          </div>

          <div className="p-5 space-y-3">
            <p className="text-sm text-waru-ink/85 leading-relaxed">
              {lastResult.milestone.ai_summary}
            </p>

            {/* Respaldo técnico oculto por defecto para no abrumar al agricultor */}
            <div className="pt-2.5 border-t border-waru-border/80">
              <button
                onClick={() => setShowTechDetails((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-waru-canal hover:text-waru-canal-deep cursor-pointer"
              >
                <span>Ver respaldo técnico</span>
                {showTechDetails ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showTechDetails && (
                <div className="mt-2.5 space-y-1.5 text-xs font-mono text-waru-muted bg-waru-canvas p-3 rounded-lg border border-waru-border">
                  <p className="truncate">
                    Huella SHA-256: {lastResult.milestone.evidence_hash}
                  </p>
                  {lastResult.stellar && (
                    <a
                      href={lastResult.stellar.explorerTxUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-waru-canal font-medium hover:underline"
                    >
                      Verificar transacción en Stellar Expert
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Historial compacto de riegos y pagos del productor */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-waru-ink">
            Tus últimos movimientos
          </h2>
          <span className="font-mono text-xs text-waru-muted">
            {readings.length} lecturas registradas
          </span>
        </div>

        <div className="bg-waru-surface border border-waru-border rounded-xl divide-y divide-waru-border/75 shadow-[0_6px_18px_rgba(19,42,39,0.03)]">
          {myMilestones.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-waru-muted">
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
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      m.status === "PAID" ? "bg-waru-vid" : "bg-waru-clay"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-waru-ink truncate">
                      {m.status === "PAID"
                        ? `Ahorro de ${m.liters_saved.toLocaleString("es-PE")} L`
                        : "Riego fuera de rango"}
                    </p>
                    <p className="text-xs text-waru-muted">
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
                      m.status === "PAID" ? "text-waru-vid" : "text-waru-muted"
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
                      className="text-[11px] font-medium text-waru-canal hover:underline"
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
      <div className="fixed bottom-5 right-5 z-40">
        {simDrawerOpen ? (
          <div className="w-80 bg-waru-surface border border-waru-canal/30 rounded-xl shadow-[0_18px_40px_rgba(7,79,85,0.18)] p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-waru-border pb-2.5">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-waru-canal" />
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-waru-ink">
                  Simulador Sensor IoT
                </span>
              </div>
              <button
                onClick={() => setSimDrawerOpen(false)}
                className="text-waru-muted hover:text-waru-ink cursor-pointer"
                aria-label="Cerrar simulador"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={applyOptimalPreset}
                className="py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-waru-vid-soft text-waru-vid border border-waru-vid/25 hover:bg-[#D7F0E3] transition cursor-pointer"
              >
                Riego óptimo
              </button>
              <button
                onClick={applyOverwaterPreset}
                className="py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-waru-clay-soft text-waru-clay border border-waru-clay/25 hover:bg-[#F6DFD5] transition cursor-pointer"
              >
                Sobrerriego
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-waru-muted">Humedad del sensor</span>
                  <span className="font-mono font-semibold text-waru-ink">
                    {moisturePct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={90}
                  value={moisturePct}
                  onChange={(e) => setMoisturePct(Number(e.target.value))}
                  className="w-full accent-waru-canal cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-waru-muted">Agua aplicada</span>
                  <span className="font-mono font-semibold text-waru-ink">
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
                  className="w-full accent-waru-canal cursor-pointer"
                />
              </div>
            </div>

            <p className="text-[11px] text-waru-muted leading-relaxed">
              Solo para evaluación: ajusta la señal entrante del sensor sin
              alterar la interfaz real de campo.
            </p>
          </div>
        ) : (
          <button
            onClick={() => setSimDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-waru-canal-deep hover:bg-waru-canal text-white text-xs font-semibold shadow-[0_8px_22px_rgba(7,79,85,0.28)] transition cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#8EE2E5]" />
            <span>Simulador IoT · Demo</span>
          </button>
        )}
      </div>
    </div>
  );
}