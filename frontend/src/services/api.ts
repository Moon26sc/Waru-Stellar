import type {
  Milestone,
  Plot,
  TelemetryReading,
  ValidationResponse,
  VaultStats,
} from "../types/waru";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data as T;
}

export const api = {
  getPlots: () => request<Plot[]>("/api/plots"),
  getPlotReadings: (code: string) =>
    request<{ plot: Plot; readings: TelemetryReading[] }>(
      `/api/plots/${encodeURIComponent(code)}/readings`
    ),
  getVaultStats: () => request<VaultStats>("/api/vault/stats"),
  getMilestones: () => request<Milestone[]>("/api/milestones"),
  validateAndPayout: (payload: {
    plotCode: string;
    moisturePct: number;
    litersApplied: number;
    temperatureC: number;
    farmerWallet?: string;
  }) =>
    request<ValidationResponse>("/api/telemetry/validate-and-payout", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};