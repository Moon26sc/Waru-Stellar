import { useState } from "react";
import {
  Vault,
  Droplets,
  CheckCircle,
  Zap,
  Plus,
  Download,
  ExternalLink,
  X,
  Loader2,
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
    a.download = `waru-auditoria-hidrica-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFundVault = async () => {
    setFunding(true);
    setFundMsg(null);
    try {
      let addr = walletAddress;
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
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F1F1C]">
            Bóveda Corporativa y Trazabilidad Hídrica
          </h1>
          <p className="text-sm text-[#526661] mt-0.5">
            Auditoría pública on-chain para programas de valor compartido y
            Certificado Azul.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8E4] hover:bg-[#F7F8F6] text-sm font-medium text-[#0F1F1C] transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#526661]" />
            Exportar CSV
          </button>
          <button
            onClick={() => {
              setFundMsg(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D5C63] hover:bg-[#09464B] text-white text-sm font-medium transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Fondear bóveda (Testnet)
          </button>
        </div>
      </div>

      {/* 4 KPIs on-chain */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8E4]">
          <div className="flex items-center justify-between text-xs font-medium text-[#526661]">
            <span>Saldo en Bóveda</span>
            <Vault className="w-4 h-4 text-[#0D5C63]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1F1C]">
            {stats ? `${stats.vaultBalanceXlm.toFixed(2)} XLM` : "—"}
          </p>
          {stats && (
            <a
              href={stats.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs text-[#14919B] hover:underline"
            >
              Ver contrato Soroban <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E2E8E4]">
          <div className="flex items-center justify-between text-xs font-medium text-[#526661]">
            <span>Impacto verificado</span>
            <Droplets className="w-4 h-4 text-[#14919B]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1F1C]">
            {stats ? `${stats.totalLitersSaved.toLocaleString("es-PE")} L` : "—"}
          </p>
          <p className="mt-2 text-xs text-[#526661]">
            Sellados inmutablemente en red
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E2E8E4]">
          <div className="flex items-center justify-between text-xs font-medium text-[#526661]">
            <span>Pagos ejecutados</span>
            <CheckCircle className="w-4 h-4 text-[#10B981]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1F1C]">
            {stats ? stats.milestoneCount : 0}
          </p>
          <p className="mt-2 text-xs text-[#526661]">
            Total dispersado:{" "}
            <span className="font-mono">
              {stats ? stats.totalPaidXlm.toFixed(2) : "0.00"} XLM
            </span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E2E8E4]">
          <div className="flex items-center justify-between text-xs font-medium text-[#526661]">
            <span>Eficiencia de red</span>
            <Zap className="w-4 h-4 text-[#10B981]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#10B981]">
            {"< $0.01"}
          </p>
          <p className="mt-2 text-xs text-[#526661]">
            Comisiones totales en Stellar
          </p>
        </div>
      </div>

      {/* Tabla de auditoría on-chain */}
      <div className="bg-white rounded-2xl border border-[#E2E8E4] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8E4] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#0F1F1C]">
            Registro de Auditoría On-Chain
          </h2>

          <div className="flex items-center gap-1.5 text-xs">
            {(["ALL", "PAID", "REJECTED"] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                  filter === status
                    ? "bg-[#0D5C63] text-white"
                    : "bg-[#F7F8F6] text-[#526661] hover:text-[#0F1F1C]"
                }`}
              >
                {status === "ALL"
                  ? "Todos"
                  : status === "PAID"
                    ? "Verificados"
                    : "Rechazados"}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F8F6] text-xs uppercase text-[#526661] border-b border-[#E2E8E4]">
              <tr>
                <th className="px-6 py-3 font-medium">Fecha</th>
                <th className="px-6 py-3 font-medium">Parcela</th>
                <th className="px-6 py-3 font-medium">Litros ahorrados</th>
                <th className="px-6 py-3 font-medium">Estado</th>
                <th className="px-6 py-3 font-medium">Pago</th>
                <th className="px-6 py-3 font-medium">Prueba on-chain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EE]">
              {filteredMilestones.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-[#526661]"
                  >
                    Aún no hay hitos registrados en esta sesión. Ejecuta un
                    ciclo desde la Vista Agricultor.
                  </td>
                </tr>
              ) : (
                filteredMilestones.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F7F8F6]/60 transition">
                    <td className="px-6 py-3.5 text-xs font-mono text-[#526661]">
                      {new Date(m.created_at).toLocaleString("es-PE", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-[#0F1F1C]">
                        {m.plot_code}
                      </div>
                      <div className="text-xs text-[#526661]">
                        {m.farmer_name}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-mono font-medium text-[#0F1F1C]">
                      {m.liters_saved.toLocaleString("es-PE")} L
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          m.status === "PAID"
                            ? "bg-[#ECFDF5] text-[#10B981]"
                            : "bg-[#FEF3C7] text-[#D97706]"
                        }`}
                      >
                        {m.status === "PAID" ? "Verificado" : "Rechazado"}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-mono font-semibold text-[#0D5C63]">
                      {m.payout_amount > 0
                        ? `+${m.payout_amount.toFixed(2)} XLM`
                        : "0.00 XLM"}
                    </td>
                    <td className="px-6 py-3.5">
                      {m.tx_hash ? (
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${m.tx_hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-[#14919B] hover:underline"
                        >
                          {m.tx_hash.slice(0, 8)}...
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#526661]">Sin TX</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal para fondear bóveda con Freighter */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1F1C]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E2E8E4] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#0F1F1C]">
                Fondear bóveda Waru
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#526661] hover:text-[#0F1F1C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#526661]">
              Los fondos se transfieren directo al contrato inteligente en
              Stellar Testnet mediante tu firma en Freighter Wallet.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#526661] mb-1.5">
                Monto a depositar (XLM Testnet)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={fundAmount}
                onChange={(e) => setFundAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8E4] font-mono text-sm focus:outline-none focus:border-[#14919B]"
              />
            </div>

            {fundMsg && (
              <div
                className={`p-3 rounded-xl text-xs ${
                  fundMsg.type === "ok"
                    ? "bg-[#ECFDF5] text-[#0D5C63] border border-[#10B981]/30"
                    : "bg-red-50 text-red-700 border border-red-200"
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
                    Ver transacción en Stellar Expert
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            <button
              onClick={handleFundVault}
              disabled={funding}
              className="w-full py-2.5 rounded-xl bg-[#0D5C63] hover:bg-[#09464B] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {funding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Firmando en Freighter...
                </>
              ) : walletAddress ? (
                "Confirmar depósito en Freighter"
              ) : (
                "Conectar Freighter para fondear"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}