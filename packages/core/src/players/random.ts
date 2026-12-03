import type { GameState, Move, RandomFn } from '../types.js'
import { getLegalMoves } from '../game.js'
import { pickRandom } from './shared.js'

export function randomPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  return pickRandom(getLegalMoves(state), rng)
}
