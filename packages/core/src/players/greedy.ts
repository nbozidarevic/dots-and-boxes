import type { GameState, Move, RandomFn } from '../types'
import { getCompletingMoves } from '../game'
import { randomPlayer } from './random'
import { pickRandom } from './shared'

export function greedyPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  const completing = getCompletingMoves(state)
  if (completing.length > 0) {
    return pickRandom(completing, rng) ?? randomPlayer(state, rng)
  }
  return randomPlayer(state, rng)
}
