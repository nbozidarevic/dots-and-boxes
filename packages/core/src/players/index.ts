import type { PlayerFn } from '../types'
import { greedyPlayer } from './greedy'
import { minimaxPlayer } from './minimax'
import { randomPlayer } from './random'
import { smartGreedyPlayer } from './smartGreedy'

export interface PlayerInfo {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly play: PlayerFn
}

export const players: readonly PlayerInfo[] = [
  {
    id: 'random',
    name: 'Random',
    description:
      'Chooses uniformly at random from all available lines. The baseline every other player should beat.',
    play: randomPlayer,
  },
  {
    id: 'greedy',
    name: 'Greedy',
    description:
      'Always completes a box when possible, otherwise picks at random without regard for handing boxes to the opponent.',
    play: greedyPlayer,
  },
  {
    id: 'smart-greedy',
    name: 'Smart Greedy',
    description:
      'Completes boxes when possible, otherwise avoids giving the opponent a box; falls back to random when every move hands one over.',
    play: smartGreedyPlayer,
  },
  {
    id: 'minimax',
    name: 'Minimax',
    description:
      'Analyzes box chains and searches ahead with a depth-limited minimax evaluation to decide when sacrificing boxes pays off later.',
    play: minimaxPlayer,
  },
]

export function getPlayer(id: string): PlayerInfo | null {
  return players.find((player) => player.id === id) ?? null
}
