import { useState } from "react";
import {
  Plus,
  Download,
  ExternalLink,
  X,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import type { Milestone, VaultStats } from "../types/waru";
import { fundVaultWithFreighter } from "../services/freighter";

interface SponsorViewProps {
  stats: VaultStats | null;
  milestones: Milestone[];
  walletAddress: string | null;
  onConnectWallet: () => Promise<void>;
  onRefreshData: () => Promise<void>;
}

export function SponsorView({
  stats,
  milestones,
  walletAddress,
  onConnectWallet,
  onRefreshData,
}: SponsorViewProps) {
  const [filter, setFilter] = useState<"ALL" | "PAID" | "REJECTED">("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [fundAmount, setFundAmount] = useState("25");
  const [funding, setFunding] = useState(false);
  const [fundMsg, setFundMsg] = useState<{
    type: "ok" | "err";
    text: string;
    url?: string;
  } | null>(null);

  const filteredMilestones = milestones.filter((m) =>
    filter === "ALL" ? true : m.status === filter
  );

  const totalCommitted = stats ? stats.vaultBalanceXlm + stats.totalPaidXlm : 0;
  const disbursedPct =
    totalCommitted > 0 && stats
      ? Math.min(100, (stats.totalPaidXlm / totalCommitted) * 100)
      : 0;

  const handleExportCsv = () => {
    const headers = [
      "Fecha",
      "Parcela",
      "Agricultor",
      "Litros_Ahorrados",
      "Estado",
      "Pago_XLM",
      "Evidence_Hash",
      "Stellar_TX",
    ];
    const rows = filteredMilestones.map((m) => [
      new Date(m.created_at).toISOString(),
      m.plot_code,
      m.farmer_name,
      m.liters_saved,
      m.status,
      m.payout_amount,
      m.evidence_hash,
      m.tx_hash
        ? `https://stellar.expert/explorer/testnet/tx/${m.tx_hash}`
        : "N/A",
    ]);

    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `waru-certificado-azul-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFundVault = async () => {
    setFunding(true);
    setFundMsg(null);
    try {
      const addr = walletAddress;
      if (!addr) {
        await onConnectWallet();
        setFundMsg({
          type: "err",
          text: "Conecta Freighter Wallet y vuelve a confirmar el depósito.",
        });
        return;
      }

      const res = await fundVaultWithFreighter(addr, Number(fundAmount));
      setFundMsg({
        type: "ok",
        text: `Depósito de ${fundAmount} XLM confirmado en la bóveda Soroban.`,
        url: res.explorerTxUrl,
      });
      await onRefreshData();
    } catch (err) {
      setFundMsg({ type: "err", text: (err as Error).message });
    } finally {
      setFunding(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Cabecera ejecutiva */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-waru-border">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-waru-canal-soft text-waru-canal-deep font-mono text-[11px] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-waru-canal-bright waru-live-dot" />
            Programa de Valor Compartido · Certificado Azul
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-waru-ink">
            Bóveda Hídrica y Auditoría On-Chain
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-waru-surface border border-waru-border hover:bg-waru-sand text-xs font-semibold text-waru-ink transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-waru-canal" />
            Exportar reporte CSV
          </button>
          <button
            onClick={() => {
              setFundMsg(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-waru-canal-deep hover:bg-waru-canal text-white text-xs font-semibold shadow-[0_6px_16px_rgba(7,79,85,0.22)] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#8EE2E5]" />
            Fondear bóveda
          </button>
        </div>
      </div>

      {/* Franja unificada de KPIs financieros con celda ancla Waru Waru */}
      <section className="bg-waru-surface border border-waru-border rounded-xl overflow-hidden shadow-[0_10px_28px_rgba(19,42,39,0.05)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-waru-border/80">
          {/* KPI protagonista: Bóveda on-chain */}
          <div className="p-6 space-y-2 bg-waru-canal-deep bg-waru-channels-dark text-white">
            <p className="text-xs text-[#C6E5E7]">Saldo disponible en bóveda</p>
            <p className="font-mono text-3xl font-semibold tracking-tight text-white">
              {stats ? stats.vaultBalanceXlm.toFixed(2) : "—"}
              <span className="text-sm font-normal text-[#8EE2E5] ml-1.5">
                XLM
              </span>
            </p>
            {stats && (
              <a
                href={stats.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#FBD38D] hover:underline"
              >
                Inspeccionar contrato <ArrowUpRight className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="p-6 space-y-2">
            <p className="text-xs text-waru-muted">
              Volumen ahorrado verificado
            </p>
            <p className="font-mono text-3xl font-semibold tracking-tight text-waru-canal-deep">
              {stats ? stats.totalLitersSaved.toLocaleString("es-PE") : "—"}
              <span className="text-sm font-normal text-waru-muted ml-1.5">
                L
              </span>
            </p>
            <p className="text-xs text-waru-muted">
              Sellado con SHA-256 en Stellar
            </p>
          </div>

          <div className="p-6 space-y-2">
            <p className="text-xs text-waru-muted">Incentivos ejecutados</p>
            <p className="font-mono text-3xl font-semibold tracking-tight text-waru-vid">
              {stats ? stats.totalPaidXlm.toFixed(2) : "0.00"}
              <span className="text-sm font-normal text-waru-muted ml-1.5">
                XLM
              </span>
            </p>
            <p className="text-xs text-waru-muted">
              {stats ? stats.milestoneCount : 0} micro-pagos directos a campo
            </p>
          </div>

          <div className="p-6 space-y-2">
            <p className="text-xs text-waru-muted">Costo operativo de red</p>
            <p className="font-mono text-3xl font-semibold tracking-tight text-waru-ink">
              &lt; $0.01
            </p>
            <p className="text-xs text-waru-muted">
              Liquidación promedio en 5 seg.
            </p>
          </div>
        </div>

        {/* Barra de ejecución real del fondo */}
        <div className="px-6 py-3.5 border-t border-waru-border/80 bg-waru-sand/65 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <span className="text-xs font-medium text-waru-muted shrink-0">
              Ejecución del fondo
            </span>
            <div className="flex-1 h-2 rounded-full bg-waru-border/80 overflow-hidden">
              <div
                className="h-full rounded-full bg-waru-canal-bright transition-all duration-300"
                style={{ width: `${disbursedPct}%` }}
              />
            </div>
            <span className="font-mono text-xs font-semibold text-waru-canal-deep">
              {disbursedPct.toFixed(1)}%
            </span>
          </div>
          <span className="text-xs text-waru-muted font-mono">
            Comprometido total:{" "}
            <strong className="font-semibold text-waru-ink">
              {totalCommitted.toFixed(2)} XLM
            </strong>
          </span>
        </div>
      </section>

      {/* Tabla editorial de auditoría */}
      <section className="bg-waru-surface border border-waru-border rounded-xl overflow-hidden shadow-[0_8px_24px_rgba(19,42,39,0.04)]">
        <div className="px-6 py-4 border-b border-waru-border/80 bg-waru-sand/45 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-waru-ink">
              Libro de Auditoría Hídrica
            </h2>
            <p className="text-xs text-waru-muted mt-0.5">
              Cada fila aprobada vincula la evidencia agronómica con su hash de
              liquidación en Testnet.
            </p>
          </div>

          <div className="inline-flex bg-waru-surface border border-waru-border rounded-lg p-0.5 text-xs">
            {(["ALL", "PAID", "REJECTED"] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                  filter === status
                    ? "bg-waru-canal-deep text-white"
                    : "text-waru-muted hover:text-waru-ink"
                }`}
              >
                {status === "ALL"
                  ? "Todos"
                  : status === "PAID"
                    ? "Aprobados"
                    : "Rechazados"}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-waru-canvas text-[11px] uppercase tracking-[0.07em] text-waru-muted border-b border-waru-border/80">
              <tr>
                <th className="px-6 py-3 font-semibold">Fecha</th>
                <th className="px-6 py-3 font-semibold">Código de parcela</th>
                <th className="px-6 py-3 font-semibold text-right">
                  Ahorro verificado
                </th>
                <th className="px-6 py-3 font-semibold">Dictamen</th>
                <th className="px-6 py-3 font-semibold text-right">
                  Desembolso
                </th>
                <th className="px-6 py-3 font-semibold text-right">
                  Prueba on-chain
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-waru-border/65">
              {filteredMilestones.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-waru-muted"
                  >
                    Sin registros en esta sesión. Registra un ciclo desde el
                    Portal Agricultor para auditarlo aquí.
                  </td>
                </tr>
              ) : (
                filteredMilestones.map((m) => (
                  <tr
                    key={m.id}
                    className="hover:bg-waru-canal-soft/25 transition"
                  >
                    <td className="px-6 py-3.5 text-xs font-mono text-waru-muted whitespace-nowrap">
                      {new Date(m.created_at).toLocaleString("es-PE", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="font-mono text-xs font-semibold text-waru-ink">
                        {m.plot_code}
                      </span>
                      <span className="block text-xs text-waru-muted">
                        {m.farmer_name}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold text-waru-ink">
                      {m.liters_saved.toLocaleString("es-PE")} L
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          m.status === "PAID"
                            ? "bg-waru-vid-soft text-waru-vid border-waru-vid/20"
                            : "bg-waru-clay-soft text-waru-clay border-waru-clay/20"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            m.status === "PAID"
                              ? "bg-waru-vid"
                              : "bg-waru-clay"
                          }`}
                        />
                        {m.status === "PAID" ? "Verificado" : "Rechazado"}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold text-waru-ink">
                      {m.payout_amount > 0 ? (
                        <span className="text-waru-vid">
                          {m.payout_amount.toFixed(2)} XLM
                        </span>
                      ) : (
                        <span className="text-waru-muted">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {m.tx_hash ? (
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${m.tx_hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-waru-canal-soft/70 hover:bg-waru-canal-soft font-mono text-xs font-medium text-waru-canal-deep transition"
                        >
                          {m.tx_hash.slice(0, 8)}...
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-waru-muted/70">
                          Sin TX
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal sobrio de fondeo vía Freighter */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-waru-ink/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-waru-surface rounded-xl max-w-md w-full border border-waru-border overflow-hidden shadow-[0_24px_54px_rgba(7,79,85,0.28)]">
            <div className="px-6 py-4 bg-waru-canal-deep bg-waru-channels-dark text-white flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8EE2E5]">
                  Stellar Testnet · Soroban
                </p>
                <h3 className="text-base font-semibold text-white">
                  Fondear bóveda Soroban
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-waru-muted leading-relaxed">
                Los fondos ingresan directo al contrato inteligente{" "}
                <span className="font-mono font-semibold text-waru-ink">
                  WaruVault
                </span>{" "}
                en Stellar Testnet mediante tu firma en Freighter.
              </p>

              <div>
                <label className="block text-xs font-medium text-waru-muted mb-1.5">
                  Monto a depositar (XLM Testnet)
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-waru-canvas border border-waru-border font-mono text-sm text-waru-ink focus:outline-none focus:border-waru-canal focus:ring-2 focus:ring-waru-canal/15 transition"
                />
              </div>

              {fundMsg && (
                <div
                  className={`p-3.5 rounded-lg text-xs ${
                    fundMsg.type === "ok"
                      ? "bg-waru-vid-soft text-waru-vid border border-waru-vid/25"
                      : "bg-waru-clay-soft text-waru-clay border border-waru-clay/25"
                  }`}
                >
                  <p>{fundMsg.text}</p>
                  {fundMsg.url && (
                    <a
                      href={fundMsg.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 mt-1.5 font-semibold underline"
                    >
                      Ver en Stellar Expert <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              <button
                onClick={handleFundVault}
                disabled={funding}
                className="w-full py-2.5 rounded-lg bg-waru-canal-deep hover:bg-waru-canal disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {funding ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Confirmando en Freighter...
                  </>
                ) : walletAddress ? (
                  "Confirmar depósito"
                ) : (
                  "Conectar Freighter para depositar"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}