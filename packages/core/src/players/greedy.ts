import type { GameState, Move, RandomFn } from '../types.js'
import { getCompletingMoves } from '../game.js'
import { randomPlayer } from './random.js'
import { pickRandom } from './shared.js'

export function greedyPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  const completing = getCompletingMoves(state)
  if (completing.length > 0) {
    return pickRandom(completing, rng) ?? randomPlayer(state, rng)
  }
  return randomPlayer(state, rng)
}
