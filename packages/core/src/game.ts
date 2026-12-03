import type { BoxPosition, GameState, Move, Player } from './types.js'

export class InvalidMoveError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InvalidMoveError'
  }
}

function isIntInRange(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max
}

export function createGame(rows: number, cols: number): GameState {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) {
    throw new RangeError(
      `Invalid board size (${String(rows)} x ${String(cols)}): rows and cols must be positive integers`,
    )
  }
  return {
    rows,
    cols,
    currentPlayer: 0,
    scores: [0, 0],
    moves: [],
    horizontalLines: new Uint8Array((rows + 1) * cols),
    verticalLines: new Uint8Array(rows * (cols + 1)),
    boxOwners: new Int8Array(rows * cols).fill(-1),
  }
}

interface NormalizedMove {
  readonly kind: 'horizontal' | 'vertical'
  readonly index: number
  readonly canonical: Move
}

/**
 * Validates a move and resolves it to a canonical address: horizontal lines as
 * ('up', row 0..rows, col), vertical lines as ('left', row, col 0..cols).
 */
function normalizeMove(state: GameState, move: Move): NormalizedMove {
  const { rows, cols } = state
  const { row, col, direction } = move
  const invalid = () =>
    new InvalidMoveError(
      `Invalid move (${String(row)}, ${String(col)}, ${String(direction)}) on a ${rows}x${cols} board`,
    )
  switch (direction) {
    case 'up':
      if (!isIntInRange(row, 0, rows) || !isIntInRange(col, 0, cols - 1)) {
        throw invalid()
      }
      return { kind: 'horizontal', index: row * cols + col, canonical: { row, col, direction } }
    case 'down':
      if (!isIntInRange(row, 0, rows - 1) || !isIntInRange(col, 0, cols - 1)) {
        throw invalid()
      }
      return {
        kind: 'horizontal',
        index: (row + 1) * cols + col,
        canonical: { row: row + 1, col, direction: 'up' },
      }
    case 'left':
      if (!isIntInRange(row, 0, rows - 1) || !isIntInRange(col, 0, cols)) {
        throw invalid()
      }
      return { kind: 'vertical', index: row * (cols + 1) + col, canonical: { row, col, direction } }
    case 'right':
      if (!isIntInRange(row, 0, rows - 1) || !isIntInRange(col, 0, cols - 1)) {
        throw invalid()
      }
      return {
        kind: 'vertical',
        index: row * (cols + 1) + col + 1,
        canonical: { row, col: col + 1, direction: 'left' },
      }
    default:
      throw invalid()
  }
}

export function isLineDrawn(state: GameState, move: Move): boolean {
  const { kind, index } = normalizeMove(state, move)
  const lines = kind === 'horizontal' ? state.horizontalLines : state.verticalLines
  return lines[index] === 1
}

function checkBoxBounds(state: GameState, row: number, col: number): void {
  if (!isIntInRange(row, 0, state.rows - 1) || !isIntInRange(col, 0, state.cols - 1)) {
    throw new RangeError(
      `Invalid box (${String(row)}, ${String(col)}) on a ${state.rows}x${state.cols} board`,
    )
  }
}

function sideCount(
  horizontal: Uint8Array,
  vertical: Uint8Array,
  cols: number,
  row: number,
  col: number,
): number {
  return (
    horizontal[row * cols + col] +
    horizontal[(row + 1) * cols + col] +
    vertical[row * (cols + 1) + col] +
    vertical[row * (cols + 1) + col + 1]
  )
}

export function countBoxSides(state: GameState, row: number, col: number): number {
  checkBoxBounds(state, row, col)
  return sideCount(state.horizontalLines, state.verticalLines, state.cols, row, col)
}

export function getBoxOwner(state: GameState, row: number, col: number): Player | null {
  checkBoxBounds(state, row, col)
  const owner = state.boxOwners[row * state.cols + col]
  return owner === 0 || owner === 1 ? owner : null
}

export function getAdjacentBoxes(state: GameState, move: Move): readonly BoxPosition[] {
  const { canonical } = normalizeMove(state, move)
  if (canonical.direction === 'up') {
    const boxes: BoxPosition[] = []
    if (canonical.row > 0) {
      boxes.push({ row: canonical.row - 1, col: canonical.col })
    }
    if (canonical.row < state.rows) {
      boxes.push({ row: canonical.row, col: canonical.col })
    }
    return boxes
  }
  const boxes: BoxPosition[] = []
  if (canonical.col > 0) {
    boxes.push({ row: canonical.row, col: canonical.col - 1 })
  }
  if (canonical.col < state.cols) {
    boxes.push({ row: canonical.row, col: canonical.col })
  }
  return boxes
}

