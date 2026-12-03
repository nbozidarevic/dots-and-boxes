import type { PlayerFn } from '../types.js'
import { alphaBetaPlayer } from './alphaBeta.js'
import { chainControlPlayer } from './chainControl.js'
import { greedyPlayer } from './greedy.js'
import { mctsPlayer } from './mcts.js'
import { minimaxPlayer } from './minimax.js'
import { randomPlayer } from './random.js'
import { smartGreedyPlayer } from './smartGreedy.js'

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
  {
    id: 'alpha-beta',
    name: 'Alpha-Beta',
    description:
      'Searches the game tree with alpha-beta pruning, a transposition table and tactical extension through forced captures; solves small endgames exactly.',
    play: alphaBetaPlayer,
  },
  {
    id: 'chain-control',
    name: 'Chain Control',
    description:
      'Searches like alpha-beta, solves small endgames exactly, and sacrifices the last two boxes of a chain whenever playouts show the sacrifice wins control.',
    play: chainControlPlayer,
  },
  {
    id: 'mcts',
    name: 'Monte Carlo Tree Search',
    description:
      'Grows a search tree guided by win statistics, judging positions by thousands of simulated random playouts rather than hand-written rules.',
    play: mctsPlayer,
  },
]

export function getPlayer(id: string): PlayerInfo | null {
  return players.find((player) => player.id === id) ?? null
}
