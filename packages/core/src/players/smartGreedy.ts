import type { GameState, Move, RandomFn } from '../types.js'
import { countBoxSides, getAdjacentBoxes, getLegalMoves, wouldCompleteBox } from '../game.js'
import type { PlayerInfo } from './index.js'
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

export const smartGreedyInfo: PlayerInfo = {
  id: 'smart-greedy',
  name: 'Smart Greedy',
  description:
    'Completes boxes when possible, otherwise avoids giving the opponent a box; falls back to random when every move hands one over.',
  difficulty: 3,
  details:
    'Smart Greedy always completes a box when it can. Otherwise it restricts itself to safe lines: ' +
    'lines whose neighboring boxes each have at most one side drawn, so the opponent cannot complete ' +
    'a box on the reply. Only when every legal line hands over a box does it fall back to a random move. ' +
    'It never looks ahead, but safe play alone beats most casual opponents.',
  play: smartGreedyPlayer,
}
