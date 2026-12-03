import { getAI } from '@dots-and-boxes/core'
import type { Slot } from '../game/types'
import { useSimulation } from './useSimulation'
import { useEffect, useState } from 'react'

interface SimulationPanelProps {
  readonly rows: number
  readonly cols: number
  readonly slotA: Slot
  readonly slotB: Slot
}

const GAME_CHOICES = [10, 25, 50, 100, 250]

export function SimulationPanel({ rows, cols, slotA, slotB }: SimulationPanelProps) {
  const [games, setGames] = useState(50)
  const { status, progress, currentPct, results, run, cancel, reset } = useSimulation()
  const ready = slotA.kind === 'ai' && slotB.kind === 'ai'

  // Results describe the inputs they ran with; never show them for others.
  useEffect(() => {
    reset()
  }, [rows, cols, slotA, slotB, reset])
  const nameA = slotA.kind === 'ai' ? (getAI(slotA.playerId)?.name ?? slotA.playerId) : 'Human'
  const nameB = slotB.kind === 'ai' ? (getAI(slotB.playerId)?.name ?? slotB.playerId) : 'Human'

  return (
    <section className="panel" aria-label="Simulation">
      <h2>Simulation</h2>
      <p className="muted">Play both AIs against each other, fast, to compare their strength.</p>
      <div className="sim-row">
        <label>
          Games{' '}
          <select
            value={games}
            onChange={(event) => {
              setGames(Number(event.target.value))
              reset()
            }}
            disabled={status === 'running'}
            data-testid="sim-games"
          >
            {GAME_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {choice}
              </option>
            ))}
          </select>
        </label>
        {status === 'running' ? (
          <button type="button" className="ghost" onClick={cancel}>
            Cancel
          </button>
        ) : (
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              if (slotA.kind === 'ai' && slotB.kind === 'ai') {
                run({ rows, cols, playerAId: slotA.playerId, playerBId: slotB.playerId, games })
              }
            }}
            data-testid="sim-run"
          >
            Run simulation
          </button>
        )}
      </div>
      {!ready && <p className="muted">Pick two AIs above to enable simulation.</p>}
      {status === 'running' && (
        <p className="muted" data-testid="sim-progress">
          Game {Math.min(progress + 1, games)} of {games} · {currentPct}% of current game
        </p>
      )}
      {status === 'done' && results !== null && (
        <table className="results" data-testid="sim-results">
          <thead>
            <tr>
              <th scope="col">AI</th>
              <th scope="col">Wins</th>
              <th scope="col">Avg score</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{nameA}</td>
              <td>{results.winsA}</td>
              <td>{results.avgA.toFixed(1)}</td>
            </tr>
            <tr>
              <td>{nameB}</td>
              <td>{results.winsB}</td>
              <td>{results.avgB.toFixed(1)}</td>
            </tr>
          </tbody>
          <caption>
            {results.games} games ({results.ties} ties) in {(results.msTotal / 1000).toFixed(1)}s
          </caption>
        </table>
      )}
    </section>
  )
}
