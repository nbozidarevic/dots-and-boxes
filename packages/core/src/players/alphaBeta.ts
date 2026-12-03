import type { GameState, Move, PlayerFn, RandomFn } from '../types.js'
import { searchBestMove } from './search.js'
import type { SearchOptions } from './search.js'
import { smartGreedyPlayer } from './smartGreedy.js'

export interface AlphaBetaOptions {
  readonly maxDepth?: number
  readonly maxNodes?: number
}

const DEFAULTS: SearchOptions = { maxDepth: 6, maxNodes: 50_000 }

export function createAlphaBetaPlayer(options: AlphaBetaOptions = {}): PlayerFn {
  const searchOptions: SearchOptions = {
    maxDepth: options.maxDepth ?? DEFAULTS.maxDepth,
    maxNodes: options.maxNodes ?? DEFAULTS.maxNodes,
  }
  return (state: GameState, rng: RandomFn = Math.random): Move | null =>
    searchBestMove(state, searchOptions)?.move ?? smartGreedyPlayer(state, rng)
}

export const alphaBetaPlayer: PlayerFn = createAlphaBetaPlayer()
