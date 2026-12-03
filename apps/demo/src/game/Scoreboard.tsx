import { getWinner } from '@dots-and-boxes/core'
import type { GameState } from '@dots-and-boxes/core'

interface ScoreboardProps {
  readonly state: GameState
  readonly nameA: string
  readonly nameB: string
}

export function Scoreboard({ state, nameA, nameB }: ScoreboardProps) {
  const winner = getWinner(state)
  return (
    <div className="scoreboard">
      <div className={`score score-left ${state.currentPlayer === 0 ? 'score-turn' : ''}`}>
        <span className="score-name">{nameA}</span>
        <span className="score-value score-a">{state.scores[0]}</span>
      </div>
      <div className="score-separator">:</div>
      <div className={`score score-right ${state.currentPlayer === 1 ? 'score-turn' : ''}`}>
        <span className="score-value score-b">{state.scores[1]}</span>
        <span className="score-name">{nameB}</span>
      </div>
      {winner !== null && (
        <div className="winner" data-testid="winner">
          {winner === 'tie' ? 'Tie game' : `${winner === 0 ? nameA : nameB} wins`}
        </div>
      )}
    </div>
  )
}
