import { useState } from 'react'
import { getAI, ais } from 'dots-and-boxes-ai'
import type { GameConfig, Slot } from '../game/types'
import { AIModal } from './AIModal'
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
  const ai = slot.kind === 'ai' ? getAI(slot.playerId) : null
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
          {ais.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.name} ({candidate.difficulty}/5)
            </option>
          ))}
        </select>
      </label>
      <p className="muted">
        {ai === null ? 'A human tapping lines on this board.' : ai.description}
      </p>
      {ai !== null && (
        <button
          type="button"
          className="info-link"
          onClick={() => onInfo(ai.id)}
          data-testid={`${testId}-info`}
        >
          How {ai.name} reasons
        </button>
      )}
    </div>
  )
}

const PRESETS: Array<{ id: string; label: string; config: GameConfig }> = [
  {
    id: 'casual',
    label: 'Casual (4×4)',
    config: {
      rows: 4,
      cols: 4,
      playerA: { kind: 'human' },
      playerB: { kind: 'ai', playerId: 'greedy' },
    },
  },
  {
    id: 'classic',
    label: 'Classic (5×5)',
    config: {
      rows: 5,
      cols: 5,
      playerA: { kind: 'human' },
      playerB: { kind: 'ai', playerId: 'smart-greedy' },
    },
  },
  {
    id: 'expert',
    label: 'Expert (6×6)',
    config: {
      rows: 6,
      cols: 6,
      playerA: { kind: 'human' },
      playerB: { kind: 'ai', playerId: 'chain-control' },
    },
  },
]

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
        <div className="controls presets">
          <span className="muted">Quick start:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="ghost"
              onClick={() => onStart(preset.config)}
              data-testid={`preset-${preset.id}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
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
            testId="setup-slot-a"
            onChange={setSlotA}
            onInfo={setInfoPlayerId}
          />
          <SlotPicker
            label="Player 2"
            slot={slotB}
            testId="setup-slot-b"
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
            Swap AIs
          </button>
        </div>
      </section>
      <SimulationPanel rows={safeRows} cols={safeCols} slotA={slotA} slotB={slotB} />
      {infoPlayerId !== null && (
        <AIModal playerId={infoPlayerId} onClose={() => setInfoPlayerId(null)} />
      )}
    </div>
  )
}
