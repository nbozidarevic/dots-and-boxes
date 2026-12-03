import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { GameScreen } from './GameScreen'
import type { GameConfig } from './types'

const humanVsHuman: GameConfig = {
  rows: 1,
  cols: 1,
  playerA: { kind: 'human' },
  playerB: { kind: 'human' },
}

const humanVsRandom: GameConfig = {
  rows: 1,
  cols: 1,
  playerA: { kind: 'human' },
  playerB: { kind: 'ai', playerId: 'random' },
}

const randomVsRandom: GameConfig = {
  rows: 1,
  cols: 1,
  playerA: { kind: 'ai', playerId: 'random' },
  playerB: { kind: 'ai', playerId: 'random' },
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function clickLine(testId: string): void {
  fireEvent.click(screen.getByTestId(testId))
}

test('two humans can complete a 1x1 game by clicking', () => {
  const { container } = render(<GameScreen config={humanVsHuman} onExit={() => {}} />)
  clickLine('line-0-0-up-hit')
  clickLine('line-0-0-left-hit')
  clickLine('line-0-1-left-hit')
  clickLine('line-1-0-up-hit')
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(4)
  expect(screen.getByTestId('winner')).toHaveTextContent('Player 2 wins')
})

test('restart resets the board', () => {
  const { container } = render(<GameScreen config={humanVsHuman} onExit={() => {}} />)
  clickLine('line-0-0-up-hit')
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: 'Restart' }))
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(0)
})

test('the AI replies after its delay', () => {
  const { container } = render(<GameScreen config={humanVsRandom} onExit={() => {}} />)
  clickLine('line-0-0-up-hit')
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(1)
  expect(screen.getByTestId('status')).toHaveTextContent('is thinking')
  act(() => {
    vi.advanceTimersByTime(500)
  })
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(2)
  expect(screen.getByTestId('status')).toHaveTextContent('Your move')
})

test('AI-vs-AI games play out on their own', () => {
  render(<GameScreen config={randomVsRandom} onExit={() => {}} />)
  for (let i = 0; i < 6; i++) {
    act(() => {
      vi.advanceTimersByTime(500)
    })
  }
  expect(screen.getByTestId('winner')).toBeInTheDocument()
})
