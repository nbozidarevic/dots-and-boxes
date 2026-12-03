export type Slot = { kind: 'human' } | { kind: 'ai'; playerId: string }

export interface GameConfig {
  readonly rows: number
  readonly cols: number
  readonly playerA: Slot
  readonly playerB: Slot
}
