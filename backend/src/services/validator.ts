import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";
import { Plot } from "../db";

export interface ValidationResult {
  approved: boolean;
  isOptimalMoisture: boolean;
  litersSaved: number;
  payoutXlm: number;
  evidenceHash: string;
  aiSummary: string;
}

const RATE_PER_LITER_XLM = 0.004; // Ej: 1,250 L ahorrados = 5.00 XLM
const MAX_PAYOUT_PER_CYCLE_XLM = 15;

export async function validateIrrigationCycle(
  plot: Plot,
  moisturePct: number,
  litersApplied: number,
  temperatureC: number
): Promise<ValidationResult> {
  const isOptimalMoisture =
    moisturePct >= plot.optimal_min_moisture &&
    moisturePct <= plot.optimal_max_moisture;

  const litersSaved = Math.max(0, Math.round(plot.baseline_liters - litersApplied));
  const approved = isOptimalMoisture && litersSaved > 0;

  const rawPayout = litersSaved * RATE_PER_LITER_XLM;
  const payoutXlm = approved
    ? Number(Math.min(rawPayout, MAX_PAYOUT_PER_CYCLE_XLM).toFixed(4))
    : 0;

  const payload = JSON.stringify({
    plot: plot.code,
    crop: plot.crop_type,
    moisturePct,
    litersApplied,
    baselineLiters: plot.baseline_liters,
    litersSaved,
    temperatureC,
    timestamp: new Date().toISOString(),
  });

  const evidenceHash = crypto.createHash("sha256").update(payload).digest("hex");

  const fallbackSummary = approved
    ? `Hito aprobado en ${plot.code} (${plot.crop_type}): humedad estable en ${moisturePct}% dentro del rango óptimo (${plot.optimal_min_moisture}%–${plot.optimal_max_moisture}%) con un ahorro neto de ${litersSaved} L frente a la línea base.`
    : moisturePct > plot.optimal_max_moisture
      ? `Hito rechazado por sobrerriego en ${plot.code}: humedad de ${moisturePct}% supera el límite óptimo (${plot.optimal_max_moisture}%). No se libera micro-pago.`
      : `Hito rechazado en ${plot.code}: humedad (${moisturePct}%) o consumo (${litersApplied} L) fuera de criterio de eficiencia hídrica.`;

  let aiSummary = fallbackSummary;

  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Eres un auditor agronómico de Waru (costa peruana). Redacta un dictamen técnico en español de máximo 2 oraciones claras y concretas para este ciclo de riego:
Cultivo: ${plot.crop_type} (${plot.code})
Humedad medida: ${moisturePct}% (rango óptimo: ${plot.optimal_min_moisture}%-${plot.optimal_max_moisture}%)
Agua aplicada: ${litersApplied} L vs línea base: ${plot.baseline_liters} L
Ahorro neto: ${litersSaved} L
Resultado de auditoría: ${approved ? "APROBADO para micro-pago" : "RECHAZADO sin pago"}.`,
      });
      if (response.text?.trim()) {
        aiSummary = response.text.trim();
      }
    } catch (err) {
      console.warn("Gemini fallback activado:", (err as Error).message);
    }
  }

  return {
    approved,
    isOptimalMoisture,
    litersSaved,
    payoutXlm,
    evidenceHash,
    aiSummary,
  };
}