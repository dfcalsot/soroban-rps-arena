# Piedra, Papel o Tijera — Soroban

Minijuego completo para la Tarea 1 del Campamento 3 de Pura Vida Bootcamp
(Oppia Climb): un contrato inteligente en **Soroban** (Stellar) que arbitra
partidas de piedra, papel o tijera contra la casa, y un frontend en React
para jugarlo conectando una wallet real.

- **Jugar:** https://dfcalsot.github.io/soroban-rps-arena/
- **Contrato en Testnet:** [`CCLJJ6GS5IMOT5XFTQRJMONXEGM4DIZ724POBXVZLCQLU2YCULPFO35W`](https://stellar.expert/explorer/testnet/contract/CCLJJ6GS5IMOT5XFTQRJMONXEGM4DIZ724POBXVZLCQLU2YCULPFO35W)
- **Red:** Stellar Testnet

## Cómo se juega

1. Entrás con [Freighter](https://freighter.app) (necesitás la wallet
   configurada en Testnet, con algo de XLM de prueba — se consigue gratis
   en [friendbot](https://friendbot.stellar.org)).
2. Elegís piedra, papel o tijera.
3. Eso dispara una transacción real contra el contrato: la casa "tira" su
   jugada dentro del mismo contrato usando el generador pseudoaleatorio de
   Soroban (`env.prng()`), compara las dos jugadas y te devuelve el
   resultado.
4. Tus estadísticas (partidas, ganadas, perdidas, empates) se guardan
   on-chain y se actualizan después de cada ronda.

No hay apuestas ni fichas: es un marcador puro, pensado para mostrar el
flujo completo wallet → contrato → resultado.

## El contrato (`contract/`)

Un solo contrato (`contracts/rps`) con cuatro funciones públicas:

- `play(player, player_move) -> RoundResult` — juega una ronda. Requiere la
  firma de `player` (`require_auth`), así que nadie puede jugar en nombre
  de otra cuenta.
- `stats(player) -> PlayerStats` — partidas, victorias, derrotas y empates
  acumulados de esa cuenta.
- `last_round(player) -> Option<RoundResult>` — el resultado de la última
  ronda, si todavía no expiró.
- `total_games() -> u64` — contador global de partidas jugadas.

### Cómo se usa el TTL (y por qué)

El contrato guarda tres tipos de datos, cada uno con un ciclo de vida
distinto a propósito:

| Dato | Almacenamiento | TTL | Razón |
|---|---|---|---|
| `RoundResult` (última jugada) | `temporary` | ~1 día, **sin extender** | El frontend ya recibe este resultado como valor de retorno de la transacción. Esta copia en el contrato sólo sirve para una consulta de confirmación poco después de jugar. No tiene sentido pagar renta por guardarla indefinidamente: si nadie la consulta a tiempo, se libera sola. |
| `PlayerStats` (marcador del jugador) | `persistent` | 30 días, se **extiende** cada vez que esa cuenta juega (umbral: 15 días) | Es la identidad de la partida para esa persona. Mientras siga jugando, el marcador se mantiene vivo indefinidamente (cada `play` empuja el TTL otros 30 días). Si deja de jugar, el TTL no se vuelve a extender y eventualmente la entrada puede archivarse — no se paga renta por cuentas abandonadas. |
| Contador global (`total_games`) | `instance` | 30 días, se extiende en cada partida (umbral: 15 días) | Un único valor compartido por todo el contrato, no por jugador. Se extiende con la misma lógica que las estadísticas: mientras el contrato reciba partidas, el contador (y el resto del estado de instancia) sigue vivo. |

La unidad base es `LEDGERS_PER_DAY = 17280` (asumiendo ~5s por ledger), y
los tres TTL se calculan a partir de ahí en `contracts/rps/src/lib.rs`.

### Límite conocido del azar

La jugada de la casa sale de `env.prng().gen_range(0..3)`, que es el
generador pseudoaleatorio nativo de Soroban. Es determinista a partir de
la entropía del ledger, no de algo que el jugador pueda controlar desde su
transacción — suficiente para un marcador de diversión como este, pero no
para un juego con apuestas reales en dinero, donde haría falta un esquema
de commit-reveal entre dos partes.

### Tests

```bash
cd contract
cargo test -p rps
```

Cuatro tests: arbitraje de las tres combinaciones + empate, acumulación de
estadísticas en varias rondas, aislamiento de estadísticas entre
jugadores, y que `last_round`/`total_games` reflejen lo que acaba de
pasar.

### Redesplegar

```bash
cd contract
stellar keys generate mi-identidad --network testnet --fund   # una sola vez
./deploy.sh mi-identidad
```

Después de desplegar, regenerar los bindings que usa el frontend:

```bash
stellar contract bindings typescript \
  --contract-id <ID_DEL_CONTRATO> \
  --network testnet \
  --output-dir frontend/src/contract-bindings \
  --overwrite
```

(El repo trae ese archivo ya aplanado en `frontend/src/lib/contract-client.ts`
con un par de ajustes de tipado para compilar en modo estricto — ver abajo.)

## El frontend (`frontend/`)

React 19 + Vite + TypeScript + Tailwind v4. Un solo componente
(`src/App.tsx`): conectar Freighter, tres botones de jugada, resultado de
la ronda y el marcador acumulado.

- `src/lib/contract-client.ts` — bindings generados por el Stellar CLI a
  partir del contrato ya desplegado (con ajustes manuales mínimos: imports
  `type`-only y una propiedad de clase en vez de parameter property, para
  que compile con `verbatimModuleSyntax`/`erasableSyntaxOnly` del
  `tsconfig` de Vite).
- `src/lib/rps.ts` — arma el `Client` del contrato con la función de firma
  de Freighter (`@stellar/freighter-api`) y traduce las jugadas/resultados
  a texto en español para la interfaz.

```bash
cd frontend
npm install
npm run dev       # desarrollo
npm run build     # build de producción (tsc --noEmit + vite build)
npm test          # Vitest
```

Se despliega solo a GitHub Pages en cada push a `main` que toque
`frontend/` (ver `.github/workflows/deploy-pages.yml`).

### Verificar el flujo real sin Freighter

`scripts/e2e-check.ts` ejercita el mismo `Client` que usa la UI —
`play` → `signAndSend` → `stats` → `total_games` — pero firmando con una
cuenta de prueba generada y financiada al vuelo (via friendbot), sin pasar
por el popup de ninguna wallet. Sirve para confirmar que el contrato y los
bindings responden bien antes de probar con una wallet real:

```bash
npm run verify:e2e
```

## Estructura

```
contract/            workspace de Cargo, contrato rps en contracts/rps
  contracts/rps/src/lib.rs   lógica del juego + storage/TTL
  contracts/rps/src/test.rs tests unitarios
  deploy.sh                 build + deploy a Testnet
frontend/             app React/Vite/TS/Tailwind
.github/workflows/    CI de deploy a GitHub Pages
```
