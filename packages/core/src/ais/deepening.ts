import type { AI, GameState, Move, RandomFn } from '../types.js'
import { getLegalMoves } from '../game.js'
import type { AIInfo } from './index.js'
import { searchBestMove } from './search.js'
import { smartGreedyAI } from './smartGreedy.js'

export interface DeepeningOptions {
  /** Wall-clock budget per move in milliseconds. Defaults to 1000. */
  readonly timeMs?: number
  /** Deepest search regardless of remaining time. Defaults to 64. */
  readonly maxDepth?: number
  /** Node budget per depth iteration. Defaults to 1,000,000. */
  readonly maxNodes?: number
}

/**
 * Iterative deepening: searches depth 1, 2, 3, ... until the clock runs out
 * and plays the best move of the deepest completed search, so thinking time is
 * always fully used and strength scales with the budget.
 */
export function createDeepeningAI(options: DeepeningOptions = {}): AI {
  const timeMs = options.timeMs ?? 1000
  const maxDepth = options.maxDepth ?? 64
  const maxNodes = options.maxNodes ?? 1_000_000

  return (state: GameState, rng: RandomFn = Math.random): Move | null => {
    const deadline = performance.now() + timeMs
    // Past this depth the search is exhaustive, so deeper iterations repeat it.
    const deepestUseful = Math.min(maxDepth, getLegalMoves(state).length)
    let best: Move | null = null
    for (let depth = 1; depth <= deepestUseful; depth++) {
      const remaining = deadline - performance.now()
      if (remaining <= 0) {
        break
      }
      const result = searchBestMove(state, { maxDepth: depth, maxNodes, maxMs: remaining })
      if (result === null) {
        break
      }
      if (result.completed) {
        best = result.move
      } else {
        if (best === null) {
          best = result.move
        }
        break
      }
    }
    return best ?? smartGreedyAI(state, rng)
  }
}

export const deepeningAI: AI = createDeepeningAI()

export const deepeningInfo: AIInfo = {
  id: 'deepening',
  name: 'Iterative Deepening',
  description:
    'Searches depth 1, 2, 3, ... until its second runs out and plays the deepest completed result.',
  difficulty: 5,
  details:
    'Iterative Deepening runs the alpha-beta search at depth 1, then 2, then 3, until its one-second ' +
    'budget expires, and plays the best move of the deepest search that finished. Shallow searches are ' +
    'cheap, so little time is wasted, and a slow position still yields a move from the deepest level that ' +
    'completed. Strength scales directly with the time budget.',
  play: deepeningAI,
}
