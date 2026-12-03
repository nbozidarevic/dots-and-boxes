import { useState } from 'react'
import { getPlayer, players } from '@dots-and-boxes/core'
import type { GameConfig, Slot } from '../game/types'
import { PlayerModal } from './PlayerModal'
import { SimulationPanel } from '../sim/SimulationPanel'

interface SetupScreenProps {
  readonly onStart: (config: GameConfig) => void
}

const DEFAULT_ROWS = 8
const DEFAULT_COLS = 8
const MAX_SIDE = 10

function clampSide(value: number, fallback: number): number {
  if (!Number.isInteger(value)) {
    return fallback
  }
  return Math.min(MAX_SIDE, Math.max(1, value))
}

function slotFromValue(value: string): Slot {
  return value === 'human' ? { kind: 'human' } : { kind: 'ai', playerId: value }
}

function slotToValue(slot: Slot): string {
  return slot.kind === 'human' ? 'human' : slot.playerId
}

function SlotPicker({
  label,
  slot,
  testId,
  onChange,
  onInfo,
}: {
  readonly label: string
  readonly slot: Slot
  readonly testId: string
  readonly onChange: (slot: Slot) => void
  readonly onInfo: (playerId: string) => void
}) {
  const player = slot.kind === 'ai' ? getPlayer(slot.playerId) : null
  return (
    <div className="slot">
      <label>
        {label}{' '}
        <select
          value={slotToValue(slot)}
          onChange={(event) => onChange(slotFromValue(event.target.value))}
          data-testid={testId}
        >
          <option value="human">Human</option>
          {players.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.name} ({candidate.difficulty}/5)
            </option>
          ))}
        </select>
      </label>
      <p className="muted">
        {player === null ? 'A human tapping lines on this board.' : player.description}
      </p>
      {player !== null && (
        <button
          type="button"
          className="info-link"
          onClick={() => onInfo(player.id)}
          data-testid={`${testId}-info`}
        >
          How {player.name} reasons
        </button>
      )}
    </div>
  )
}

export function SetupScreen({ onStart }: SetupScreenProps) {
  const [rows, setRows] = useState(DEFAULT_ROWS)
  const [cols, setCols] = useState(DEFAULT_COLS)
  const [slotA, setSlotA] = useState<Slot>({ kind: 'human' })
  const [slotB, setSlotB] = useState<Slot>({ kind: 'ai', playerId: 'smart-greedy' })
  const [infoPlayerId, setInfoPlayerId] = useState<string | null>(null)

  const safeRows = clampSide(rows, DEFAULT_ROWS)
  const safeCols = clampSide(cols, DEFAULT_COLS)

  return (
    <div className="setup-screen">
      <section className="panel" aria-label="New game">
        <h2>New game</h2>
        <div className="size-row">
          <label>
            Rows{' '}
            <input
              type="number"
              min={1}
              max={MAX_SIDE}
              value={rows}
              onChange={(event) => setRows(Number(event.target.value))}
              data-testid="setup-rows"
            />
          </label>
          <label>
            Columns{' '}
            <input
              type="number"
              min={1}
              max={MAX_SIDE}
              value={cols}
              onChange={(event) => setCols(Number(event.target.value))}
              data-testid="setup-cols"
            />
          </label>
        </div>
        <div className="slots">
          <SlotPicker
            label="Player 1"
            slot={slotA}
            testId="setup-player-a"
            onChange={setSlotA}
            onInfo={setInfoPlayerId}
          />
          <SlotPicker
            label="Player 2"
            slot={slotB}
            testId="setup-player-b"
            onChange={setSlotB}
            onInfo={setInfoPlayerId}
          />
        </div>
        <div className="controls">
          <button
            type="button"
            onClick={() =>
              onStart({ rows: safeRows, cols: safeCols, playerA: slotA, playerB: slotB })
            }
            data-testid="setup-start"
          >
            Start game
          </button>
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setSlotA(slotB)
              setSlotB(slotA)
            }}
          >
            Swap players
          </button>
        </div>
      </section>
      <SimulationPanel rows={safeRows} cols={safeCols} slotA={slotA} slotB={slotB} />
      {infoPlayerId !== null && (
        <PlayerModal playerId={infoPlayerId} onClose={() => setInfoPlayerId(null)} />
      )}
    </div>
  )
}
