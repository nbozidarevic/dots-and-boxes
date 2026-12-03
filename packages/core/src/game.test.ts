import { describe, expect, test } from 'vitest'
import {
  InvalidMoveError,
  countBoxSides,
  createGame,
  deserializeState,
  getAdjacentBoxes,
  getBoxOwner,
  getCompletingMoves,
  getLegalMoves,
  getWinner,
  isGameOver,
  isLineDrawn,
  playMove,
  randomPlayer,
  serializeState,
  wouldCompleteBox,
} from './index.js'
import type { GameState, Move } from './index.js'
import { mulberry32, playFullGame, totalLines } from './testUtils.js'

describe('createGame', () => {
  test('initializes an empty game', () => {
    const state = createGame(3, 2)
    expect(state.rows).toBe(3)
    expect(state.cols).toBe(2)
    expect(state.currentPlayer).toBe(0)
    expect(state.scores).toEqual([0, 0])
    expect(state.moves).toEqual([])
    expect(getLegalMoves(state)).toHaveLength(totalLines(3, 2))
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        expect(countBoxSides(state, row, col)).toBe(0)
        expect(getBoxOwner(state, row, col)).toBeNull()
      }
    }
  })

  test.each([
    [0, 3],
    [3, 0],
    [-1, 2],
    [2, -2],
    [1.5, 2],
    [2, NaN],
  ])('rejects invalid board size (%s x %s)', (rows, cols) => {
    expect(() => createGame(rows, cols)).toThrowError(RangeError)
  })
})

describe('getLegalMoves', () => {
  test.each([
    [1, 1, 4],
    [1, 2, 7],
    [2, 3, 17],
    [3, 3, 24],
  ])('%dx%d board has %d lines', (rows, cols, expected) => {
    const moves = getLegalMoves(createGame(rows, cols))
    expect(moves).toHaveLength(expected)
    for (const move of moves) {
      expect(move.direction === 'up' || move.direction === 'left').toBe(true)
    }
  })

  test('shrinks by one line per move and empties at game end', () => {
    let state = createGame(2, 2)
    const total = totalLines(2, 2)
    expect(getLegalMoves(state)).toHaveLength(total)
    const rng = mulberry32(1)
    for (let i = 1; i <= total; i++) {
      const move = randomPlayer(state, rng)
      if (move === null) {
        throw new Error('Expected a move')
      }
      state = playMove(state, move)
      expect(getLegalMoves(state)).toHaveLength(total - i)
    }
    expect(isGameOver(state)).toBe(true)
  })
})

describe('move normalization', () => {
  test('addresses every line from all four sides', () => {
    const state = createGame(2, 2)
    // Interior shared lines.
    expect(playMove(state, { row: 0, col: 0, direction: 'down' }).moves[0]).toEqual({
      row: 1,
      col: 0,
      direction: 'up',
    })
    expect(playMove(state, { row: 1, col: 0, direction: 'right' }).moves[0]).toEqual({
      row: 1,
      col: 1,
      direction: 'left',
    })
    // Border lines keep their canonical spelling.
    expect(playMove(state, { row: 2, col: 1, direction: 'up' }).moves[0]).toEqual({
      row: 2,
      col: 1,
      direction: 'up',
    })
    expect(playMove(state, { row: 0, col: 2, direction: 'left' }).moves[0]).toEqual({
      row: 0,
      col: 2,
      direction: 'left',
    })
  })

  test('alternate spellings of a drawn line are drawn too', () => {
    let state = playMove(createGame(2, 2), { row: 0, col: 0, direction: 'down' })
    expect(isLineDrawn(state, { row: 1, col: 0, direction: 'up' })).toBe(true)
    state = playMove(state, { row: 1, col: 1, direction: 'left' })
    expect(isLineDrawn(state, { row: 1, col: 0, direction: 'right' })).toBe(true)
  })

  test.each([
    [{ row: -1, col: 0, direction: 'up' }],
    [{ row: 0, col: -1, direction: 'left' }],
    [{ row: 3, col: 0, direction: 'up' }],
    [{ row: 0, col: 3, direction: 'left' }],
    [{ row: 2, col: 0, direction: 'down' }],
    [{ row: 0, col: 2, direction: 'right' }],
    [{ row: 0.5, col: 0, direction: 'up' }],
    [{ row: 0, col: 0, direction: 'diagonal' }],
  ])('rejects out-of-range move %j', (move) => {
    expect(() => playMove(createGame(2, 2), move as Move)).toThrowError(InvalidMoveError)
  })

  test('rejects re-drawing a line under either spelling', () => {
    let state = playMove(createGame(2, 2), { row: 0, col: 0, direction: 'up' })
    expect(() => playMove(state, { row: 0, col: 0, direction: 'up' })).toThrowError(
      InvalidMoveError,
    )
    state = playMove(createGame(2, 2), { row: 0, col: 0, direction: 'right' })
    expect(() => playMove(state, { row: 0, col: 1, direction: 'left' })).toThrowError(
      InvalidMoveError,
    )
  })

  test('InvalidMoveError carries its name', () => {
    const error = new InvalidMoveError('test')
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('InvalidMoveError')
  })
})

