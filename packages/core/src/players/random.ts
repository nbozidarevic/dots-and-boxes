import type { GameState, Move, RandomFn } from '../types'
import { getLegalMoves } from '../game'
import { pickRandom } from './shared'

export function randomPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  return pickRandom(getLegalMoves(state), rng)
}
