import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, RefreshCw, Trophy, Wallet } from "lucide-react";
import { moveLabel, rpsClient, type Move, type Outcome, type PlayerStats } from "./lib/rps";
import { networks } from "./lib/contract-client";
import { shortAddress } from "./lib/format";
import Confetti from "./components/Confetti";

const MOVES: { move: Move; emoji: string; label: string; ring: string }[] = [
  { move: { tag: "Rock", values: undefined }, emoji: "🪨", label: "Piedra", ring: "from-sky-400 to-sky-600" },
  { move: { tag: "Paper", values: undefined }, emoji: "📄", label: "Papel", ring: "from-amber-300 to-amber-500" },
  { move: { tag: "Scissors", values: undefined }, emoji: "✂️", label: "Tijera", ring: "from-rose-400 to-rose-600" },
];

const EXPLORER_CONTRACT_URL = `https://stellar.expert/explorer/testnet/contract/${networks.testnet.contractId}`;

type RoundView = {
  playerMove: Move;
  houseMove: Move;
  outcome: Outcome;
  ledger: number;
};

const REACTIONS: Record<Outcome["tag"], { title: string; faces: string; color: string; shake: boolean }> = {
  Win: { title: "¡GANASTE!", faces: "🙌 🎉 😍 👏", color: "text-emerald-400", shake: false },
  Lose: { title: "PERDISTE", faces: "😂 🤡 😜 👉", color: "text-rose-400", shake: true },
  Draw: { title: "EMPATE", faces: "😐 🤝 😶", color: "text-amber-300", shake: false },
};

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
        throw new Error(
          "No se detectó ninguna wallet compatible (Freighter, Varial, …). Instalá una desde freighter.app.",
        );
      }
      const { requestAccess, getNetwork } = await import("@stellar/freighter-api");
      const access = await requestAccess();
      if (access.error || !access.address) {
        throw new Error(access.error?.message ?? "No se pudo obtener la dirección de la wallet.");
      }
      const network = await getNetwork();
      if (network.networkPassphrase !== networks.testnet.networkPassphrase) {
        throw new Error(
          `Tu wallet está en "${network.network}". Cambiala a Testnet para jugar.`,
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
    setRound(null);
    setPlaying(move.tag);
    try {
      const client = rpsClient(address);
      const assembled = await client.play({ player: address, player_move: move });
      const sent = await assembled.signAndSend();

      // La transacción ya está confirmada on-chain en este punto; lo único
      // que puede fallar es el parseo del valor de retorno (hemos visto
      // hiccups intermitentes del RPC leyendo el resultado justo después de
      // confirmar). Si eso pasa, recuperamos la misma ronda con una lectura
      // separada (last_round) en vez de mostrar un error de algo que en
      // realidad sí funcionó.
      let result;
      try {
        result = sent.result;
      } catch {
        try {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          const lastRoundTx = await client.last_round({ player: address });
          result = lastRoundTx.result ?? undefined;
        } catch {
          result = undefined;
        }
      }

      if (result) {
        setRound({
          playerMove: result.player_move,
          houseMove: result.house_move,
          outcome: result.outcome,
          ledger: result.ledger,
        });
      } else {
        setError(
          "La jugada se envió y probablemente ya se registró en el contrato, pero no se pudo mostrar el resultado acá. Mirá tus estadísticas abajo.",
        );
      }
      await refreshStats(address);
    } catch (err) {
      setError(err instanceof Error ? err.message : "La partida no se pudo completar.");
    } finally {
      setPlaying(null);
    }
  }

  const reaction = round ? REACTIONS[round.outcome.tag] : null;

  return (
    <div className="arcade-backdrop relative min-h-screen overflow-hidden px-4 py-8 sm:py-14">
      <div className="mx-auto max-w-xl">
        {/* Gabinete */}
        <div className="rounded-[2rem] border-4 border-fuchsia-900/60 bg-gradient-to-b from-stone-800 via-stone-900 to-black p-3 shadow-2xl shadow-fuchsia-900/30 sm:p-5">
          {/* Marquesina */}
          <div className="flex items-center justify-center gap-2 rounded-t-2xl bg-black/40 px-4 py-3">
            <span className="bulb h-2 w-2 rounded-full bg-amber-300" style={{ animationDelay: "0s" }} />
            <span className="bulb h-2 w-2 rounded-full bg-amber-300" style={{ animationDelay: "0.2s" }} />
            <h1
              className="marquee-text px-2 text-center text-lg text-fuchsia-400 sm:text-xl"
              style={{ fontFamily: "var(--font-arcade)" }}
            >
              PURA VIDA ARCADE
            </h1>
            <span className="bulb h-2 w-2 rounded-full bg-amber-300" style={{ animationDelay: "0.4s" }} />
            <span className="bulb h-2 w-2 rounded-full bg-amber-300" style={{ animationDelay: "0.6s" }} />
          </div>

          {/* Pantalla */}
          <div className="crt-screen mt-3 rounded-2xl border-2 border-stone-950 bg-stone-950/90 p-5 sm:p-7">
            <header className="text-center">
              <h2
                className="text-3xl font-bold text-stone-50 sm:text-4xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Piedra, Papel o Tijera
              </h2>
              <p className="mt-3 text-sm text-stone-400">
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

            <section className="mt-6">
              {!address ? (
                <button
                  type="button"
                  onClick={connect}
                  disabled={connecting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-stone-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {connecting ? <Loader2 className="animate-spin" size={18} /> : <Wallet size={18} />}
                  {connecting ? "Conectando…" : "Conectar wallet"}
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
                    disabled={statsLoading}
                    className="flex items-center gap-1 text-stone-500 hover:text-stone-300 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw size={14} className={statsLoading ? "animate-spin" : undefined} />
                    actualizar
                  </button>
                </div>
              )}

              {error && (
                <p className="mt-4 rounded-lg bg-rose-950/60 px-3 py-2 text-sm text-rose-300">
                  {error}
                </p>
              )}
            </section>

            {round && reaction && (
              <section className={`victory-pop relative mt-6 overflow-hidden rounded-2xl border border-stone-800 bg-stone-900/80 p-6 text-center ${reaction.shake ? "mock-shake" : ""}`}>
                {round.outcome.tag === "Win" && <Confetti />}
                <p className={`text-3xl font-black tracking-wide ${reaction.color}`}>
                  {reaction.title}
                </p>
                <p className="mt-2 text-2xl">{reaction.faces}</p>
                <p className="mt-3 text-sm text-stone-400">
                  Vos: {moveLabel(round.playerMove)} · Casa: {moveLabel(round.houseMove)}
                </p>
                <p className="mt-1 text-xs text-stone-600">Ledger #{round.ledger}</p>
              </section>
            )}

            {address && statsLoading && !stats && (
              <section className="animate-pulse mt-6 rounded-2xl border border-stone-800 bg-stone-900/60 p-6">
                <div className="h-3 w-32 rounded bg-stone-800" />
                <div className="mt-4 grid grid-cols-4 gap-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-10 rounded bg-stone-800" />
                  ))}
                </div>
              </section>
            )}

            {stats && (
              <section className="mt-6 rounded-2xl border border-stone-800 bg-stone-900/60 p-6">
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
          </div>

          {/* Panel de control */}
          {address && (
            <div className="mt-3 rounded-b-2xl bg-gradient-to-b from-stone-800 to-stone-900 px-4 py-5">
              <div className="grid grid-cols-3 gap-4">
                {MOVES.map(({ move, emoji, label, ring }) => (
                  <button
                    key={move.tag}
                    type="button"
                    onClick={() => play(move)}
                    disabled={playing !== null}
                    className={`group flex flex-col items-center gap-1 rounded-full bg-gradient-to-b ${ring} p-1 shadow-[0_6px_0_rgba(0,0,0,0.45)] transition active:translate-y-1 active:shadow-[0_2px_0_rgba(0,0,0,0.45)] disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <span className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-full bg-stone-900/90 text-stone-100 transition group-hover:bg-stone-900/70 sm:h-24 sm:w-24">
                      <span className="text-3xl">{emoji}</span>
                      <span className="text-[0.65rem] font-semibold uppercase tracking-wide">
                        {playing === move.tag ? "…" : label}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <footer className="mt-6 rounded-2xl border border-stone-800/60 bg-stone-900/40 p-6 text-sm text-stone-500 backdrop-blur">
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
