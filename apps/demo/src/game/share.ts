import { createGame, getAI, playMove } from '@dots-and-boxes/core'
import type { Move } from '@dots-and-boxes/core'
import type { GameConfig, Slot } from './types'

export interface SharedGame {
  readonly config: GameConfig
  readonly moves: Move[]
}

const MAX_SHARED_SIDE = 30
const DIRECTIONS = ['up', 'right', 'down', 'left']

function encodeBase64Url(json: string): string {
  return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeBase64Url(payload: string): string {
  const padded = payload.replace(/-/g, '+').replace(/_/g, '/')
  return atob(padded)
}

function parseSlot(value: unknown): Slot | null {
  if (value === 'human') {
    return { kind: 'human' }
  }
  if (typeof value === 'string' && getAI(value) !== null) {
    return { kind: 'ai', playerId: value }
  }
  return null
}

function parseMove(value: unknown): Move | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const { row, col, direction } = value as { row?: unknown; col?: unknown; direction?: unknown }
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    !DIRECTIONS.includes(direction as string)
  ) {
    return null
  }
  return { row: row as number, col: col as number, direction: direction as Move['direction'] }
}

/** Serializes a config plus its move log into a URL-hash payload. */
export function encodeGameLink(config: GameConfig, moves: readonly Move[]): string {
  const payload = {
    rows: config.rows,
    cols: config.cols,
    playerA: config.playerA.kind === 'human' ? 'human' : config.playerA.playerId,
    playerB: config.playerB.kind === 'human' ? 'human' : config.playerB.playerId,
    moves,
  }
  return `#game=${encodeBase64Url(JSON.stringify(payload))}`
}

/**
 * Parses a `#game=...` hash back into a config plus moves. Returns null for
 * anything malformed, out of range, or illegal to replay.
 */
export function decodeGameLink(hash: string): SharedGame | null {
  try {
    if (!hash.startsWith('#game=')) {
      return null
    }
    const parsed: unknown = JSON.parse(decodeBase64Url(hash.slice('#game='.length)))
    if (typeof parsed !== 'object' || parsed === null) {
      return null
    }
    const { rows, cols, playerA, playerB, moves } = parsed as {
      rows?: unknown
      cols?: unknown
      playerA?: unknown
      playerB?: unknown
      moves?: unknown
    }
    if (
      !Number.isInteger(rows) ||
      (rows as number) < 1 ||
      (rows as number) > MAX_SHARED_SIDE ||
      !Number.isInteger(cols) ||
      (cols as number) < 1 ||
      (cols as number) > MAX_SHARED_SIDE ||
      !Array.isArray(moves)
    ) {
      return null
    }
    const slotA = parseSlot(playerA)
    const slotB = parseSlot(playerB)
    if (slotA === null || slotB === null) {
      return null
    }
    const config: GameConfig = {
      rows: rows as number,
      cols: cols as number,
      playerA: slotA,
      playerB: slotB,
    }
    const parsedMoves: Move[] = []
    for (const entry of moves) {
      const move = parseMove(entry)
      if (move === null) {
        return null
      }
      parsedMoves.push(move)
    }
    // Replay strictly: a corrupt log must not load a wrong position.
    let replay = createGame(config.rows, config.cols)
    for (const move of parsedMoves) {
      replay = playMove(replay, move)
    }
    return { config, moves: parsedMoves }
  } catch {
    return null
  }
}
