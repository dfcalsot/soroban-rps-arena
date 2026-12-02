import { Client, networks, type Move, type Outcome, type RoundResult, type PlayerStats } from "./contract-client";

export type { Move, Outcome, RoundResult, PlayerStats };

const RPC_URL = "https://soroban-testnet.stellar.org";

export function rpsClient(publicKey: string) {
  return new Client({
    ...networks.testnet,
    rpcUrl: RPC_URL,
    publicKey,
    signTransaction: async (xdr: string) => {
      const { signTransaction } = await import("@stellar/freighter-api");
      const result = await signTransaction(xdr, {
        networkPassphrase: networks.testnet.networkPassphrase,
      });
      if (result.error || !result.signedTxXdr) {
        throw new Error(result.error?.message ?? "Freighter no pudo firmar la transacción.");
      }
      return { signedTxXdr: result.signedTxXdr };
    },
  });
}

export function moveLabel(move: Move): string {
  switch (move.tag) {
    case "Rock":
      return "Piedra";
    case "Paper":
      return "Papel";
    case "Scissors":
      return "Tijera";
  }
}

export function outcomeLabel(outcome: Outcome): string {
  switch (outcome.tag) {
    case "Win":
      return "Ganaste";
    case "Lose":
      return "Perdiste";
    case "Draw":
      return "Empate";
  }
}
