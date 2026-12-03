import { useState } from 'react'
import { Board } from './Board'
import { Scoreboard } from './Scoreboard'
import { MAX_AI_DELAY_MS, slotName, useGame } from './useGame'
import type { GameConfig } from './types'

interface GameScreenProps {
  readonly config: GameConfig
  readonly onExit: () => void
}

export function GameScreen({ config, onExit }: GameScreenProps) {
  const [aiDelayMs, setAiDelayMs] = useState(250)
  const { state, over, humanTurn, thinking, humanMove, restart } = useGame(config, aiDelayMs)
  const bothHuman = config.playerA.kind === 'human' && config.playerB.kind === 'human'
  const hasAi = !bothHuman
  const nameA = slotName(config.playerA, bothHuman ? 'Player 1' : 'You')
  const nameB = slotName(config.playerB, bothHuman ? 'Player 2' : 'You')

  return (
    <div className="game-screen">
      <Scoreboard state={state} nameA={nameA} nameB={nameB} />
      <div className="board-wrap">
        <Board state={state} interactive={humanTurn} onMove={humanMove} />
      </div>
      {hasAi && (
        <label className="delay">
          AI move delay: {aiDelayMs} ms{' '}
          <input
            type="range"
            min={0}
            max={MAX_AI_DELAY_MS}
            step={50}
            value={aiDelayMs}
            onChange={(event) => setAiDelayMs(Number(event.target.value))}
            data-testid="ai-delay"
          />
        </label>
      )}
      <p className="status" data-testid="status" aria-live="polite">
        {over
          ? `${state.moves.length} moves played`
          : thinking
            ? `${state.currentPlayer === 0 ? nameA : nameB} is thinking…`
            : humanTurn
              ? 'Your move — click a line'
              : `Move ${state.moves.length + 1}`}
      </p>
      <div className="controls">
        <button type="button" onClick={restart}>
          Restart
        </button>
        <button type="button" className="ghost" onClick={onExit}>
          New game
        </button>
      </div>
    </div>
  )
}
