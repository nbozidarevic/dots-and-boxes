export const CORE_VERSION = '0.0.0'

export type { BoxPosition, Direction, GameState, Move, Player, PlayerFn, RandomFn } from './types'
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
} from './game'
export { getPlayer, players } from './players/index'
export type { PlayerInfo } from './players/index'
export { createAlphaBetaPlayer } from './players/alphaBeta'
export type { AlphaBetaOptions } from './players/alphaBeta'
export { searchBestMove, searchValue } from './players/search'
export type { ScoredMove, SearchOptions } from './players/search'
export { createSeededRng } from './rng'
export { alphaBetaPlayer } from './players/alphaBeta'
export { chainControlPlayer } from './players/chainControl'
export { createMctsPlayer, mctsPlayer } from './players/mcts'
export type { MctsOptions, MctsPlayout } from './players/mcts'
export { greedyPlayer } from './players/greedy'
export { minimaxPlayer } from './players/minimax'
export { randomPlayer } from './players/random'
export { smartGreedyPlayer } from './players/smartGreedy'
