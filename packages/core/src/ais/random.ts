import type { GameState, Move, RandomFn } from '../types.js'
import { getLegalMoves } from '../game.js'
import type { AIInfo } from './index.js'
import { pickRandom } from './shared.js'

export function randomAI(state: GameState, rng: RandomFn = Math.random): Move | null {
  return pickRandom(getLegalMoves(state), rng)
}

export const randomInfo: AIInfo = {
  id: 'random',
  name: 'Random',
  description:
    'Chooses uniformly at random from all available lines. The baseline every other AI should beat.',
  difficulty: 1,
  details:
    'Random lists every undrawn line on the board and picks one uniformly at random. ' +
    'It never completes boxes on purpose and never avoids handing them over. ' +
    'It exists as a baseline: any serious AI should beat it nearly every game.',
  play: randomAI,
}
