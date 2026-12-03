/** Zero-based player index: 0 moves first, 1 moves second. */
export type Player = 0 | 1

export type Direction = 'up' | 'right' | 'down' | 'left'

export interface Move {
  readonly row: number
  readonly col: number
  readonly direction: Direction
}

export interface BoxPosition {
  readonly row: number
  readonly col: number
}

/**
 * Immutable snapshot of a game. The typed arrays must be treated as read-only;
 * every move produces a new state via playMove.
 */
export interface GameState {
  readonly rows: number
  readonly cols: number
  readonly currentPlayer: Player
  readonly scores: readonly [number, number]
  /** Canonical moves played so far, in order. */
  readonly moves: readonly Move[]
  /** (rows + 1) x cols horizontal lines, 1 = drawn. Index: row * cols + col. */
  readonly horizontalLines: Uint8Array
  /** rows x (cols + 1) vertical lines, 1 = drawn. Index: row * (cols + 1) + col. */
  readonly verticalLines: Uint8Array
  /** rows x cols box owners: -1 = unclaimed, otherwise the owning player. */
  readonly boxOwners: Int8Array
}

/** Random source returning values in [0, 1). Inject a seeded one for deterministic play. */
export type RandomFn = () => number

/** A function choosing the next move, or null when the game is over. */
export type PlayerFn = (state: GameState, rng?: RandomFn) => Move | null
