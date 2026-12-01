import "dotenv/config";
import express from "express";
import cors from "cors";
import {
  initDb,
  getPlots,
  getPlotByCode,
  saveReading,
  getReadingsByPlot,
  saveMilestone,
  getMilestones,
} from "./db";
import { validateIrrigationCycle } from "./services/validator";
import { executeRecordAndPayout, fetchVaultStats } from "./services/stellar";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "waru-oracle-backend", network: "testnet" });
});

// Lista de parcelas configuradas
app.get("/api/plots", async (_req, res) => {
  try {
    const plots = await getPlots();
    res.json(plots);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Lecturas recientes de una parcela (para la gráfica del frontend)
app.get("/api/plots/:code/readings", async (req, res) => {
  try {
    const plot = await getPlotByCode(req.params.code);
    if (!plot) return res.status(404).json({ error: "Parcela no encontrada" });
    const readings = await getReadingsByPlot(plot.id);
    res.json({ plot, readings });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// KPIs reales directo desde el contrato Soroban
app.get("/api/vault/stats", async (_req, res) => {
  try {
    const stats = await fetchVaultStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Historial de auditoría de hitos (para la Vista Patrocinador y CSV)
app.get("/api/milestones", async (_req, res) => {
  try {
    const milestones = await getMilestones();
    res.json(milestones);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Endpoint principal: recibe telemetría, valida ahorro y libera micro-pago on-chain
app.post("/api/telemetry/validate-and-payout", async (req, res) => {
  try {
    const {
      plotCode = "ICA-PARC-01",
      moisturePct,
      litersApplied,
      temperatureC = 26.5,
      farmerWallet,
    } = req.body;

    if (typeof moisturePct !== "number" || typeof litersApplied !== "number") {
      return res
        .status(400)
        .json({ error: "moisturePct y litersApplied deben ser numéricos" });
    }

    const plot = await getPlotByCode(plotCode);
    if (!plot) return res.status(404).json({ error: "Parcela no encontrada" });

    const validation = await validateIrrigationCycle(
      plot,
      moisturePct,
      litersApplied,
      temperatureC
    );

    const reading = await saveReading({
      plot_id: plot.id,
      moisture_pct: moisturePct,
      liters_applied: litersApplied,
      temperature_c: temperatureC,
      is_optimal: validation.isOptimalMoisture,
    });

    const targetWallet = farmerWallet || plot.farmer_wallet;

    if (!validation.approved) {
      const rejected = await saveMilestone({
        onchain_id: null,
        plot_id: plot.id,
        plot_code: plot.code,
        farmer_name: plot.farmer_name,
        farmer_wallet: targetWallet,
        liters_saved: validation.litersSaved,
        payout_amount: 0,
        evidence_hash: validation.evidenceHash,
        ai_summary: validation.aiSummary,
        status: "REJECTED",
        tx_hash: null,
      });

      return res.json({
        approved: false,
        reading,
        milestone: rejected,
        stellar: null,
      });
    }

    // Ejecutar micro-pago real en Soroban Testnet
    const stellarResult = await executeRecordAndPayout({
      farmerWallet: targetWallet,
      plotCode: plot.code,
      litersSaved: validation.litersSaved,
      payoutXlm: validation.payoutXlm,
      evidenceHash: validation.evidenceHash,
    });

    const paid = await saveMilestone({
      onchain_id: stellarResult.onchainId,
      plot_id: plot.id,
      plot_code: plot.code,
      farmer_name: plot.farmer_name,
      farmer_wallet: targetWallet,
      liters_saved: validation.litersSaved,
      payout_amount: validation.payoutXlm,
      evidence_hash: validation.evidenceHash,
      ai_summary: validation.aiSummary,
      status: "PAID",
      tx_hash: stellarResult.txHash,
    });

    return res.json({
      approved: true,
      reading,
      milestone: paid,
      stellar: stellarResult,
    });
  } catch (err) {
    console.error("Error en validate-and-payout:", err);
    res.status(500).json({ error: (err as Error).message });
  }
});

const PORT = Number(process.env.PORT) || 4000;

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Waru Backend corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Error al iniciar la BD:", err);
    process.exit(1);
  });