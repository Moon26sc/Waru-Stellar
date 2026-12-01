import {
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import {
  Contract,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  rpc,
} from "@stellar/stellar-sdk";

const RPC_URL =
  import.meta.env.VITE_STELLAR_RPC_URL || "https://soroban-testnet.stellar.org";
const CONTRACT_ID =
  import.meta.env.VITE_CONTRACT_ID ||
  "CBUISZFACCGUNSN4GOJ42OE6TUDVURWSXJT4AY7GZGBO5D35SBET3XRP";

const STROOPS_PER_UNIT = 10_000_000;
const server = new rpc.Server(RPC_URL);

export async function connectFreighterWallet(): Promise<string> {
  const conn = await isConnected();
  if (!conn.isConnected) {
    throw new Error(
      "No se detectó la extensión Freighter Wallet. Instálala en tu navegador o usa el Modo Demo Testnet."
    );
  }

  const access = await requestAccess();
  if (access.error) {
    throw new Error(access.error);
  }
  if (!access.address) {
    throw new Error("No se autorizó el acceso a la cuenta de Freighter.");
  }
  return access.address;
}

export async function fundVaultWithFreighter(
  sponsorAddress: string,
  amountXlm: number
): Promise<{ txHash: string; explorerTxUrl: string }> {
  if (amountXlm <= 0) {
    throw new Error("Ingresa un monto mayor a 0 XLM.");
  }

  const account = await server.getAccount(sponsorAddress);
  const contract = new Contract(CONTRACT_ID);
  const stroops = BigInt(Math.round(amountXlm * STROOPS_PER_UNIT));

  const tx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      contract.call(
        "fund_vault",
        nativeToScVal(sponsorAddress, { type: "address" }),
        nativeToScVal(stroops, { type: "i128" })
      )
    )
    .setTimeout(60)
    .build();

  const preparedTx = await server.prepareTransaction(tx);
  const signed = await signTransaction(preparedTx.toXDR(), {
    networkPassphrase: Networks.TESTNET,
    address: sponsorAddress,
  });

  if (signed.error || !signed.signedTxXdr) {
    throw new Error(signed.error || "Firma cancelada en Freighter.");
  }

  const signedTx = TransactionBuilder.fromXDR(
    signed.signedTxXdr,
    Networks.TESTNET
  );
  const sendRes = await server.sendTransaction(signedTx);

  if (sendRes.status === "ERROR") {
    throw new Error("La red rechazó la transacción de fondeo.");
  }

  let statusRes = await server.getTransaction(sendRes.hash);
  let attempts = 0;
  while (statusRes.status === "NOT_FOUND" && attempts < 20) {
    await new Promise((r) => setTimeout(r, 1000));
    statusRes = await server.getTransaction(sendRes.hash);
    attempts++;
  }

  if (statusRes.status !== "SUCCESS") {
    throw new Error(`Transacción no confirmada: ${statusRes.status}`);
  }

  return {
    txHash: sendRes.hash,
    explorerTxUrl: `https://stellar.expert/explorer/testnet/tx/${sendRes.hash}`,
  };
}