import type { GameState, Move, Player, PlayerFn, RandomFn } from '../types.js'
import { getLegalMoves, isGameOver, playMove } from '../game.js'
import { greedyPlayer } from './greedy.js'
import type { PlayerInfo } from './index.js'
import { searchBestMove } from './search.js'
import { pickRandom, shuffled } from './shared.js'
import { smartGreedyPlayer } from './smartGreedy.js'

const EXACT_ENDGAME_LINES = 12
const EXACT_BUDGET = { maxDepth: 64, maxNodes: 1_000_000 }

export type MctsPlayout = 'random' | 'greedy' | 'smart'

export interface MctsOptions {
  /** Search iterations per move. Defaults to 1000. */
  readonly iterations?: number
  /** UCT exploration constant. Defaults to sqrt(2). */
  readonly exploration?: number
  /** Playout policy. Random playouts are fast but noisy; heuristic playouts judge better. */
  readonly playout?: MctsPlayout
}

interface MctsNode {
  readonly state: GameState
  readonly untried: Move[]
  readonly children: Array<{ move: Move; node: MctsNode }>
  visits: number
  /** Sum of final score differentials for the root player. */
  total: number
}

function createNode(state: GameState, rng: RandomFn): MctsNode {
  return { state, untried: shuffled(getLegalMoves(state), rng), children: [], visits: 0, total: 0 }
}

function playoutOutcome(
  start: GameState,
  root: Player,
  rng: RandomFn,
  policy: MctsPlayout,
): number {
  let current = start
  while (!isGameOver(current)) {
    const move =
      policy === 'random'
        ? pickRandom(getLegalMoves(current), rng)
        : policy === 'greedy'
          ? greedyPlayer(current, rng)
          : smartGreedyPlayer(current, rng)
    if (move === null) {
      break
    }
    current = playMove(current, move)
  }
  return current.scores[root] - current.scores[(1 - root) as Player]
}

export function createMctsPlayer(options: MctsOptions = {}): PlayerFn {
  const iterations = options.iterations ?? 1000
  const exploration = options.exploration ?? Math.SQRT2
  const policy = options.playout ?? 'smart'

  return (state: GameState, rng: RandomFn = Math.random): Move | null => {
    const legal = getLegalMoves(state)
    if (legal.length === 0) {
      return null
    }
    // Small endgames are solved exactly; sampling shines in the midgame.
    if (legal.length <= EXACT_ENDGAME_LINES) {
      const solved = searchBestMove(state, EXACT_BUDGET)
      if (solved !== null) {
        return solved.move
      }
    }
    const rootPlayer: Player = state.currentPlayer
    const root = createNode(state, rng)

    const ucbChild = (node: MctsNode): MctsNode => {
      const sign = node.state.currentPlayer === rootPlayer ? 1 : -1
      let best = node.children[0].node
      let bestScore = -Infinity
      for (const { node: child } of node.children) {
        const score =
          child.visits === 0
            ? Infinity
            : sign * (child.total / child.visits) +
              exploration * Math.sqrt(Math.log(node.visits) / child.visits)
        if (score > bestScore) {
          bestScore = score
          best = child
        }
      }
      return best
    }

    for (let i = 0; i < iterations; i++) {
      const path: MctsNode[] = [root]
      let node = root
      while (node.untried.length === 0 && node.children.length > 0) {
        node = ucbChild(node)
        path.push(node)
      }
      let leaf = node
      if (node.untried.length > 0) {
        const move = node.untried.pop() as Move
        leaf = createNode(playMove(node.state, move), rng)
        node.children.push({ move, node: leaf })
        path.push(leaf)
      }
      const outcome = playoutOutcome(leaf.state, rootPlayer, rng, policy)
      for (const visited of path) {
        visited.visits += 1
        visited.total += outcome
      }
    }

    let best: { move: Move; node: MctsNode } | null = null
    for (const child of root.children) {
      if (best === null || child.node.visits > best.node.visits) {
        best = child
      }
    }
    return best?.move ?? null
  }
}

export const mctsPlayer: PlayerFn = createMctsPlayer()

export const mctsInfo: PlayerInfo = {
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
}
