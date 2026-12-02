#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::Env;

fn setup() -> (Env, Address, RockPaperScissorsClient<'static>) {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(RockPaperScissors, ());
    let client = RockPaperScissorsClient::new(&env, &contract_id);
    let player = Address::generate(&env);
    (env, player, client)
}

#[test]
fn juega_una_ronda_y_registra_el_resultado() {
    let (_, player, client) = setup();

    let round = client.play(&player, &Move::Rock);
    assert_eq!(round.player_move, Move::Rock);

    let last = client.last_round(&player).unwrap();
    assert_eq!(last, round);

    let stats = client.stats(&player);
    assert_eq!(stats.plays, 1);
    assert_eq!(stats.wins + stats.losses + stats.draws, 1);
    assert_eq!(client.total_games(), 1);
}

#[test]
fn acumula_estadisticas_en_varias_rondas() {
    let (_, player, client) = setup();

    client.play(&player, &Move::Rock);
    client.play(&player, &Move::Paper);
    client.play(&player, &Move::Scissors);

    let stats = client.stats(&player);
    assert_eq!(stats.plays, 3);
    assert_eq!(stats.wins + stats.losses + stats.draws, 3);
    assert_eq!(client.total_games(), 3);
}

#[test]
fn el_arbitraje_sigue_las_reglas_del_juego() {
    assert_eq!(
        RockPaperScissors::judge(Move::Rock, Move::Scissors),
        Outcome::Win
    );
    assert_eq!(
        RockPaperScissors::judge(Move::Paper, Move::Rock),
        Outcome::Win
    );
    assert_eq!(
        RockPaperScissors::judge(Move::Scissors, Move::Paper),
        Outcome::Win
    );
    assert_eq!(
        RockPaperScissors::judge(Move::Rock, Move::Paper),
        Outcome::Lose
    );
    assert_eq!(
        RockPaperScissors::judge(Move::Rock, Move::Rock),
        Outcome::Draw
    );
}

#[test]
fn jugadores_distintos_no_comparten_estadisticas() {
    let (env, player_a, client) = setup();
    let player_b = Address::generate(&env);

    client.play(&player_a, &Move::Rock);
    client.play(&player_b, &Move::Paper);
    client.play(&player_b, &Move::Scissors);

    assert_eq!(client.stats(&player_a).plays, 1);
    assert_eq!(client.stats(&player_b).plays, 2);
    assert_eq!(client.total_games(), 3);
}
