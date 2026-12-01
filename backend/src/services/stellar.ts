import {
  Contract,
  Keypair,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  rpc,
} from "@stellar/stellar-sdk";

const RPC_URL =
  process.env.STELLAR_RPC_URL || "https://soroban-testnet.stellar.org";
const CONTRACT_ID =
  process.env.WARU_CONTRACT_ID ||
  "CBUISZFACCGUNSN4GOJ42OE6TUDVURWSXJT4AY7GZGBO5D35SBET3XRP";

const STROOPS_PER_UNIT = 10_000_000;
const server = new rpc.Server(RPC_URL);
const contract = new Contract(CONTRACT_ID);

function getAdminKeypair(): Keypair {
  const secret = process.env.ADMIN_SECRET_KEY;
  if (!secret) {
    throw new Error("Falta ADMIN_SECRET_KEY en backend/.env");
  }
  return Keypair.fromSecret(secret);
}

export interface OnChainStats {
  contractId: string;
  admin: string;
  token: string;
  vaultBalanceXlm: number;
  totalLitersSaved: number;
  totalPaidXlm: number;
  milestoneCount: number;
  explorerUrl: string;
}

export async function fetchVaultStats(): Promise<OnChainStats> {
  const adminKeypair = getAdminKeypair();
  const account = await server.getAccount(adminKeypair.publicKey());

  const tx = new TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call("get_stats"))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
    throw new Error("No se pudo leer get_stats del contrato en Testnet");
  }

  const raw = scValToNative(sim.result.retval);

  return {
    contractId: CONTRACT_ID,
    admin: String(raw.admin),
    token: String(raw.token),
    vaultBalanceXlm: Number(raw.vault_balance) / STROOPS_PER_UNIT,
    totalLitersSaved: Number(raw.total_liters_saved),
    totalPaidXlm: Number(raw.total_paid) / STROOPS_PER_UNIT,
    milestoneCount: Number(raw.milestone_count),
    explorerUrl: `https://stellar.expert/explorer/testnet/contract/${CONTRACT_ID}`,
  };
}

export async function executeRecordAndPayout(params: {
  farmerWallet: string;
  plotCode: string;
  litersSaved: number;
  payoutXlm: number;
  evidenceHash: string;
}): Promise<{ txHash: string; onchainId: number; explorerTxUrl: string }> {
  const adminKeypair = getAdminKeypair();
  const account = await server.getAccount(adminKeypair.publicKey());
  const payoutStroops = BigInt(Math.round(params.payoutXlm * STROOPS_PER_UNIT));

  const tx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      contract.call(
        "record_and_payout",
        nativeToScVal(params.farmerWallet, { type: "address" }),
        nativeToScVal(params.plotCode, { type: "string" }),
        nativeToScVal(BigInt(params.litersSaved), { type: "u64" }),
        nativeToScVal(payoutStroops, { type: "i128" }),
        nativeToScVal(params.evidenceHash, { type: "string" })
      )
    )
    .setTimeout(60)
    .build();

  const preparedTx = await server.prepareTransaction(tx);
  preparedTx.sign(adminKeypair);

  const sendResponse = await server.sendTransaction(preparedTx);
  if (sendResponse.status === "ERROR") {
    throw new Error(
      `Transacción rechazada por Soroban RPC: ${JSON.stringify(sendResponse.errorResult)}`
    );
  }

  // Esperar confirmación en ledger (~5 segundos)
  let getResponse = await server.getTransaction(sendResponse.hash);
  let attempts = 0;
  while (getResponse.status === "NOT_FOUND" && attempts < 20) {
    await new Promise((r) => setTimeout(r, 1000));
    getResponse = await server.getTransaction(sendResponse.hash);
    attempts++;
  }

  if (getResponse.status !== "SUCCESS") {
    throw new Error(`Estado final de TX en Testnet: ${getResponse.status}`);
  }

  const onchainId = getResponse.returnValue
    ? Number(scValToNative(getResponse.returnValue))
    : 0;

  return {
    txHash: sendResponse.hash,
    onchainId,
    explorerTxUrl: `https://stellar.expert/explorer/testnet/tx/${sendResponse.hash}`,
  };
}