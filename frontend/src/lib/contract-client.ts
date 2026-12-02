import { Buffer } from "buffer";
import {
  Client as ContractClient,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  AssembledTransaction,
  ClientOptions as ContractClientOptions,
  MethodOptions,
} from "@stellar/stellar-sdk/contract";
import type { u32, u64, Option } from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CCLJJ6GS5IMOT5XFTQRJMONXEGM4DIZ724POBXVZLCQLU2YCULPFO35W",
  }
} as const

export type Move = {tag: "Rock", values: void} | {tag: "Paper", values: void} | {tag: "Scissors", values: void};

export type Outcome = {tag: "Win", values: void} | {tag: "Lose", values: void} | {tag: "Draw", values: void};


export interface PlayerStats {
  draws: u32;
  losses: u32;
  plays: u32;
  wins: u32;
}


export interface RoundResult {
  house_move: Move;
  ledger: u32;
  outcome: Outcome;
  player_move: Move;
}

export interface Client {
  /**
   * Construct and simulate a play transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Juega una ronda de piedra, papel o tijera contra la casa.
   * Requiere la firma de `player`: nadie puede jugar en su nombre.
   */
  play: ({player, player_move}: {player: string, player_move: Move}, options?: MethodOptions) => Promise<AssembledTransaction<RoundResult>>

  /**
   * Construct and simulate a stats transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Estadísticas acumuladas de `player` mientras sigan vigentes.
   */
  stats: ({player}: {player: string}, options?: MethodOptions) => Promise<AssembledTransaction<PlayerStats>>

  /**
   * Construct and simulate a last_round transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Último resultado de `player`, si todavía no expiró (ver `LAST_ROUND_TTL`).
   */
  last_round: ({player}: {player: string}, options?: MethodOptions) => Promise<AssembledTransaction<Option<RoundResult>>>

  /**
   * Construct and simulate a total_games transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Total de partidas jugadas en todo el contrato.
   */
  total_games: (options?: MethodOptions) => Promise<AssembledTransaction<u64>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  public readonly options: ContractClientOptions;

  constructor(options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAgAAAAAAAAAAAAAABE1vdmUAAAADAAAAAAAAAAAAAAAEUm9jawAAAAAAAAAAAAAABVBhcGVyAAAAAAAAAAAAAAAAAAAIU2Npc3NvcnM=",
        "AAAAAgAAAAAAAAAAAAAAB091dGNvbWUAAAAAAwAAAAAAAAAAAAAAA1dpbgAAAAAAAAAAAAAAAARMb3NlAAAAAAAAAAAAAAAERHJhdw==",
        "AAAAAQAAAAAAAAAAAAAAC1BsYXllclN0YXRzAAAAAAQAAAAAAAAABWRyYXdzAAAAAAAABAAAAAAAAAAGbG9zc2VzAAAAAAAEAAAAAAAAAAVwbGF5cwAAAAAAAAQAAAAAAAAABHdpbnMAAAAE",
        "AAAAAQAAAAAAAAAAAAAAC1JvdW5kUmVzdWx0AAAAAAQAAAAAAAAACmhvdXNlX21vdmUAAAAAB9AAAAAETW92ZQAAAAAAAAAGbGVkZ2VyAAAAAAAEAAAAAAAAAAdvdXRjb21lAAAAB9AAAAAHT3V0Y29tZQAAAAAAAAAAC3BsYXllcl9tb3ZlAAAAB9AAAAAETW92ZQ==",
        "AAAAAAAAAHhKdWVnYSB1bmEgcm9uZGEgZGUgcGllZHJhLCBwYXBlbCBvIHRpamVyYSBjb250cmEgbGEgY2FzYS4KUmVxdWllcmUgbGEgZmlybWEgZGUgYHBsYXllcmA6IG5hZGllIHB1ZWRlIGp1Z2FyIGVuIHN1IG5vbWJyZS4AAAAEcGxheQAAAAIAAAAAAAAABnBsYXllcgAAAAAAEwAAAAAAAAALcGxheWVyX21vdmUAAAAH0AAAAARNb3ZlAAAAAQAAB9AAAAALUm91bmRSZXN1bHQA",
        "AAAAAAAAAD1Fc3RhZMOtc3RpY2FzIGFjdW11bGFkYXMgZGUgYHBsYXllcmAgbWllbnRyYXMgc2lnYW4gdmlnZW50ZXMuAAAAAAAABXN0YXRzAAAAAAAAAQAAAAAAAAAGcGxheWVyAAAAAAATAAAAAQAAB9AAAAALUGxheWVyU3RhdHMA",
        "AAAAAAAAAE3Dmmx0aW1vIHJlc3VsdGFkbyBkZSBgcGxheWVyYCwgc2kgdG9kYXbDrWEgbm8gZXhwaXLDsyAodmVyIGBMQVNUX1JPVU5EX1RUTGApLgAAAAAAAApsYXN0X3JvdW5kAAAAAAABAAAAAAAAAAZwbGF5ZXIAAAAAABMAAAABAAAD6AAAB9AAAAALUm91bmRSZXN1bHQA",
        "AAAAAAAAAC5Ub3RhbCBkZSBwYXJ0aWRhcyBqdWdhZGFzIGVuIHRvZG8gZWwgY29udHJhdG8uAAAAAAALdG90YWxfZ2FtZXMAAAAAAAAAAAEAAAAG" ]),
      options
    )
    this.options = options;
  }
  public readonly fromJSON = {
    play: this.txFromJSON<RoundResult>,
        stats: this.txFromJSON<PlayerStats>,
        last_round: this.txFromJSON<Option<RoundResult>>,
        total_games: this.txFromJSON<u64>
  }
}