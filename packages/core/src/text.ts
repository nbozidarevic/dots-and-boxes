import type { GameState, Move, Player } from './types.js'
import { InvalidMoveError, getBoxOwner, isLineDrawn } from './game.js'

const DIRECTIONS: Record<string, Move['direction']> = {
  up: 'up',
  u: 'up',
  right: 'right',
  r: 'right',
  down: 'down',
  d: 'down',
  left: 'left',
  l: 'left',
}

/**
 * Parses a move from `"row col direction"`, e.g. `"0 1 left"` or `"2 0 d"`.
 * Directions accept full or single-letter, case-insensitive spellings.
 * Throws InvalidMoveError when the text is malformed; board bounds and
 * occupancy are left for playMove to check.
 */
export function parseMove(input: string): Move {
  const invalid = () => new InvalidMoveError(`Cannot parse move from ${JSON.stringify(input)}`)
  const parts = input.trim().split(/\s+/)
  if (parts.length !== 3) {
    throw invalid()
  }
  const row = Number(parts[0])
  const col = Number(parts[1])
  const direction = DIRECTIONS[parts[2].toLowerCase()]
  if (
    !Number.isInteger(row) ||
    row < 0 ||
    !Number.isInteger(col) ||
    col < 0 ||
    direction === undefined
  ) {
    throw invalid()
  }
  return { row, col, direction }
}

function ownerMark(owner: Player | null): string {
  if (owner === null) {
    return '   '
  }
  return ` ${owner} `
}

/**
 * Renders the board as ASCII art for terminals and logs. Dots are `+`, drawn
 * lines are `---` / `|`, and claimed boxes show their owner's index:
 *
 * ```
 * +---+---+
 * | 0 |   |
 * +---+---+
 * |   | 1 |
 * +---+---+
 * ```
 */
export function formatBoard(state: GameState): string {
  const lines: string[] = []

  const hLine = (row: number): string => {
    let out = ''
    for (let col = 0; col < state.cols; col++) {
      out += '+'
      out += isLineDrawn(state, { row, col, direction: 'up' }) ? '---' : '   '
    }
    return out + '+'
  }

  lines.push(hLine(0))
  for (let row = 0; row < state.rows; row++) {
    let middle = ''
    for (let col = 0; col < state.cols; col++) {
      middle += isLineDrawn(state, { row, col, direction: 'left' }) ? '|' : ' '
      middle += ownerMark(getBoxOwner(state, row, col))
    }
    middle += isLineDrawn(state, { row, col: state.cols, direction: 'left' }) ? '|' : ' '
    lines.push(middle)
    lines.push(hLine(row + 1))
  }

  return lines.join('\n')
}
