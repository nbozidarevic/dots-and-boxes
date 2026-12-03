import type { GameState, Move, AI, RandomFn } from '../types.js'
import type { AIInfo } from './index.js'
import { searchBestMove } from './search.js'
import type { SearchOptions } from './search.js'
import { smartGreedyAI } from './smartGreedy.js'

export interface AlphaBetaOptions {
  readonly maxDepth?: number
  readonly maxNodes?: number
  readonly maxMs?: number
}

const DEFAULTS: SearchOptions = { maxDepth: 6, maxNodes: 50_000 }

export function createAlphaBetaAI(options: AlphaBetaOptions = {}): AI {
  const searchOptions: SearchOptions = {
    maxDepth: options.maxDepth ?? DEFAULTS.maxDepth,
    maxNodes: options.maxNodes ?? DEFAULTS.maxNodes,
    maxMs: options.maxMs,
  }
  return (state: GameState, rng: RandomFn = Math.random): Move | null =>
    searchBestMove(state, searchOptions)?.move ?? smartGreedyAI(state, rng)
}

export const alphaBetaAI: AI = createAlphaBetaAI()

export const alphaBetaInfo: AIInfo = {
  id: 'alpha-beta',
  name: 'Alpha-Beta',
  description:
    'Searches the game tree with alpha-beta pruning, a transposition table and tactical extension through forced captures; solves small endgames exactly.',
  difficulty: 5,
  details:
    'Alpha-Beta searches the game tree up to 6 quiet moves deep (box completions are searched for free, ' +
    'so forced capture sequences resolve exactly) with a 50,000-node budget. Alpha-beta pruning plus a ' +
    'transposition table cut the search down, and completing moves are tried first for early cutoffs. ' +
    'Positions past the horizon score zero, so it plays quiet moves by search order there.',
  play: alphaBetaAI,
}
