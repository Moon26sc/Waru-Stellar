export interface Plot {
  id: number;
  code: string;
  farmer_name: string;
  farmer_wallet: string;
  crop_type: string;
  baseline_liters: number;
  optimal_min_moisture: number;
  optimal_max_moisture: number;
}

export interface TelemetryReading {
  id: number;
  plot_id: number;
  moisture_pct: number;
  liters_applied: number;
  temperature_c: number;
  is_optimal: boolean;
  recorded_at: string;
}

export interface Milestone {
  id: number;
  onchain_id: number | null;
  plot_id: number;
  plot_code: string;
  farmer_name: string;
  farmer_wallet: string;
  liters_saved: number;
  payout_amount: number;
  evidence_hash: string;
  ai_summary: string;
  status: "PAID" | "REJECTED";
  tx_hash: string | null;
  created_at: string;
}

export interface VaultStats {
  contractId: string;
  admin: string;
  token: string;
  vaultBalanceXlm: number;
  totalLitersSaved: number;
  totalPaidXlm: number;
  milestoneCount: number;
  explorerUrl: string;
}

export type UserSession =
  | {
      role: "farmer";
      displayName: string;
      plotCode: string;
      organization: string;
    }
  | {
      role: "sponsor";
      displayName: string;
      organization: string;
    };

export interface ValidationResponse {
  approved: boolean;
  reading: TelemetryReading;
  milestone: Milestone;
  stellar: {
    txHash: string;
    onchainId: number;
    explorerTxUrl: string;
  } | null;

  
}