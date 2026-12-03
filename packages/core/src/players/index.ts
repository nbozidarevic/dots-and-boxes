import type { PlayerFn } from '../types.js'
import { alphaBetaInfo, alphaBetaPlayer } from './alphaBeta.js'
import { chainControlInfo, chainControlPlayer } from './chainControl.js'
import { greedyInfo, greedyPlayer } from './greedy.js'
import { mctsInfo, mctsPlayer } from './mcts.js'
import { minimaxInfo, minimaxPlayer } from './minimax.js'
import { randomInfo, randomPlayer } from './random.js'
import { smartGreedyInfo, smartGreedyPlayer } from './smartGreedy.js'

export interface PlayerInfo {
  readonly id: string
  readonly name: string
  readonly description: string
  /** Relative strength from 1 (weakest) to 5 (strongest). */
  readonly difficulty: number
  /** Longer explanation of how the player reasons, for info dialogs. */
  readonly details: string
  readonly play: PlayerFn
}

// Each entry lives next to the implementation it documents; this registry only
// collects them. Re-exported here so consumers can import metadata with play.
export {
  alphaBetaInfo,
  alphaBetaPlayer,
  chainControlInfo,
  chainControlPlayer,
  greedyInfo,
  greedyPlayer,
  mctsInfo,
  mctsPlayer,
  minimaxInfo,
  minimaxPlayer,
  randomInfo,
  randomPlayer,
  smartGreedyInfo,
  smartGreedyPlayer,
}

export const players: readonly PlayerInfo[] = [
  randomInfo,
  greedyInfo,
  smartGreedyInfo,
  minimaxInfo,
  alphaBetaInfo,
  chainControlInfo,
  mctsInfo,
]

export function getPlayer(id: string): PlayerInfo | null {
  return players.find((player) => player.id === id) ?? null
}
