# dots-and-boxes core

Framework-free TypeScript engine for [Dots & Boxes](https://en.wikipedia.org/wiki/Dots_and_Boxes):
immutable game states plus nine AIs, from random taps to chain control.
Zero dependencies. Ships ESM, CJS and TypeScript declarations.

This package lives in the [dots-and-boxes monorepo](https://github.com/nbozidarevic/dots-and-boxes)
— see the [live demo](https://nbozidarevic.github.io/dots-and-boxes/) and the
root README for benchmarks and background.

> **Status:** published on npm as `dots-and-boxes-ai`.

## Install

```sh
npm install dots-and-boxes-ai
```

## Play a game

```ts
import {
  chainControlAI,
  createGame,
  getWinner,
  isGameOver,
  playMove,
  randomAI,
} from 'dots-and-boxes-ai'

let state = createGame(5, 5) // 5x5 boxes
while (!isGameOver(state)) {
  const move = (state.currentPlayer === 0 ? chainControlAI : randomAI)(state)
  if (move === null) break
  state = playMove(state, move)
}
console.log('winner:', getWinner(state)) // 0 | 1 | 'tie' | null (ongoing)
```

## API

States are immutable: every function takes a `GameState` and move application
returns a new one, so positions are trivially replayable and React-friendly.

### Games

| Function                                                          | Purpose                                                                                              |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `createGame(rows, cols)`                                          | Fresh state; player 0 to move. Throws `RangeError` on bad sizes.                                     |
| `playMove(state, move)`                                           | New state with the line drawn; extra turn on completion. Throws `InvalidMoveError` on illegal moves. |
| `getLegalMoves(state)`                                            | All undrawn lines in canonical form.                                                                 |
| `getCompletingMoves(state)` / `wouldCompleteBox(state, move)`     | Takeable-box queries.                                                                                |
| `isLineDrawn`, `countBoxSides`, `getBoxOwner`, `getAdjacentBoxes` | Board inspection.                                                                                    |
| `isGameOver(state)` / `getWinner(state)`                          | Completion and outcome (`0 \| 1 \| 'tie' \| null`).                                                  |
| `serializeState` / `deserializeState`                             | JSON round-trip through the move log.                                                                |
| `parseMove("0 1 left")`                                           | Parses `"row col direction"` text (full or single-letter sides).                                     |
| `formatBoard(state)`                                              | ASCII rendering for terminals and logs.                                                              |

A `Move` is `{ row, col, direction }` with `direction` in
`'up' | 'right' | 'down' | 'left'`; any spelling of a line is accepted and
normalized, so `{ row: 0, col: 0, direction: 'down' }` and
`{ row: 1, col: 0, direction: 'up' }` are the same line.

### AIs

Every AI is an `AI`: `(state, rng?) => Move | null` (`null` only when
the game is over). Use `ais` / `getAI(id)` for the registry with names
and descriptions, or import AIs directly:

| Export                                                          | Id              | Notes                                           |
| --------------------------------------------------------------- | --------------- | ----------------------------------------------- |
| `randomAI`                                                      | `random`        | Uniform baseline.                               |
| `greedyAI`                                                      | `greedy`        | Takes boxes, else random.                       |
| `smartGreedyAI`                                                 | `smart-greedy`  | Takes boxes, avoids handing any over.           |
| `minimaxAI`                                                     | `minimax`       | Chain analysis, depth-limited search.           |
| `alphaBetaAI` / `createAlphaBetaAI({ maxDepth, maxNodes })`     | `alpha-beta`    | Alpha-beta + transposition table.               |
| `chainControlAI`                                                | `chain-control` | Search, exact small endgames, loony sacrifices. |
| `mctsAI` / `createMctsAI({ iterations, exploration, playout })` | `mcts`          | UCT search, heuristic playouts, exact endgames. |
| `deepeningAI` / `createDeepeningAI({ timeMs, maxDepth })`       | `deepening`     | Iterative deepening on a time budget.           |
| `qLearningAI` / `createQLearningAI(weights)`                    | `q-learning`    | Learned linear weights, greedy play.            |

Advanced use: `searchBestMove` / `searchValue` expose the alpha-beta solver
directly (exact game value with generous limits), and `createSeededRng(seed)`
makes any AI deterministic.

## Board component

The `dots-and-boxes-ai/board` subpath exports a presentational React `Board`
(`state`, `interactive`, `onMove` props) with themable CSS:

```tsx
import { Board } from 'dots-and-boxes-ai/board'
import 'dots-and-boxes-ai/board.css'

;<Board state={state} interactive={humanTurn} onMove={playMove} />
```

React is an optional peer dependency: engine-only users never install it.
TypeScript users of the board also need `@types/react`, as with any React
component library.

## Develop

From the repo root: `npm run test -w dots-and-boxes-ai` (126 tests),
`npm run test:coverage -w dots-and-boxes-ai`,
`npm run benchmark -w dots-and-boxes-ai`.

## License

MIT.
