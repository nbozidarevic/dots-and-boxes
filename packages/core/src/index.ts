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
export { greedyPlayer } from './players/greedy'
export { minimaxPlayer } from './players/minimax'
export { randomPlayer } from './players/random'
export { smartGreedyPlayer } from './players/smartGreedy'
