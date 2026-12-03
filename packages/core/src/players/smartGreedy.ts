import type { GameState, Move, RandomFn } from '../types.js'
import { countBoxSides, getAdjacentBoxes, getLegalMoves, wouldCompleteBox } from '../game.js'
import { randomPlayer } from './random.js'
import { pickRandom } from './shared.js'

export function smartGreedyPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  const legal = getLegalMoves(state)
  const completing = legal.filter((move) => wouldCompleteBox(state, move))
  if (completing.length > 0) {
    return pickRandom(completing, rng) ?? randomPlayer(state, rng)
  }
  const safe = legal.filter((move) =>
    getAdjacentBoxes(state, move).every((box) => countBoxSides(state, box.row, box.col) <= 1),
  )
  if (safe.length > 0) {
    return pickRandom(safe, rng) ?? randomPlayer(state, rng)
  }
  return randomPlayer(state, rng)
}
