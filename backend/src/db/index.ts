import { Pool } from "pg";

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

const DEFAULT_FARMER =
  process.env.DEFAULT_FARMER_WALLET ||
  "GC5PAFNBGD4DLFCP6VJWKB53IBXITMDCZVLSHS7EW3DRWPLXKYAZCJXV";

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    })
  : null;

// Almacenamiento en memoria de respaldo para pruebas rápidas sin PostgreSQL
const memPlots: Plot[] = [
  {
    id: 1,
    code: "ICA-PARC-01",
    farmer_name: "Carlos Mendoza",
    farmer_wallet: DEFAULT_FARMER,
    crop_type: "Uva de mesa",
    baseline_liters: 4000,
    optimal_min_moisture: 45,
    optimal_max_moisture: 65,
  },
  {
    id: 2,
    code: "CHINCHA-PARC-02",
    farmer_name: "Rosa Quispe",
    farmer_wallet: DEFAULT_FARMER,
    crop_type: "Espárrago verde",
    baseline_liters: 3500,
    optimal_min_moisture: 48,
    optimal_max_moisture: 68,
  },
];

const memReadings: TelemetryReading[] = [];
const memMilestones: Milestone[] = [];

export async function initDb(): Promise<void> {
  if (!pool) {
    console.log("DB: Modo en memoria activo (define DATABASE_URL para PostgreSQL)");
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS plots (
      id SERIAL PRIMARY KEY,
      code VARCHAR(30) UNIQUE NOT NULL,
      farmer_name VARCHAR(100) NOT NULL,
      farmer_wallet VARCHAR(56) NOT NULL,
      crop_type VARCHAR(50) NOT NULL,
      baseline_liters INT NOT NULL,
      optimal_min_moisture NUMERIC(5,2) DEFAULT 45.00,
      optimal_max_moisture NUMERIC(5,2) DEFAULT 65.00,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS telemetry_readings (
      id SERIAL PRIMARY KEY,
      plot_id INT REFERENCES plots(id) ON DELETE CASCADE,
      moisture_pct NUMERIC(5,2) NOT NULL,
      liters_applied INT NOT NULL,
      temperature_c NUMERIC(4,1) DEFAULT 26.0,
      is_optimal BOOLEAN NOT NULL,
      recorded_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id SERIAL PRIMARY KEY,
      onchain_id INT,
      plot_id INT REFERENCES plots(id) ON DELETE CASCADE,
      liters_saved INT NOT NULL,
      payout_amount NUMERIC(12,4) NOT NULL,
      evidence_hash VARCHAR(64) NOT NULL,
      ai_summary TEXT NOT NULL,
      status VARCHAR(20) NOT NULL,
      tx_hash VARCHAR(64),
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  for (const p of memPlots) {
    await pool.query(
      `INSERT INTO plots (code, farmer_name, farmer_wallet, crop_type, baseline_liters, optimal_min_moisture, optimal_max_moisture)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (code) DO NOTHING`,
      [
        p.code,
        p.farmer_name,
        p.farmer_wallet,
        p.crop_type,
        p.baseline_liters,
        p.optimal_min_moisture,
        p.optimal_max_moisture,
      ]
    );
  }
  console.log("DB: PostgreSQL conectado y tablas inicializadas");
}

export async function getPlots(): Promise<Plot[]> {
  if (!pool) return memPlots;
  const { rows } = await pool.query("SELECT * FROM plots ORDER BY id ASC");
  return rows.map((r) => ({
    ...r,
    optimal_min_moisture: Number(r.optimal_min_moisture),
    optimal_max_moisture: Number(r.optimal_max_moisture),
  }));
}

export async function getPlotByCode(code: string): Promise<Plot | null> {
  const plots = await getPlots();
  return plots.find((p) => p.code === code) || null;
}

export async function saveReading(
  reading: Omit<TelemetryReading, "id" | "recorded_at">
): Promise<TelemetryReading> {
  if (!pool) {
    const entry: TelemetryReading = {
      ...reading,
      id: memReadings.length + 1,
      recorded_at: new Date().toISOString(),
    };
    memReadings.push(entry);
    return entry;
  }

  const { rows } = await pool.query(
    `INSERT INTO telemetry_readings (plot_id, moisture_pct, liters_applied, temperature_c, is_optimal)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [
      reading.plot_id,
      reading.moisture_pct,
      reading.liters_applied,
      reading.temperature_c,
      reading.is_optimal,
    ]
  );
  return {
    ...rows[0],
    moisture_pct: Number(rows[0].moisture_pct),
    temperature_c: Number(rows[0].temperature_c),
  };
}

export async function getReadingsByPlot(plotId: number): Promise<TelemetryReading[]> {
  if (!pool) {
    return memReadings.filter((r) => r.plot_id === plotId).slice(-20);
  }
  const { rows } = await pool.query(
    `SELECT * FROM telemetry_readings WHERE plot_id = $1 ORDER BY recorded_at DESC LIMIT 20`,
    [plotId]
  );
  return rows.reverse().map((r) => ({
    ...r,
    moisture_pct: Number(r.moisture_pct),
    temperature_c: Number(r.temperature_c),
  }));
}

export async function saveMilestone(
  m: Omit<Milestone, "id" | "created_at">
): Promise<Milestone> {
  if (!pool) {
    const entry: Milestone = {
      ...m,
      id: memMilestones.length + 1,
      created_at: new Date().toISOString(),
    };
    memMilestones.unshift(entry);
    return entry;
  }

  const { rows } = await pool.query(
    `INSERT INTO milestones (onchain_id, plot_id, liters_saved, payout_amount, evidence_hash, ai_summary, status, tx_hash)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [
      m.onchain_id,
      m.plot_id,
      m.liters_saved,
      m.payout_amount,
      m.evidence_hash,
      m.ai_summary,
      m.status,
      m.tx_hash,
    ]
  );
  return {
    ...m,
    id: rows[0].id,
    created_at: rows[0].created_at,
  };
}

export async function getMilestones(): Promise<Milestone[]> {
  if (!pool) return memMilestones;
  const { rows } = await pool.query(`
    SELECT m.*, p.code AS plot_code, p.farmer_name, p.farmer_wallet
    FROM milestones m
    JOIN plots p ON p.id = m.plot_id
    ORDER BY m.created_at DESC
    LIMIT 50
  `);
  return rows.map((r) => ({
    ...r,
    payout_amount: Number(r.payout_amount),
  }));
}