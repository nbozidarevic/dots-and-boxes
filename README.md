# dots-and-boxes

[![CI](https://github.com/nbozidarevic/dots-and-boxes/actions/workflows/ci.yml/badge.svg)](https://github.com/nbozidarevic/dots-and-boxes/actions/workflows/ci.yml)

A [Dots & Boxes](https://en.wikipedia.org/wiki/Dots_and_Boxes) playground: a
framework-free TypeScript rules engine with seven AI players, plus a minimal
web demo. It started as a university project and now lives here as a small,
well-tested library of game AI techniques.

**[Play the demo](https://nbozidarevic.github.io/dots-and-boxes/)** — play against
the computer, watch two AIs face off, or run strength simulations.

## The game

Players take turns drawing lines between adjacent dots on a grid. Completing the
fourth side of a box claims it and grants another turn. When all boxes are
claimed, the most boxes wins. Simple rules, surprisingly deep strategy: the
endgame revolves around _chains_ (forced capture sequences) and _control_ (who
is forced to open them first).

## The players

| Player             | Idea in one line                                                                |
| ------------------ | ------------------------------------------------------------------------------- |
| Random             | Uniformly random legal move. The baseline.                                      |
| Greedy             | Always completes a box when possible, otherwise random.                         |
| Smart Greedy       | Completes boxes, otherwise avoids handing any to the opponent.                  |
| Minimax            | Chain analysis with a depth-limited minimax search (ported from the original).  |
| Alpha-Beta         | Game-tree search with alpha-beta pruning, a transposition table and quiescence. |
| Chain Control      | Search plus endgame control theory: exact small endgames and loony sacrifices.  |
| Monte Carlo (MCTS) | UCT tree search over heuristic playouts, with exact small endgames.             |

Indicative strength on 3×3 (`npm run benchmark -w @dots-and-boxes/core`,
round-robin, 2 games per pairing):

| Player        | W   | L   | ms/move |
| ------------- | --- | --- | ------- |
| chain-control | 10  | 2   | 14.1    |
| alpha-beta    | 9   | 3   | 13.8    |
| smart-greedy  | 8   | 4   | 0.0     |
| mcts          | 8   | 4   | 21.1    |
| greedy        | 4   | 8   | 0.0     |
| minimax       | 3   | 9   | 0.0     |
| random        | 0   | 12  | 0.0     |

## Quickstart

Requires Node.js 20 or newer.

```sh
git clone https://github.com/nbozidarevic/dots-and-boxes.git
cd dots-and-boxes
npm install
npm run dev        # demo at http://localhost:5173
npm run test       # all unit tests (103 total)
npm run build      # production demo build
npm run benchmark -w @dots-and-boxes/core
```

## Using the library

The engine has zero dependencies and ships ESM, CJS and TypeScript declarations.
(Packaging is ready; the npm name is still to be decided — see below.)

```ts
import {
  chainControlPlayer,
  createGame,
  getWinner,
  isGameOver,
  playMove,
  randomPlayer,
} from 'dots-and-boxes'

let state = createGame(5, 5)
while (!isGameOver(state)) {
  const move = (state.currentPlayer === 0 ? chainControlPlayer : randomPlayer)(state)
  state = playMove(state, move!)
}
console.log('winner:', getWinner(state), 'scores:', state.scores)
```

States are immutable snapshots, so every position is trivially replayable,
serializable (`serializeState` / `deserializeState`) and React-friendly. Custom
players implement one function type:

```ts
type PlayerFn = (state: GameState, rng?: () => number) => Move | null
```

Pass a `createSeededRng(seed)` source for fully deterministic games. See
[packages/core/README.md](packages/core/README.md) for the full API reference.

## Project layout

```text
apps/demo      Vite + React demo (English, minimal design, GitHub Pages deploy)
packages/core  Rules engine, AI players, benchmark, 91 tests
```

Root scripts: `dev`, `build`, `test`, `lint` (oxlint), `format` (prettier),
`typecheck`. CI runs all of them; pushing to `master` redeploys the demo.

## Publishing (npm)

`packages/core` is publish-ready (`prepack` builds ESM/CJS/declarations, verified
against ESM, CJS and `nodenext` TypeScript consumers). The unscoped name
`dots-and-boxes` is taken on npm (an unrelated, long-abandoned package), so the
recommendation is a scoped publish as `@nbozidarevic/dots-and-boxes`. To publish:

1. Rename the package, drop `"private"`, set a version.
2. `npm publish -w packages/core` (with provenance).

## License

MIT — see [LICENSE](LICENSE).
