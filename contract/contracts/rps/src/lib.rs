#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env};

// Cuánto vive cada ledger en segundos es variable, pero Stellar lo documenta
// como ~5s en promedio. Un día son entonces ~17280 ledgers; lo usamos como
// unidad para razonar los TTL de este contrato.
const LEDGERS_PER_DAY: u32 = 17280;

// Las estadísticas del jugador son la identidad de la partida: queremos que
// sobrevivan mientras la persona siga jugando, pero no pagar almacenamiento
// para siempre si abandona. Se extienden 30 días cada vez que juega, y el
// umbral de refresco es amplio (15 días) para no depender de que el jugador
// vuelva justo antes de que expire.
const STATS_TTL_EXTEND: u32 = LEDGERS_PER_DAY * 30;
const STATS_TTL_THRESHOLD: u32 = LEDGERS_PER_DAY * 15;

// El resultado de la última ronda es efímero a propósito: el frontend ya lo
// recibe como valor de retorno de `play`, así que esta copia en el contrato
// sólo sirve para una consulta de confirmación poco después de jugar (por
// ejemplo, para compartir el resultado). No tiene sentido pagar por
// guardarla indefinidamente, así que vive en almacenamiento temporal con un
// TTL corto y nunca se extiende: si nadie la consulta a tiempo, se libera
// sola y el contrato nunca vuelve a tocarla.
const LAST_ROUND_TTL: u32 = LEDGERS_PER_DAY;

// El contador global vive en el almacenamiento de instancia del contrato: es
// un solo valor compartido, no por jugador, así que no necesita su propia
// clave por address. Se extiende igual que las estadísticas, mientras el
// contrato siga recibiendo partidas.
const INSTANCE_TTL_EXTEND: u32 = LEDGERS_PER_DAY * 30;
const INSTANCE_TTL_THRESHOLD: u32 = LEDGERS_PER_DAY * 15;

#[contracttype]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Move {
    Rock,
    Paper,
    Scissors,
}

#[contracttype]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Outcome {
    Win,
    Lose,
    Draw,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct RoundResult {
    pub player_move: Move,
    pub house_move: Move,
    pub outcome: Outcome,
    pub ledger: u32,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PlayerStats {
    pub plays: u32,
    pub wins: u32,
    pub losses: u32,
    pub draws: u32,
}

#[contracttype]
pub enum DataKey {
    Stats(Address),
    LastRound(Address),
    TotalGames,
}

#[contract]
pub struct RockPaperScissors;

#[contractimpl]
impl RockPaperScissors {
    /// Juega una ronda de piedra, papel o tijera contra la casa.
    /// Requiere la firma de `player`: nadie puede jugar en su nombre.
    pub fn play(env: Env, player: Address, player_move: Move) -> RoundResult {
        player.require_auth();

        let house_move = Self::roll_house_move(&env);
        let outcome = Self::judge(player_move, house_move);
        let round = RoundResult {
            player_move,
            house_move,
            outcome,
            ledger: env.ledger().sequence(),
        };

        let round_key = DataKey::LastRound(player.clone());
        env.storage().temporary().set(&round_key, &round);
        env.storage()
            .temporary()
            .extend_ttl(&round_key, LAST_ROUND_TTL / 2, LAST_ROUND_TTL);

        let stats_key = DataKey::Stats(player.clone());
        let mut stats = env
            .storage()
            .persistent()
            .get(&stats_key)
            .unwrap_or(PlayerStats {
                plays: 0,
                wins: 0,
                losses: 0,
                draws: 0,
            });
        stats.plays += 1;
        match outcome {
            Outcome::Win => stats.wins += 1,
            Outcome::Lose => stats.losses += 1,
            Outcome::Draw => stats.draws += 1,
        }
        env.storage().persistent().set(&stats_key, &stats);
        env.storage().persistent().extend_ttl(
            &stats_key,
            STATS_TTL_THRESHOLD,
            STATS_TTL_EXTEND,
        );

        let total: u64 = env
            .storage()
            .instance()
            .get(&DataKey::TotalGames)
            .unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::TotalGames, &(total + 1));
        env.storage()
            .instance()
            .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND);

        round
    }

    /// Último resultado de `player`, si todavía no expiró (ver `LAST_ROUND_TTL`).
    pub fn last_round(env: Env, player: Address) -> Option<RoundResult> {
        env.storage().temporary().get(&DataKey::LastRound(player))
    }

    /// Estadísticas acumuladas de `player` mientras sigan vigentes.
    pub fn stats(env: Env, player: Address) -> PlayerStats {
        env.storage()
            .persistent()
            .get(&DataKey::Stats(player))
            .unwrap_or(PlayerStats {
                plays: 0,
                wins: 0,
                losses: 0,
                draws: 0,
            })
    }

    /// Total de partidas jugadas en todo el contrato.
    pub fn total_games(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::TotalGames)
            .unwrap_or(0)
    }

    fn roll_house_move(env: &Env) -> Move {
        match env.prng().gen_range(0u64..3) {
            0 => Move::Rock,
            1 => Move::Paper,
            _ => Move::Scissors,
        }
    }

    fn judge(player: Move, house: Move) -> Outcome {
        if player == house {
            return Outcome::Draw;
        }
        match (player, house) {
            (Move::Rock, Move::Scissors)
            | (Move::Paper, Move::Rock)
            | (Move::Scissors, Move::Paper) => Outcome::Win,
            _ => Outcome::Lose,
        }
    }
}

mod test;
