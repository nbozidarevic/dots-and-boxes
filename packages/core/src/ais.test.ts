import { describe, expect, test } from 'vitest'
import {
  countBoxSides,
  createGame,
  deserializeState,
  getLegalMoves,
  getAI,
  getWinner,
  greedyAI,
  isGameOver,
  isLineDrawn,
  minimaxAI,
  playMove,
  ais,
  randomAI,
  serializeState,
  smartGreedyAI,
  wouldCompleteBox,
} from './index.js'
import type { GameState, Move, AI } from './index.js'
import { mulberry32, playFullGame, totalLines } from './testUtils.js'

/** A 2x2 position where box (0, 0) has three sides and nothing else is drawn. */
function threeSidedPosition(): GameState {
  let state = createGame(2, 2)
  state = playMove(state, { row: 0, col: 0, direction: 'up' })
  state = playMove(state, { row: 0, col: 0, direction: 'left' })
  state = playMove(state, { row: 1, col: 0, direction: 'up' })
  return state
}

/** A 3x3 position with no completing moves but plenty of safe ones. */
function safeChoicePosition(): GameState {
  let state = createGame(3, 3)
  state = playMove(state, { row: 1, col: 1, direction: 'up' })
  state = playMove(state, { row: 1, col: 1, direction: 'left' })
  return state
}

function expectLegalMove(state: GameState, move: Move | null): Move {
  expect(move).not.toBeNull()
  const decided = move as Move
  expect(isLineDrawn(state, decided)).toBe(false)
  expect(getLegalMoves(state)).toContainEqual(decided)
  return decided
}