describe('claiming boxes and turns', () => {
  test('a full 1x1 game awards the box to the second player', () => {
    let state = createGame(1, 1)
    const turns: number[] = []
    for (const move of [
      { row: 0, col: 0, direction: 'up' },
      { row: 0, col: 0, direction: 'left' },
      { row: 0, col: 1, direction: 'left' },
      { row: 1, col: 0, direction: 'up' },
    ] as Move[]) {
      turns.push(state.currentPlayer)
      state = playMove(state, move)
    }
    expect(turns).toEqual([0, 1, 0, 1])
    expect(state.scores).toEqual([0, 1])
    expect(state.currentPlayer).toBe(1)
    expect(getBoxOwner(state, 0, 0)).toBe(1)
    expect(isGameOver(state)).toBe(true)
    expect(getWinner(state)).toBe(1)
  })

  test('one line can complete two boxes and keeps the turn', () => {
    const setup: Move[] = [
      { row: 0, col: 0, direction: 'up' },
      { row: 1, col: 0, direction: 'up' },
      { row: 0, col: 0, direction: 'left' },
      { row: 0, col: 1, direction: 'up' },
      { row: 1, col: 1, direction: 'up' },
      { row: 0, col: 2, direction: 'left' },
    ]
    let state = createGame(1, 2)
    for (const move of setup) {
      state = playMove(state, move)
    }
    expect(state.scores).toEqual([0, 0])
    expect(state.currentPlayer).toBe(0)
    state = playMove(state, { row: 0, col: 1, direction: 'left' })
    expect(state.scores).toEqual([2, 0])
    expect(getBoxOwner(state, 0, 0)).toBe(0)
    expect(getBoxOwner(state, 0, 1)).toBe(0)
    expect(state.currentPlayer).toBe(0)
    expect(isGameOver(state)).toBe(true)
    expect(getWinner(state)).toBe(0)
  })

  test('non-completing moves alternate the turn', () => {
    let state = createGame(3, 3)
    expect(state.currentPlayer).toBe(0)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    expect(state.currentPlayer).toBe(1)
    state = playMove(state, { row: 0, col: 1, direction: 'up' })
    expect(state.currentPlayer).toBe(0)
  })

  test('claiming a box keeps the turn for chained completions', () => {
    let state = createGame(1, 2)
    // Completing the shared middle line is covered above; here the first player
    // completes one box and immediately gets to move again.
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 1, direction: 'up' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    state = playMove(state, { row: 1, col: 1, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    // Player 1 to move completes the left box via the shared line.
    expect(state.currentPlayer).toBe(1)
    state = playMove(state, { row: 0, col: 1, direction: 'left' })
    expect(state.scores).toEqual([0, 1])
    expect(state.currentPlayer).toBe(1)
  })

  test('playMove never mutates its input', () => {
    const before = createGame(2, 2)
    const snapshot = {
      horizontal: Array.from(before.horizontalLines),
      vertical: Array.from(before.verticalLines),
      owners: Array.from(before.boxOwners),
      scores: [...before.scores],
      moves: [...before.moves],
    }
    playMove(before, { row: 0, col: 0, direction: 'up' })
    expect(Array.from(before.horizontalLines)).toEqual(snapshot.horizontal)
    expect(Array.from(before.verticalLines)).toEqual(snapshot.vertical)
    expect(Array.from(before.boxOwners)).toEqual(snapshot.owners)
    expect([...before.scores]).toEqual(snapshot.scores)
    expect([...before.moves]).toEqual(snapshot.moves)
  })

  test('scores always add up to at most the box count, exactly at the end', () => {
    for (const [rows, cols] of [
      [1, 1],
      [1, 2],
      [2, 2],
      [3, 3],
      [2, 5],
    ]) {
      const rng = mulberry32(rows * 31 + cols)
      let state = createGame(rows, cols)
      while (!isGameOver(state)) {
        const move = randomPlayer(state, rng)
        if (move === null) {
          throw new Error('Expected a move')
        }
        state = playMove(state, move)
        const sum = state.scores[0] + state.scores[1]
        expect(sum).toBeLessThanOrEqual(rows * cols)
      }
      expect(state.scores[0] + state.scores[1]).toBe(rows * cols)
    }
  })
})

describe('board queries', () => {
  test('isLineDrawn tracks drawn lines', () => {
    let state = createGame(2, 2)
    const move: Move = { row: 1, col: 1, direction: 'left' }
    expect(isLineDrawn(state, move)).toBe(false)
    state = playMove(state, move)
    expect(isLineDrawn(state, move)).toBe(true)
  })

  test('countBoxSides counts drawn sides', () => {
    let state = createGame(2, 2)
    expect(countBoxSides(state, 1, 1)).toBe(0)
    state = playMove(state, { row: 1, col: 1, direction: 'up' })
    state = playMove(state, { row: 1, col: 1, direction: 'left' })
    expect(countBoxSides(state, 1, 1)).toBe(2)
    expect(countBoxSides(state, 0, 0)).toBe(0)
  })

  test('box queries reject out-of-range boxes', () => {
    const state = createGame(2, 2)
    expect(() => countBoxSides(state, 2, 0)).toThrowError(RangeError)
    expect(() => countBoxSides(state, 0, -1)).toThrowError(RangeError)
    expect(() => getBoxOwner(state, 2, 2)).toThrowError(RangeError)
  })

  test('getAdjacentBoxes finds one or two neighbours', () => {
    const state = createGame(3, 3)
    expect(getAdjacentBoxes(state, { row: 1, col: 1, direction: 'up' })).toEqual([
      { row: 0, col: 1 },
      { row: 1, col: 1 },
    ])
    expect(getAdjacentBoxes(state, { row: 0, col: 1, direction: 'up' })).toEqual([
      { row: 0, col: 1 },
    ])
    expect(getAdjacentBoxes(state, { row: 3, col: 1, direction: 'up' })).toEqual([
      { row: 2, col: 1 },
    ])
    expect(getAdjacentBoxes(state, { row: 1, col: 1, direction: 'left' })).toEqual([
      { row: 1, col: 0 },
      { row: 1, col: 1 },
    ])
    expect(getAdjacentBoxes(state, { row: 1, col: 0, direction: 'left' })).toEqual([
      { row: 1, col: 0 },
    ])
    expect(getAdjacentBoxes(state, { row: 1, col: 3, direction: 'left' })).toEqual([
      { row: 1, col: 2 },
    ])
  })

  test('completing-move helpers spot three-sided boxes', () => {
    let state = createGame(2, 2)
    expect(getCompletingMoves(state)).toEqual([])
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    const finisher: Move = { row: 0, col: 1, direction: 'left' }
    expect(wouldCompleteBox(state, finisher)).toBe(true)
    expect(wouldCompleteBox(state, { row: 2, col: 1, direction: 'up' })).toBe(false)
    expect(getCompletingMoves(state)).toEqual([finisher])
  })
})

describe('game end and winner', () => {
  test('fresh games are ongoing with no winner', () => {
    const state = createGame(2, 2)
    expect(isGameOver(state)).toBe(false)
    expect(getWinner(state)).toBeNull()
  })

  test('a split board reports a tie', () => {
    let tie: GameState | null = null
    for (let seed = 1; seed <= 500 && tie === null; seed++) {
      const final = playFullGame(createGame(2, 2), randomPlayer, randomPlayer, mulberry32(seed))
      if (final.scores[0] === final.scores[1]) {
        tie = final
      }
    }
    expect(tie).not.toBeNull()
    expect(getWinner(tie as GameState)).toBe('tie')
  })
})

describe('serialization', () => {
  test('round-trips a mid-game state exactly', () => {
    const rng = mulberry32(42)
    let state = createGame(3, 3)
    for (let i = 0; i < 7; i++) {
      const move = randomPlayer(state, rng)
      if (move === null) {
        throw new Error('Expected a move')
      }
      state = playMove(state, move)
    }
    const restored = deserializeState(serializeState(state))
    expect(restored).toEqual(state)
  })

  test('round-trips a fresh game', () => {
    expect(deserializeState(serializeState(createGame(2, 3)))).toEqual(createGame(2, 3))
  })

  test('serialized form stores rows, cols and the canonical move log', () => {
    let state = createGame(1, 2)
    state = playMove(state, { row: 0, col: 0, direction: 'right' })
    expect(JSON.parse(serializeState(state))).toEqual({
      rows: 1,
      cols: 2,
      moves: [{ row: 0, col: 1, direction: 'left' }],
    })
  })

  test('rejects malformed payloads', () => {
    expect(() => deserializeState('not json')).toThrowError(SyntaxError)
    expect(() => deserializeState('42')).toThrowError(SyntaxError)
    expect(() => deserializeState('{}')).toThrowError(RangeError)
    expect(() => deserializeState('{"rows":2,"cols":2}')).toThrowError(TypeError)
    expect(() => deserializeState('{"rows":0,"cols":2,"moves":[]}')).toThrowError(RangeError)
    expect(() => deserializeState('{"rows":2,"cols":2,"moves":{}}')).toThrowError(TypeError)
    for (const bad of [
      '42',
      '{"row":0}',
      '{"row":0,"col":0}',
      '{"row":0,"col":0,"direction":"up-left"}',
    ]) {
      expect(() => deserializeState(`{"rows":2,"cols":2,"moves":[${bad}]}`)).toThrowError(TypeError)
    }
  })

  test('rejects logs that replay illegally', () => {
    const Legal = '{"rows":1,"cols":1,"moves":[{"row":0,"col":0,"direction":"up"}]}'
    expect(() => deserializeState(Legal)).not.toThrow()
    const drawnTwice =
      '{"rows":1,"cols":1,"moves":[{"row":0,"col":0,"direction":"up"},{"row":0,"col":0,"direction":"up"}]}'
    expect(() => deserializeState(drawnTwice)).toThrowError(InvalidMoveError)
    const outOfRange = '{"rows":1,"cols":1,"moves":[{"row":5,"col":0,"direction":"up"}]}'
    expect(() => deserializeState(outOfRange)).toThrowError(InvalidMoveError)
  })
})
