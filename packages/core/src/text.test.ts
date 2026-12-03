import { describe, expect, test } from 'vitest'
import { InvalidMoveError, createGame, formatBoard, parseMove, playMove } from './index.js'

describe('parseMove', () => {
  test.each([
    ['0 0 up', { row: 0, col: 0, direction: 'up' }],
    ['2 1 left', { row: 2, col: 1, direction: 'left' }],
    ['1 3 RIGHT', { row: 1, col: 3, direction: 'right' }],
    ['0 0 d', { row: 0, col: 0, direction: 'down' }],
    ['  4 5  L  ', { row: 4, col: 5, direction: 'left' }],
  ])('parses %j', (input, expected) => {
    expect(parseMove(input)).toEqual(expected)
  })

  test.each(['', 'up', '0 0', '0 0 diagonal', '0 0 up extra', '-1 0 up', '0.5 0 up', 'a b up'])(
    'rejects %j',
    (input) => {
      expect(() => parseMove(input)).toThrowError(InvalidMoveError)
    },
  )

  test('parsed moves play', () => {
    const state = playMove(createGame(2, 2), parseMove('0 0 up'))
    expect(state.moves).toEqual([{ row: 0, col: 0, direction: 'up' }])
  })
})

describe('formatBoard', () => {
  test('renders an empty board', () => {
    expect(formatBoard(createGame(1, 2))).toBe(['+   +   +', '         ', '+   +   +'].join('\n'))
  })

  test('renders lines and owners', () => {
    let state = createGame(2, 2)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 1, direction: 'left' })
    expect(formatBoard(state)).toBe(
      ['+---+   +', '| 1 |    ', '+---+   +', '         ', '+   +   +'].join('\n'),
    )
  })
})
