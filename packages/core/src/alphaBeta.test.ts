import { describe, expect, test } from 'vitest'
import {
  alphaBetaAI,
  createAlphaBetaAI,
  createGame,
  getLegalMoves,
  isGameOver,
  isLineDrawn,
  playMove,
  searchBestMove,
  searchValue,
} from './index.js'
import type { GameState, Move } from './index.js'
import { mulberry32, playFullGame } from './testUtils.js'

const EXACT = { maxDepth: 64, maxNodes: 2_000_000 }

function expectLegalMove(state: GameState, move: Move | null): Move {
  expect(move).not.toBeNull()
  const decided = move as Move
  expect(isLineDrawn(state, decided)).toBe(false)
  expect(getLegalMoves(state)).toContainEqual(decided)
  return decided
}

describe('searchValue', () => {
  test('solves a 1x1 game: the first player loses the only box', () => {
    expect(searchValue(createGame(1, 1), EXACT)).toBe(-1)
  })

  test('solves a fresh 2x2 game (verified against an independent exact solver)', () => {
    expect(searchValue(createGame(2, 2), EXACT)).toBe(2)
  })

  test('values a finished game at zero', () => {
    const final = playFullGame(createGame(1, 1), alphaBetaAI, alphaBetaAI, mulberry32(1))
    expect(isGameOver(final)).toBe(true)
    expect(searchValue(final, EXACT)).toBe(0)
  })

  test('searchBestMove agrees with searchValue', () => {
    const state = createGame(2, 2)
    const result = searchBestMove(state, EXACT)
    expect(result).not.toBeNull()
    expect((result as { value: number }).value).toBe(searchValue(state, EXACT))
    expectLegalMove(state, (result as { move: Move }).move)
  })

  test('a depth-zero horizon scores quiet positions at zero', () => {
    expect(searchValue(createGame(3, 3), { maxDepth: 0, maxNodes: 100_000 })).toBe(0)
  })

  test('reports completion when the budget never binds', () => {
    const result = searchBestMove(createGame(2, 2), EXACT)
    expect(result).not.toBeNull()
    expect((result as { completed: boolean }).completed).toBe(true)
  })

  test('a zero node budget returns null', () => {
    expect(searchBestMove(createGame(3, 3), { maxDepth: 6, maxNodes: 0 })).toBeNull()
  })

  test('an expired time budget never reports completion', () => {
    const result = searchBestMove(createGame(3, 3), {
      maxDepth: 6,
      maxNodes: 1_000_000,
      maxMs: 0,
    })
    expect(result === null || result.completed === false).toBe(true)
  })
})

describe('alphaBetaAI', () => {
  test('plays optimally on a fresh 2x2 board with exact settings', () => {
    const exact = createAlphaBetaAI({ maxDepth: 64, maxNodes: 2_000_000 })
    const state = createGame(2, 2)
    const move = expectLegalMove(state, exact(state))
    const next = playMove(state, move)
    const gained = next.scores[0] - state.scores[0]
    const rest = next.currentPlayer === 0 ? searchValue(next, EXACT) : -searchValue(next, EXACT)
    expect(gained + rest).toBe(2)
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), alphaBetaAI, alphaBetaAI, mulberry32(2))
    expect(isGameOver(final)).toBe(true)
    expect(final.scores[0] + final.scores[1]).toBe(4)
    expect(alphaBetaAI(final)).toBeNull()
  })

  test('is deterministic', () => {
    const state = createGame(3, 3)
    expect(alphaBetaAI(state, mulberry32(3))).toEqual(alphaBetaAI(state, mulberry32(3)))
  })

  test('still moves when the node budget is exhausted immediately', () => {
    const tiny = createAlphaBetaAI({ maxDepth: 10, maxNodes: 1 })
    expectLegalMove(createGame(3, 3), tiny(createGame(3, 3)))
  })

  test('takes an obvious box', () => {
    let state = createGame(3, 3)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    expect(alphaBetaAI(state)).toEqual({ row: 0, col: 1, direction: 'left' })
  })
})