describe('randomAI', () => {
  test('returns a legal move', () => {
    expectLegalMove(createGame(3, 3), randomAI(createGame(3, 3), mulberry32(1)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(1, 1), randomAI, randomAI, mulberry32(1))
    expect(isGameOver(final)).toBe(true)
    expect(randomAI(final)).toBeNull()
  })

  test('is deterministic for a fixed seed', () => {
    const state = createGame(3, 3)
    expect(randomAI(state, mulberry32(7))).toEqual(randomAI(state, mulberry32(7)))
  })
})

describe('greedyAI', () => {
  test('completes a box when it can', () => {
    const state = threeSidedPosition()
    const move = expectLegalMove(state, greedyAI(state, mulberry32(2)))
    expect(wouldCompleteBox(state, move)).toBe(true)
    expect(move).toEqual({ row: 0, col: 1, direction: 'left' })
  })

  test('picks a legal move when nothing completes', () => {
    const state = createGame(3, 3)
    expectLegalMove(state, greedyAI(state, mulberry32(3)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), greedyAI, randomAI, mulberry32(4))
    expect(greedyAI(final)).toBeNull()
  })
})

describe('smartGreedyAI', () => {
  test('completes a box when it can', () => {
    const state = threeSidedPosition()
    const move = expectLegalMove(state, smartGreedyAI(state, mulberry32(5)))
    expect(wouldCompleteBox(state, move)).toBe(true)
  })

  test('never hands over a box while a safe move exists', () => {
    const state = safeChoicePosition()
    for (let seed = 1; seed <= 20; seed++) {
      const move = expectLegalMove(state, smartGreedyAI(state, mulberry32(seed)))
      const next = playMove(state, move)
      for (let row = 0; row < next.rows; row++) {
        for (let col = 0; col < next.cols; col++) {
          expect(countBoxSides(next, row, col)).toBeLessThanOrEqual(2)
        }
      }
    }
  })

  test('falls back to a legal move when every move hands over a box', () => {
    let state = createGame(1, 1)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    expectLegalMove(state, smartGreedyAI(state, mulberry32(6)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), smartGreedyAI, greedyAI, mulberry32(7))
    expect(smartGreedyAI(final)).toBeNull()
  })
})

describe('minimaxAI', () => {
  test('returns a legal move on a fresh board', () => {
    for (const [rows, cols] of [
      [2, 2],
      [3, 3],
    ]) {
      const state = createGame(rows, cols)
      expectLegalMove(state, minimaxAI(state, mulberry32(8)))
    }
  })

  test('completes an obvious box', () => {
    let state = createGame(3, 3)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    const move = expectLegalMove(state, minimaxAI(state, mulberry32(9)))
    expect(wouldCompleteBox(state, move)).toBe(true)
  })

  test('is deterministic for a fixed seed', () => {
    const state = createGame(3, 3)
    expect(minimaxAI(state, mulberry32(10))).toEqual(minimaxAI(state, mulberry32(10)))
  })

  test('finishes a full game', () => {
    const final = playFullGame(createGame(2, 2), minimaxAI, randomAI, mulberry32(11))
    expect(isGameOver(final)).toBe(true)
    expect(final.scores[0] + final.scores[1]).toBe(4)
    expect(minimaxAI(final)).toBeNull()
  })

  test('values multi-box moves at face value in the endgame search', () => {
    // Found by differentially scanning pre/post-fix builds: the old search scored
    // every completing move as +1 even when it completed two boxes, and chose
    // {2, 0, up} here. Exact solving shows both moves optimal, but correct
    // counting wins the 3x3 head-to-head 27-13.
    const prefix: Move[] = [
      { row: 2, col: 1, direction: 'left' },
      { row: 0, col: 1, direction: 'left' },
      { row: 2, col: 1, direction: 'up' },
      { row: 0, col: 2, direction: 'left' },
      { row: 1, col: 2, direction: 'up' },
      { row: 2, col: 0, direction: 'left' },
      { row: 3, col: 0, direction: 'up' },
      { row: 3, col: 2, direction: 'up' },
      { row: 1, col: 1, direction: 'up' },
      { row: 1, col: 0, direction: 'up' },
      { row: 3, col: 1, direction: 'up' },
      { row: 2, col: 2, direction: 'up' },
      { row: 1, col: 0, direction: 'left' },
      { row: 2, col: 3, direction: 'left' },
      { row: 1, col: 1, direction: 'left' },
      { row: 0, col: 1, direction: 'up' },
    ]
    let state = createGame(3, 3)
    for (const move of prefix) {
      state = playMove(state, move)
    }
    expect(minimaxAI(state, () => 0)).toEqual({ row: 1, col: 2, direction: 'left' })
  })
})

describe('AI registry', () => {
  test('exposes nine documented AIs', () => {
    expect(ais.map((ai) => ai.id)).toEqual([
      'random',
      'greedy',
      'smart-greedy',
      'minimax',
      'alpha-beta',
      'chain-control',
      'mcts',
      'deepening',
      'q-learning',
    ])
    for (const ai of ais) {
      expect(ai.name.length).toBeGreaterThan(0)
      expect(ai.description.length).toBeGreaterThan(0)
      expect(Number.isInteger(ai.difficulty)).toBe(true)
      expect(ai.difficulty).toBeGreaterThanOrEqual(1)
      expect(ai.difficulty).toBeLessThanOrEqual(5)
      expect(ai.details.length).toBeGreaterThan(ai.description.length)
    }
    expect(ais.map((ai) => ai.difficulty)).toEqual([1, 2, 3, 4, 5, 5, 4, 5, 3])
  })

  test('looks ais up by id', () => {
    for (const ai of ais) {
      expect(getAI(ai.id)).toBe(ai)
    }
    expect(getAI('human')).toBeNull()
    expect(getAI('')).toBeNull()
  })

  test('every registered AI returns legal moves or null only at game end', () => {
    const state = createGame(2, 2)
    for (const ai of ais) {
      expectLegalMove(state, ai.play(state, mulberry32(12)))
    }
    const final = playFullGame(state, randomAI, randomAI, mulberry32(13))
    for (const ai of ais) {
      expect(ai.play(final)).toBeNull()
    }
  })
})

describe('full-game invariants', () => {
  const matchups: Array<[string, AI, AI]> = [
    ['random vs random', randomAI, randomAI],
    ['greedy vs random', greedyAI, randomAI],
    ['smart-greedy vs greedy', smartGreedyAI, greedyAI],
    ['smart-greedy vs smart-greedy', smartGreedyAI, smartGreedyAI],
    ['minimax vs random', minimaxAI, randomAI],
  ]

  test.each(matchups)('%s completes legally on 3x3', (_name, playerA, playerB) => {
    const rng = mulberry32(100 + playerA.length + playerB.length)
    let state = createGame(3, 3)
    while (!isGameOver(state)) {
      const move = (state.currentPlayer === 0 ? playerA : playerB)(state, rng)
      state = playMove(state, expectLegalMove(state, move))
      expect(state.scores[0] + state.scores[1]).toBeLessThanOrEqual(9)
    }
    expect(state.moves).toHaveLength(totalLines(3, 3))
    expect(state.scores[0] + state.scores[1]).toBe(9)
    expect(deserializeState(serializeState(state))).toEqual(state)
    expect(getWinner(state)).toBe(
      state.scores[0] === state.scores[1] ? 'tie' : state.scores[0] > state.scores[1] ? 0 : 1,
    )
  })

  test('minimax vs minimax completes a 2x2 game', () => {
    const final = playFullGame(createGame(2, 2), minimaxAI, minimaxAI, mulberry32(14))
    expect(final.scores[0] + final.scores[1]).toBe(4)
  })

  test('rectangular boards complete under mixed play', () => {
    const final = playFullGame(createGame(2, 4), smartGreedyAI, randomAI, mulberry32(15))
    expect(final.scores[0] + final.scores[1]).toBe(8)
    expect(final.moves).toHaveLength(totalLines(2, 4))
  })
})
