import type { AI, GameState, Move, RandomFn } from '../types.js'
import { countBoxSides, getLegalMoves, playMove } from '../game.js'
import type { AIInfo } from './index.js'
import { pickRandom } from './shared.js'
import { Q_WEIGHTS } from './qWeights.js'

function takeableCount(state: GameState): number {
  let takeable = 0
  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      if (countBoxSides(state, row, col) === 3) {
        takeable += 1
      }
    }
  }
  return takeable
}

/**
 * Linear features of playing `move` in `state`: bias, boxes completed now, and
 * takeable boxes handed to the opponent (newly takeable boxes, counted only
 * when the turn passes). Q-learning learns how much each is worth.
 */
export function featuresForMove(state: GameState, move: Move): readonly number[] {
  const next = playMove(state, move)
  const completed = next.scores[state.currentPlayer] - state.scores[state.currentPlayer]
  const handed = completed === 0 ? takeableCount(next) - takeableCount(state) : 0
  return [1, completed, handed]
}

export function qValue(weights: readonly number[], features: readonly number[]): number {
  let total = 0
  for (let i = 0; i < weights.length; i++) {
    total += weights[i] * features[i]
  }
  return total
}

export function createQLearningAI(weights: readonly number[] = Q_WEIGHTS): AI {
  return (state: GameState, rng: RandomFn = Math.random): Move | null => {
    const legal = getLegalMoves(state)
    if (legal.length === 0) {
      return null
    }
    let best: Move[] = []
    let bestValue = -Infinity
    for (const move of legal) {
      const value = qValue(weights, featuresForMove(state, move))
      if (value > bestValue) {
        bestValue = value
        best = [move]
      } else if (value === bestValue) {
        best.push(move)
      }
    }
    return pickRandom(best, rng)
  }
}

export const qLearningAI: AI = createQLearningAI()

export const qLearningInfo: AIInfo = {
  id: 'q-learning',
  name: 'Q-Learning',
  description:
    'Values each line with learned weights over board features; trained offline by self-play.',
  difficulty: 3,
  details:
    'Q-Learning scores every legal line as a weighted sum of three features: boxes completed now, ' +
    'takeable boxes handed to the opponent, and a bias term. The weights ' +
    'come from offline Monte Carlo training — tens of thousands of self-play and sparring games where ' +
    'each move nudges the weights toward the final score difference. Play is greedy in the learned ' +
    'values with random tie-breaking, so it needs no search at all.',
  play: qLearningAI,
}
