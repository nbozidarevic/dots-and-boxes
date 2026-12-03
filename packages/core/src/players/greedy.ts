import type { GameState, Move, RandomFn } from '../types.js'
import { getCompletingMoves } from '../game.js'
import type { PlayerInfo } from './index.js'
import { randomPlayer } from './random.js'
import { pickRandom } from './shared.js'

export function greedyPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  const completing = getCompletingMoves(state)
  if (completing.length > 0) {
    return pickRandom(completing, rng) ?? randomPlayer(state, rng)
  }
  return randomPlayer(state, rng)
}

export const greedyInfo: PlayerInfo = {
  id: 'greedy',
  name: 'Greedy',
  description:
    'Always completes a box when possible, otherwise picks at random without regard for handing boxes to the opponent.',
  difficulty: 2,
  details:
    'Greedy scans the board for lines that complete a box and takes one at random when any exist. ' +
    'When nothing completes, it plays a uniformly random line with no regard for the consequences, ' +
    'so it routinely draws the third side of a box and hands the box to its opponent on the next move.',
  play: greedyPlayer,
}
