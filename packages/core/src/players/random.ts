import type { GameState, Move, RandomFn } from '../types.js'
import { getLegalMoves } from '../game.js'
import type { PlayerInfo } from './index.js'
import { pickRandom } from './shared.js'

export function randomPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  return pickRandom(getLegalMoves(state), rng)
}

export const randomInfo: PlayerInfo = {
  id: 'random',
  name: 'Random',
  description:
    'Chooses uniformly at random from all available lines. The baseline every other player should beat.',
  difficulty: 1,
  details:
    'Random lists every undrawn line on the board and picks one uniformly at random. ' +
    'It never completes boxes on purpose and never avoids handing them over. ' +
    'It exists as a baseline: any serious player should beat it nearly every game.',
  play: randomPlayer,
}