export function getLegalMoves(state: GameState): Move[] {
  const moves: Move[] = []
  for (let row = 0; row <= state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      if (state.horizontalLines[row * state.cols + col] === 0) {
        moves.push({ row, col, direction: 'up' })
      }
    }
  }
  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col <= state.cols; col++) {
      if (state.verticalLines[row * (state.cols + 1) + col] === 0) {
        moves.push({ row, col, direction: 'left' })
      }
    }
  }
  return moves
}

export function wouldCompleteBox(state: GameState, move: Move): boolean {
  return getAdjacentBoxes(state, move).some((box) => countBoxSides(state, box.row, box.col) === 3)
}

export function getCompletingMoves(state: GameState): Move[] {
  return getLegalMoves(state).filter((move) => wouldCompleteBox(state, move))
}

export function playMove(state: GameState, move: Move): GameState {
  const { kind, index, canonical } = normalizeMove(state, move)
  const drawn = kind === 'horizontal' ? state.horizontalLines[index] : state.verticalLines[index]
  if (drawn === 1) {
    throw new InvalidMoveError(
      `Line (${canonical.row}, ${canonical.col}, ${canonical.direction}) is already drawn`,
    )
  }
  const horizontalLines = new Uint8Array(state.horizontalLines)
  const verticalLines = new Uint8Array(state.verticalLines)
  const boxOwners = new Int8Array(state.boxOwners)
  if (kind === 'horizontal') {
    horizontalLines[index] = 1
  } else {
    verticalLines[index] = 1
  }
  let claimed = 0
  for (const box of getAdjacentBoxes(state, canonical)) {
    if (sideCount(horizontalLines, verticalLines, state.cols, box.row, box.col) === 4) {
      boxOwners[box.row * state.cols + box.col] = state.currentPlayer
      claimed += 1
    }
  }
  const scores: [number, number] = [state.scores[0], state.scores[1]]
  scores[state.currentPlayer] += claimed
  return {
    rows: state.rows,
    cols: state.cols,
    currentPlayer: claimed > 0 ? state.currentPlayer : ((1 - state.currentPlayer) as Player),
    scores,
    moves: [...state.moves, canonical],
    horizontalLines,
    verticalLines,
    boxOwners,
  }
}

export function isGameOver(state: GameState): boolean {
  return state.scores[0] + state.scores[1] === state.rows * state.cols
}

export function getWinner(state: GameState): Player | 'tie' | null {
  if (!isGameOver(state)) {
    return null
  }
  if (state.scores[0] === state.scores[1]) {
    return 'tie'
  }
  return state.scores[0] > state.scores[1] ? 0 : 1
}

export function serializeState(state: GameState): string {
  return JSON.stringify({ rows: state.rows, cols: state.cols, moves: state.moves })
}

const DIRECTIONS: readonly Move['direction'][] = ['up', 'right', 'down', 'left']

function parseMove(entry: unknown): Move {
  if (typeof entry !== 'object' || entry === null) {
    throw new TypeError('Invalid serialized game: every move must be an object')
  }
  const { row, col, direction } = entry as { row?: unknown; col?: unknown; direction?: unknown }
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    !DIRECTIONS.includes(direction as Move['direction'])
  ) {
    throw new TypeError('Invalid serialized game: malformed move entry')
  }
  return { row: row as number, col: col as number, direction: direction as Move['direction'] }
}

export function deserializeState(data: string): GameState {
  const parsed: unknown = JSON.parse(data)
  if (typeof parsed !== 'object' || parsed === null) {
    throw new SyntaxError('Invalid serialized game: expected an object')
  }
  const { rows, cols, moves } = parsed as { rows?: unknown; cols?: unknown; moves?: unknown }
  if (
    !Number.isInteger(rows) ||
    (rows as number) < 1 ||
    !Number.isInteger(cols) ||
    (cols as number) < 1
  ) {
    throw new RangeError('Invalid serialized game: rows and cols must be positive integers')
  }
  if (!Array.isArray(moves)) {
    throw new TypeError('Invalid serialized game: moves must be an array')
  }
  let state = createGame(rows as number, cols as number)
  for (const entry of moves) {
    state = playMove(state, parseMove(entry))
  }
  return state
}
