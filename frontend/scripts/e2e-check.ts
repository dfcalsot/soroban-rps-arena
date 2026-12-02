// Verificación manual del flujo real de juego usando el mismo Client generado
// que usa la UI (src/lib/contract-client.ts), firmando con una cuenta de
// prueba efímera en vez del popup de Freighter. Útil para confirmar que
// play()/stats()/total_games() funcionan contra el contrato desplegado sin
// depender de una wallet instalada.
//
// Uso: npx tsx scripts/e2e-check.ts
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { Client, networks } from "../src/lib/contract-client";

async function main() {
  const keypair = Keypair.random();
  const publicKey = keypair.publicKey();

  console.log("Cuenta de prueba:", publicKey);
  const fundRes = await fetch(`https://friendbot.stellar.org?addr=${publicKey}`);
  if (!fundRes.ok) throw new Error(`friendbot fallo: ${fundRes.status}`);
  console.log("Financiada via friendbot.");

  const client = new Client({
    ...networks.testnet,
    rpcUrl: "https://soroban-testnet.stellar.org",
    publicKey,
    signTransaction: async (xdr: string, opts?: { networkPassphrase?: string }) => {
      const tx = TransactionBuilder.fromXDR(
        xdr,
        opts?.networkPassphrase ?? networks.testnet.networkPassphrase,
      );
      tx.sign(keypair);
      return { signedTxXdr: tx.toXDR(), signerAddress: publicKey };
    },
  });

  const assembled = await client.play({
    player: publicKey,
    player_move: { tag: "Paper", values: undefined },
  });
  const sent = await assembled.signAndSend();
  console.log("Resultado de la ronda:", sent.result);

  const statsTx = await client.stats({ player: publicKey });
  console.log("Estadisticas:", statsTx.result);

  const totalTx = await client.total_games();
  console.log("Total de partidas en el contrato:", totalTx.result.toString());
}

main().catch((err) => {
  console.error("FALLO:", err);
  process.exit(1);
});
