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
  /** Relative strength from 1 (weakest) to 5 (strongest). */
  readonly difficulty: number
  /** Longer explanation of how the player reasons, for info dialogs. */
  readonly details: string
  readonly play: PlayerFn
}

export const players: readonly PlayerInfo[] = [
  {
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
  },
  {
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
  },
  {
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
  },
  {
    id: 'minimax',
    name: 'Minimax',
    description:
      'Analyzes box chains and searches ahead with a depth-limited minimax evaluation to decide when sacrificing boxes pays off later.',
    difficulty: 4,
    details:
      'Minimax reasons about chains: sequences of boxes where capturing one enables capturing the next. ' +
      'It detects open and closed chains, takes boxes while fresh territory remains, and resolves murky ' +
      'endgames with a depth-limited (5 ply) minimax search that scores multi-box moves at face value. ' +
      'It plays a strong positional game on larger boards but can misjudge small, tactical endgames.',
    play: minimaxPlayer,
  },
  {
    id: 'alpha-beta',
    name: 'Alpha-Beta',
    description:
      'Searches the game tree with alpha-beta pruning, a transposition table and tactical extension through forced captures; solves small endgames exactly.',
    difficulty: 5,
    details:
      'Alpha-Beta searches the game tree up to 6 quiet moves deep (box completions are searched for free, ' +
      'so forced capture sequences resolve exactly) with a 50,000-node budget. Alpha-beta pruning plus a ' +
      'transposition table cut the search down, and completing moves are tried first for early cutoffs. ' +
      'Positions past the horizon score zero, so it plays quiet moves by search order there.',
    play: alphaBetaPlayer,
  },
  {
    id: 'chain-control',
    name: 'Chain Control',
    description:
      'Searches like alpha-beta, solves small endgames exactly, and sacrifices the last two boxes of a chain whenever playouts show the sacrifice wins control.',
    difficulty: 5,
    details:
      'Chain Control plays the endgame the way theory says to. Positions with 12 or fewer lines left are ' +
      'solved exactly by game-tree search. Earlier, when a chain is down to its last two boxes, it compares ' +
      'taking them against the classic loony sacrifice — giving both boxes away so the opponent must move ' +
      'first afterwards — judging the options with 50 smart-greedy playouts each. All other moves come from ' +
      'the same search alpha-beta uses.',
    play: chainControlPlayer,
  },
  {
    id: 'mcts',
    name: 'Monte Carlo Tree Search',
    description:
      'Grows a search tree guided by win statistics, judging positions by a thousand simulated playouts rather than hand-written rules.',
    difficulty: 4,
    details:
      'MCTS grows a search tree one node per iteration (1000 per move) and selects lines with the UCT formula, ' +
      'balancing moves that simulated well against moves it has barely tried. Each simulation plays out with a ' +
      'smart-greedy policy and the final score difference flows back up the tree. Small endgames with 12 or ' +
      'fewer lines are solved exactly instead of sampled.',
    play: mctsPlayer,
  },
]

export function getPlayer(id: string): PlayerInfo | null {
  return players.find((player) => player.id === id) ?? null
}
