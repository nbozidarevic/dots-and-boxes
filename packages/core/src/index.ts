export const CORE_VERSION = '0.0.0'

export type { BoxPosition, Direction, GameState, Move, Player, AI, RandomFn } from './types.js'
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
export { getAI, ais } from './ais/index.js'
export type { AIInfo } from './ais/index.js'
export { createAlphaBetaAI } from './ais/alphaBeta.js'
export type { AlphaBetaOptions } from './ais/alphaBeta.js'
export { searchBestMove, searchValue } from './ais/search.js'
export type { ScoredMove, SearchOptions } from './ais/search.js'
export { createSeededRng } from './rng.js'
export { formatBoard, parseMove } from './text.js'
export { alphaBetaAI } from './ais/alphaBeta.js'
export { chainControlAI } from './ais/chainControl.js'
export { createDeepeningAI, deepeningAI } from './ais/deepening.js'
export type { DeepeningOptions } from './ais/deepening.js'
export { createMctsAI, mctsAI } from './ais/mcts.js'
export type { MctsOptions, MctsPlayout } from './ais/mcts.js'
export { createQLearningAI, qLearningAI } from './ais/qLearning.js'
export { greedyAI } from './ais/greedy.js'
export { minimaxAI } from './ais/minimax.js'
export { randomAI } from './ais/random.js'
export { smartGreedyAI } from './ais/smartGreedy.js'
