import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, RefreshCw, Trophy, Wallet } from "lucide-react";
import { moveLabel, outcomeLabel, rpsClient, type Move, type Outcome, type PlayerStats } from "./lib/rps";
import { networks } from "./lib/contract-client";

const MOVES: { move: Move; emoji: string; label: string }[] = [
  { move: { tag: "Rock", values: undefined }, emoji: "🪨", label: "Piedra" },
  { move: { tag: "Paper", values: undefined }, emoji: "📄", label: "Papel" },
  { move: { tag: "Scissors", values: undefined }, emoji: "✂️", label: "Tijera" },
];

const EXPLORER_CONTRACT_URL = `https://stellar.expert/explorer/testnet/contract/${networks.testnet.contractId}`;

type RoundView = {
  playerMove: Move;
  houseMove: Move;
  outcome: Outcome;
  ledger: number;
};

function shortAddress(address: string) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

function outcomeColor(outcome: Outcome) {
  switch (outcome.tag) {
    case "Win":
      return "text-emerald-400";
    case "Lose":
      return "text-rose-400";
    case "Draw":
      return "text-amber-300";
  }
}

export default function App() {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [playing, setPlaying] = useState<Move["tag"] | null>(null);
  const [round, setRound] = useState<RoundView | null>(null);
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [totalGames, setTotalGames] = useState<number | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshStats = useCallback(async (player: string) => {
    setStatsLoading(true);
    try {
      const client = rpsClient(player);
      const [statsTx, totalTx] = await Promise.all([
        client.stats({ player }),
        client.total_games(),
      ]);
      setStats(statsTx.result);
      setTotalGames(Number(totalTx.result));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!address) return;
    refreshStats(address).catch(() => {
      // la lectura de estadísticas es best-effort; si falla, el jugador igual puede jugar
    });
  }, [address, refreshStats]);

  async function connect() {
    setError(null);
    setConnecting(true);
    try {
      const { isConnected } = await import("@stellar/freighter-api");
      const connected = await isConnected();
      if (connected.error || !connected.isConnected) {
        throw new Error("No se detectó la extensión de Freighter. Instálala desde freighter.app.");
      }
      const { requestAccess, getNetwork } = await import("@stellar/freighter-api");
      const access = await requestAccess();
      if (access.error || !access.address) {
        throw new Error(access.error?.message ?? "No se pudo obtener la dirección de la wallet.");
      }
      const network = await getNetwork();
      if (network.networkPassphrase !== networks.testnet.networkPassphrase) {
        throw new Error(
          `Freighter está en "${network.network}". Cambiá la wallet a Testnet para jugar.`,
        );
      }
      setAddress(access.address);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo conectar la wallet.");
    } finally {
      setConnecting(false);
    }
  }

  async function play(move: Move) {
    if (!address) return;
    setError(null);
    setPlaying(move.tag);
    try {
      const client = rpsClient(address);
      const assembled = await client.play({ player: address, player_move: move });
      const sent = await assembled.signAndSend();
      const result = sent.result;
      setRound({
        playerMove: result.player_move,
        houseMove: result.house_move,
        outcome: result.outcome,
        ledger: result.ledger,
      });
      await refreshStats(address);
    } catch (err) {
      setError(err instanceof Error ? err.message : "La partida no se pudo completar.");
    } finally {
      setPlaying(null);
    }
  }

  return (
    <div className="min-h-screen px-4 py-10 sm:py-16">
      <div className="mx-auto flex max-w-xl flex-col gap-8">
        <header className="text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-stone-500">
            Pura Vida Arcade · Stellar Testnet
          </p>
          <h1
            className="mt-2 text-4xl font-bold text-stone-50 sm:text-5xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Piedra, Papel o Tijera
          </h1>
          <p className="mt-3 text-stone-400">
            Jugás contra la casa. Cada ronda es una transacción real en el contrato Soroban.
          </p>
          <a
            href={EXPLORER_CONTRACT_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-300"
          >
            {networks.testnet.contractId}
            <ExternalLink size={12} />
          </a>
        </header>

        <section className="rounded-2xl border border-stone-800 bg-stone-900/60 p-6 shadow-xl shadow-black/30">
          {!address ? (
            <button
              type="button"
              onClick={connect}
              disabled={connecting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-stone-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {connecting ? <Loader2 className="animate-spin" size={18} /> : <Wallet size={18} />}
              {connecting ? "Conectando…" : "Conectar wallet (Freighter)"}
            </button>
          ) : (
            <div className="flex items-center justify-between rounded-xl bg-stone-800/70 px-4 py-3 text-sm">
              <span className="flex items-center gap-2 text-stone-300">
                <Wallet size={16} className="text-emerald-400" />
                {shortAddress(address)}
              </span>
              <button
                type="button"
                onClick={() => address && refreshStats(address)}
                className="flex items-center gap-1 text-stone-500 hover:text-stone-300"
              >
                <RefreshCw size={14} /> actualizar
              </button>
            </div>
          )}

          {address && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              {MOVES.map(({ move, emoji, label }) => (
                <button
                  key={move.tag}
                  type="button"
                  onClick={() => play(move)}
                  disabled={playing !== null}
                  className="flex flex-col items-center gap-2 rounded-xl border border-stone-700 bg-stone-800/60 py-5 transition hover:border-emerald-500 hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="text-4xl">{emoji}</span>
                  <span className="text-sm text-stone-300">
                    {playing === move.tag ? "Jugando…" : label}
                  </span>
                </button>
              ))}
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-lg bg-rose-950/60 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}
        </section>

        {round && (
          <section className="rounded-2xl border border-stone-800 bg-stone-900/60 p-6 text-center">
            <p className={`text-2xl font-bold ${outcomeColor(round.outcome)}`}>
              {outcomeLabel(round.outcome)}
            </p>
            <p className="mt-2 text-stone-400">
              Vos: {moveLabel(round.playerMove)} · Casa: {moveLabel(round.houseMove)}
            </p>
            <p className="mt-1 text-xs text-stone-600">Ledger #{round.ledger}</p>
          </section>
        )}

        {address && statsLoading && !stats && (
          <section className="animate-pulse rounded-2xl border border-stone-800 bg-stone-900/60 p-6">
            <div className="h-3 w-32 rounded bg-stone-800" />
            <div className="mt-4 grid grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 rounded bg-stone-800" />
              ))}
            </div>
          </section>
        )}

        {stats && (
          <section className="rounded-2xl border border-stone-800 bg-stone-900/60 p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-400">
              <Trophy size={16} /> Tus estadísticas
            </h2>
            <dl className="mt-4 grid grid-cols-4 gap-3 text-center">
              <div>
                <dt className="text-xs text-stone-500">Partidas</dt>
                <dd className="text-xl font-bold text-stone-100">{stats.plays}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Ganadas</dt>
                <dd className="text-xl font-bold text-emerald-400">{stats.wins}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Perdidas</dt>
                <dd className="text-xl font-bold text-rose-400">{stats.losses}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Empates</dt>
                <dd className="text-xl font-bold text-amber-300">{stats.draws}</dd>
              </div>
            </dl>
            {totalGames !== null && (
              <p className="mt-4 text-center text-xs text-stone-600">
                {totalGames} partidas jugadas en todo el contrato
              </p>
            )}
          </section>
        )}

        <footer className="rounded-2xl border border-stone-800/60 bg-stone-900/30 p-6 text-sm text-stone-500">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-400">
            Cómo funciona
          </h2>
          <p className="mt-2">
            Cada jugada firma y envía una transacción al contrato Soroban en
            Testnet: la casa tira su jugada dentro del contrato, compara el
            resultado y guarda tu marcador. El resultado de la ronda vive
            poco tiempo en el contrato (almacenamiento temporal); tus
            estadísticas acumuladas se extienden mientras sigas jugando.
          </p>
        </footer>
      </div>
    </div>
  );
}
