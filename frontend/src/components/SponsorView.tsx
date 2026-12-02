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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3DFD3]">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#0B4F55]">
            Programa de Valor Compartido · Certificado Azul
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#162321]">
            Bóveda Hídrica y Auditoría On-Chain
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white border border-[#D4CFC0] hover:bg-[#F3F1EA] text-xs font-medium text-[#162321] transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#5B6B68]" />
            Exportar reporte CSV
          </button>
          <button
            onClick={() => {
              setFundMsg(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0B4F55] hover:bg-[#083B40] text-white text-xs font-medium transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Fondear bóveda
          </button>
        </div>
      </div>

      {/* Franja unificada de KPIs financieros (sin tarjetas repetitivas) */}
      <section className="bg-white border border-[#E3DFD3] rounded-lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#ECE8DD]">
          <div className="p-6 space-y-1.5">
            <p className="text-xs text-[#5B6B68]">Saldo disponible en bóveda</p>
            <p className="font-mono text-3xl font-semibold text-[#162321]">
              {stats ? stats.vaultBalanceXlm.toFixed(2) : "—"}
              <span className="text-sm font-normal text-[#5B6B68] ml-1.5">
                XLM
              </span>
            </p>
            {stats && (
              <a
                href={stats.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[#0B4F55] hover:underline"
              >
                Inspeccionar contrato <ArrowUpRight className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="p-6 space-y-1.5">
            <p className="text-xs text-[#5B6B68]">Volumen ahorrado verificado</p>
            <p className="font-mono text-3xl font-semibold text-[#162321]">
              {stats ? stats.totalLitersSaved.toLocaleString("es-PE") : "—"}
              <span className="text-sm font-normal text-[#5B6B68] ml-1.5">
                L
              </span>
            </p>
            <p className="text-xs text-[#5B6B68]">
              Sellado con SHA-256 en Stellar
            </p>
          </div>

          <div className="p-6 space-y-1.5">
            <p className="text-xs text-[#5B6B68]">Incentivos ejecutados</p>
            <p className="font-mono text-3xl font-semibold text-[#157A5E]">
              {stats ? stats.totalPaidXlm.toFixed(2) : "0.00"}
              <span className="text-sm font-normal text-[#5B6B68] ml-1.5">
                XLM
              </span>
            </p>
            <p className="text-xs text-[#5B6B68]">
              {stats ? stats.milestoneCount : 0} micro-pagos directos a campo
            </p>
          </div>

          <div className="p-6 space-y-1.5">
            <p className="text-xs text-[#5B6B68]">Costo operativo de red</p>
            <p className="font-mono text-3xl font-semibold text-[#162321]">
              &lt; $0.01
            </p>
            <p className="text-xs text-[#5B6B68]">
              Liquidación promedio en 5 seg.
            </p>
          </div>
        </div>

        {/* Barra de ejecución real del fondo */}
        <div className="px-6 py-3.5 border-t border-[#ECE8DD] bg-[#FAF9F5]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <span className="text-xs text-[#5B6B68] shrink-0">
              Ejecución del fondo
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-[#E3DFD3] overflow-hidden">
              <div
                className="h-full bg-[#0B4F55] transition-all"
                style={{ width: `${disbursedPct}%` }}
              />
            </div>
            <span className="font-mono text-xs text-[#162321]">
              {disbursedPct.toFixed(1)}%
            </span>
          </div>
          <span className="text-xs text-[#5B6B68] font-mono">
            Comprometido total: {totalCommitted.toFixed(2)} XLM
          </span>
        </div>
      </section>

      {/* Tabla editorial de auditoría */}
      <section className="bg-white border border-[#E3DFD3] rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ECE8DD] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#162321]">
              Libro de Auditoría Hídrica
            </h2>
            <p className="text-xs text-[#5B6B68]">
              Cada fila aprobada vincula la evidencia agronómica con su hash de
              liquidación en Testnet.
            </p>
          </div>

          <div className="inline-flex border border-[#E3DFD3] rounded-md overflow-hidden text-xs">
            {(["ALL", "PAID", "REJECTED"] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 font-medium transition cursor-pointer ${
                  filter === status
                    ? "bg-[#162321] text-white"
                    : "bg-white text-[#5B6B68] hover:bg-[#FAF9F5]"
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
            <thead className="bg-[#FAF9F5] text-[11px] uppercase tracking-[0.06em] text-[#5B6B68] border-b border-[#ECE8DD]">
              <tr>
                <th className="px-6 py-3 font-medium">Fecha</th>
                <th className="px-6 py-3 font-medium">Código de parcela</th>
                <th className="px-6 py-3 font-medium text-right">
                  Ahorro verificado
                </th>
                <th className="px-6 py-3 font-medium">Dictamen</th>
                <th className="px-6 py-3 font-medium text-right">Desembolso</th>
                <th className="px-6 py-3 font-medium text-right">
                  Prueba on-chain
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8DD]">
              {filteredMilestones.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-[#5B6B68]"
                  >
                    Sin registros en esta sesión. Registra un ciclo desde el
                    Portal Agricultor para auditarlo aquí.
                  </td>
                </tr>
              ) : (
                filteredMilestones.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF9F5]/80 transition">
                    <td className="px-6 py-3.5 text-xs font-mono text-[#5B6B68] whitespace-nowrap">
                      {new Date(m.created_at).toLocaleString("es-PE", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="font-mono text-xs font-semibold text-[#162321]">
                        {m.plot_code}
                      </span>
                      <span className="block text-xs text-[#5B6B68]">
                        {m.farmer_name}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-medium text-[#162321]">
                      {m.liters_saved.toLocaleString("es-PE")} L
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          m.status === "PAID"
                            ? "text-[#157A5E]"
                            : "text-[#B85D3B]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            m.status === "PAID"
                              ? "bg-[#157A5E]"
                              : "bg-[#B85D3B]"
                          }`}
                        />
                        {m.status === "PAID" ? "Verificado" : "Rechazado"}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold text-[#162321]">
                      {m.payout_amount > 0
                        ? `${m.payout_amount.toFixed(2)} XLM`
                        : "—"}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {m.tx_hash ? (
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${m.tx_hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-[#0B4F55] hover:underline"
                        >
                          {m.tx_hash.slice(0, 8)}...
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#9AA5A2]">Sin TX</span>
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
        <div className="fixed inset-0 z-50 bg-[#162321]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 border border-[#E3DFD3] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#162321]">
                Fondear bóveda Soroban
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-[#5B6B68] hover:text-[#162321] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5B6B68] leading-relaxed">
              Los fondos ingresan directo al contrato inteligente{" "}
              <span className="font-mono text-[#162321]">WaruVault</span> en
              Stellar Testnet mediante tu firma en Freighter.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#5B6B68] mb-1.5">
                Monto a depositar (XLM Testnet)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={fundAmount}
                onChange={(e) => setFundAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-[#D4CFC0] font-mono text-sm focus:outline-none focus:border-[#0B4F55]"
              />
            </div>

            {fundMsg && (
              <div
                className={`p-3 rounded-md text-xs ${
                  fundMsg.type === "ok"
                    ? "bg-[#EDF7F3] text-[#157A5E] border border-[#157A5E]/30"
                    : "bg-[#FDF4F0] text-[#B85D3B] border border-[#B85D3B]/30"
                }`}
              >
                <p>{fundMsg.text}</p>
                {fundMsg.url && (
                  <a
                    href={fundMsg.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 mt-1.5 font-medium underline"
                  >
                    Ver en Stellar Expert <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            <button
              onClick={handleFundVault}
              disabled={funding}
              className="w-full py-2.5 rounded-md bg-[#0B4F55] hover:bg-[#083B40] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer"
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
      )}
    </div>
  );
}