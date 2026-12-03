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

test('the AI replies after the slider delay', () => {
  const { container } = render(<GameScreen config={humanVsRandom} onExit={() => {}} />)
  fireEvent.change(screen.getByTestId('ai-delay'), { target: { value: '400' } })
  clickLine('line-0-0-up-hit')
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(1)
  expect(screen.getByTestId('status')).toHaveTextContent('is thinking')
  act(() => {
    vi.advanceTimersByTime(399)
  })
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(1)
  act(() => {
    vi.advanceTimersByTime(1)
  })
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(2)
  expect(screen.getByTestId('status')).toHaveTextContent('Your move')
})

test('the AI replies immediately at zero delay', () => {
  const { container } = render(<GameScreen config={humanVsRandom} onExit={() => {}} />)
  expect(screen.getByTestId('ai-delay')).toHaveValue('250')
  fireEvent.change(screen.getByTestId('ai-delay'), { target: { value: '0' } })
  clickLine('line-0-0-up-hit')
  act(() => {
    vi.advanceTimersByTime(10)
  })
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(2)
})

test('human-only games show no delay slider', () => {
  render(<GameScreen config={humanVsHuman} onExit={() => {}} />)
  expect(screen.queryByTestId('ai-delay')).not.toBeInTheDocument()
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

test('move history can be browsed back and forward', () => {
  const { container } = render(<GameScreen config={humanVsHuman} onExit={() => {}} />)
  clickLine('line-0-0-up-hit')
  clickLine('line-0-0-left-hit')
  expect(screen.getByTestId('move-counter')).toHaveTextContent('Move 2 of 2')
  fireEvent.click(screen.getByTestId('nav-back'))
  expect(screen.getByTestId('move-counter')).toHaveTextContent('Move 1 of 2')
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(1)
  expect(screen.getByTestId('status')).toHaveTextContent('Viewing move 1 of 2')
  fireEvent.click(screen.getByTestId('nav-forward'))
  expect(screen.getByTestId('move-counter')).toHaveTextContent('Move 2 of 2')
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(2)
})

test('undo drops the last move', () => {
  const { container } = render(<GameScreen config={humanVsHuman} onExit={() => {}} />)
  expect(screen.getByTestId('nav-undo')).toBeDisabled()
  clickLine('line-0-0-up-hit')
  clickLine('line-0-0-left-hit')
  fireEvent.click(screen.getByTestId('nav-undo'))
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(1)
  expect(screen.getByTestId('move-counter')).toHaveTextContent('Move 1 of 1')
})

test('hint highlights a suggested line until the next move', () => {
  const { container } = render(<GameScreen config={humanVsHuman} onExit={() => {}} />)
  expect(container.querySelectorAll('.line-hint')).toHaveLength(0)
  fireEvent.click(screen.getByTestId('hint'))
  expect(container.querySelectorAll('.line-hint')).toHaveLength(1)
  clickLine('line-0-0-up-hit')
  expect(container.querySelectorAll('.line-hint')).toHaveLength(0)
})

test('copy link writes a shareable URL to the clipboard', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText }, configurable: true })
  render(<GameScreen config={humanVsHuman} onExit={() => {}} />)
  clickLine('line-0-0-up-hit')
  fireEvent.click(screen.getByTestId('copy-link'))
  expect(writeText).toHaveBeenCalledTimes(1)
  const url = writeText.mock.calls[0][0] as string
  expect(url).toContain('#game=')
  await act(async () => {})
  expect(screen.getByText('Copied!')).toBeInTheDocument()
})
