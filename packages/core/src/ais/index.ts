import type { AI } from '../types.js'
import { alphaBetaInfo, alphaBetaAI } from './alphaBeta.js'
import { chainControlInfo, chainControlAI } from './chainControl.js'
import { deepeningInfo, deepeningAI } from './deepening.js'
import { greedyInfo, greedyAI } from './greedy.js'
import { mctsInfo, mctsAI } from './mcts.js'
import { minimaxInfo, minimaxAI } from './minimax.js'
import { qLearningInfo, qLearningAI } from './qLearning.js'
import { randomInfo, randomAI } from './random.js'
import { smartGreedyInfo, smartGreedyAI } from './smartGreedy.js'

export interface AIInfo {
  readonly id: string
  readonly name: string
  readonly description: string
  /** Relative strength from 1 (weakest) to 5 (strongest). */
  readonly difficulty: number
  /** Longer explanation of how the AI reasons, for info dialogs. */
  readonly details: string
  readonly play: AI
}

// Each entry lives next to the implementation it documents; this registry only
// collects them. Re-exported here so consumers can import metadata with play.
export {
  alphaBetaInfo,
  alphaBetaAI,
  chainControlInfo,
  chainControlAI,
  deepeningInfo,
  deepeningAI,
  greedyInfo,
  greedyAI,
  mctsInfo,
  mctsAI,
  minimaxInfo,
  minimaxAI,
  qLearningInfo,
  qLearningAI,
  randomInfo,
  randomAI,
  smartGreedyInfo,
  smartGreedyAI,
}

export const ais: readonly AIInfo[] = [
  randomInfo,
  greedyInfo,
  smartGreedyInfo,
  minimaxInfo,
  alphaBetaInfo,
  chainControlInfo,
  mctsInfo,
  deepeningInfo,
  qLearningInfo,
]

export function getAI(id: string): AIInfo | null {
  return ais.find((ai) => ai.id === id) ?? null
}
