export const CORE_VERSION = '0.0.0'

export type {
  BoxPosition,
  Direction,
  GameState,
  Move,
  Player,
  PlayerFn,
  RandomFn,
} from './types.js'
export {
  InvalidMoveError,
  countBoxSides,
  createGame,
  deserializeState,
  getAdjacentBoxes,
  getBoxOwner,
  getCompletingMoves,
  getLegalMoves,
  getWinner,
  isGameOver,
  isLineDrawn,
  playMove,
  serializeState,
  wouldCompleteBox,
} from './game.js'
export { getPlayer, players } from './players/index.js'
export type { PlayerInfo } from './players/index.js'
export { createAlphaBetaPlayer } from './players/alphaBeta.js'
export type { AlphaBetaOptions } from './players/alphaBeta.js'
export { searchBestMove, searchValue } from './players/search.js'
export type { ScoredMove, SearchOptions } from './players/search.js'
export { createSeededRng } from './rng.js'
export { alphaBetaPlayer } from './players/alphaBeta.js'
export { chainControlPlayer } from './players/chainControl.js'
export { createMctsPlayer, mctsPlayer } from './players/mcts.js'
export type { MctsOptions, MctsPlayout } from './players/mcts.js'
export { greedyPlayer } from './players/greedy.js'
export { minimaxPlayer } from './players/minimax.js'
export { randomPlayer } from './players/random.js'
export { smartGreedyPlayer } from './players/smartGreedy.js'
