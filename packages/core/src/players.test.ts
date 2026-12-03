import { describe, expect, test } from 'vitest'
import {
  countBoxSides,
  createGame,
  deserializeState,
  getLegalMoves,
  getPlayer,
  getWinner,
  greedyPlayer,
  isGameOver,
  isLineDrawn,
  minimaxPlayer,
  playMove,
  players,
  randomPlayer,
  serializeState,
  smartGreedyPlayer,
  wouldCompleteBox,
} from './index.js'
import type { GameState, Move, PlayerFn } from './index.js'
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

describe('randomPlayer', () => {
  test('returns a legal move', () => {
    expectLegalMove(createGame(3, 3), randomPlayer(createGame(3, 3), mulberry32(1)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(1, 1), randomPlayer, randomPlayer, mulberry32(1))
    expect(isGameOver(final)).toBe(true)
    expect(randomPlayer(final)).toBeNull()
  })

  test('is deterministic for a fixed seed', () => {
    const state = createGame(3, 3)
    expect(randomPlayer(state, mulberry32(7))).toEqual(randomPlayer(state, mulberry32(7)))
  })
})

describe('greedyPlayer', () => {
  test('completes a box when it can', () => {
    const state = threeSidedPosition()
    const move = expectLegalMove(state, greedyPlayer(state, mulberry32(2)))
    expect(wouldCompleteBox(state, move)).toBe(true)
    expect(move).toEqual({ row: 0, col: 1, direction: 'left' })
  })

  test('picks a legal move when nothing completes', () => {
    const state = createGame(3, 3)
    expectLegalMove(state, greedyPlayer(state, mulberry32(3)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), greedyPlayer, randomPlayer, mulberry32(4))
    expect(greedyPlayer(final)).toBeNull()
  })
})

describe('smartGreedyPlayer', () => {
  test('completes a box when it can', () => {
    const state = threeSidedPosition()
    const move = expectLegalMove(state, smartGreedyPlayer(state, mulberry32(5)))
    expect(wouldCompleteBox(state, move)).toBe(true)
  })

  test('never hands over a box while a safe move exists', () => {
    const state = safeChoicePosition()
    for (let seed = 1; seed <= 20; seed++) {
      const move = expectLegalMove(state, smartGreedyPlayer(state, mulberry32(seed)))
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
    expectLegalMove(state, smartGreedyPlayer(state, mulberry32(6)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), smartGreedyPlayer, greedyPlayer, mulberry32(7))
    expect(smartGreedyPlayer(final)).toBeNull()
  })
})

describe('minimaxPlayer', () => {
  test('returns a legal move on a fresh board', () => {
    for (const [rows, cols] of [
      [2, 2],
      [3, 3],
    ]) {
      const state = createGame(rows, cols)
      expectLegalMove(state, minimaxPlayer(state, mulberry32(8)))
    }
  })

  test('completes an obvious box', () => {
    let state = createGame(3, 3)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    const move = expectLegalMove(state, minimaxPlayer(state, mulberry32(9)))
    expect(wouldCompleteBox(state, move)).toBe(true)
  })

  test('is deterministic for a fixed seed', () => {
    const state = createGame(3, 3)
    expect(minimaxPlayer(state, mulberry32(10))).toEqual(minimaxPlayer(state, mulberry32(10)))
  })

  test('finishes a full game', () => {
    const final = playFullGame(createGame(2, 2), minimaxPlayer, randomPlayer, mulberry32(11))
    expect(isGameOver(final)).toBe(true)
    expect(final.scores[0] + final.scores[1]).toBe(4)
    expect(minimaxPlayer(final)).toBeNull()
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
    expect(minimaxPlayer(state, () => 0)).toEqual({ row: 1, col: 2, direction: 'left' })
  })
})

describe('player registry', () => {
  test('exposes seven documented players', () => {
    expect(players.map((player) => player.id)).toEqual([
      'random',
      'greedy',
      'smart-greedy',
      'minimax',
      'alpha-beta',
      'chain-control',
      'mcts',
    ])
    for (const player of players) {
      expect(player.name.length).toBeGreaterThan(0)
      expect(player.description.length).toBeGreaterThan(0)
      expect(Number.isInteger(player.difficulty)).toBe(true)
      expect(player.difficulty).toBeGreaterThanOrEqual(1)
      expect(player.difficulty).toBeLessThanOrEqual(5)
      expect(player.details.length).toBeGreaterThan(player.description.length)
    }
    expect(players.map((player) => player.difficulty)).toEqual([1, 2, 3, 4, 5, 5, 4])
  })

  test('looks players up by id', () => {
    for (const player of players) {
      expect(getPlayer(player.id)).toBe(player)
    }
    expect(getPlayer('human')).toBeNull()
    expect(getPlayer('')).toBeNull()
  })

  test('every registered player returns legal moves or null only at game end', () => {
    const state = createGame(2, 2)
    for (const player of players) {
      expectLegalMove(state, player.play(state, mulberry32(12)))
    }
    const final = playFullGame(state, randomPlayer, randomPlayer, mulberry32(13))
    for (const player of players) {
      expect(player.play(final)).toBeNull()
    }
  })
})

describe('full-game invariants', () => {
  const matchups: Array<[string, PlayerFn, PlayerFn]> = [
    ['random vs random', randomPlayer, randomPlayer],
    ['greedy vs random', greedyPlayer, randomPlayer],
    ['smart-greedy vs greedy', smartGreedyPlayer, greedyPlayer],
    ['smart-greedy vs smart-greedy', smartGreedyPlayer, smartGreedyPlayer],
    ['minimax vs random', minimaxPlayer, randomPlayer],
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
    const final = playFullGame(createGame(2, 2), minimaxPlayer, minimaxPlayer, mulberry32(14))
    expect(final.scores[0] + final.scores[1]).toBe(4)
  })

  test('rectangular boards complete under mixed play', () => {
    const final = playFullGame(createGame(2, 4), smartGreedyPlayer, randomPlayer, mulberry32(15))
    expect(final.scores[0] + final.scores[1]).toBe(8)
    expect(final.moves).toHaveLength(totalLines(2, 4))
  })
})
