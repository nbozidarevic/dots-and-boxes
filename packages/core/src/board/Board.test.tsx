// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { createGame, playMove } from '../index.js'
import { Board } from './Board.js'

test('renders dots, idle lines and hit areas for a 2x2 board', () => {
  const onMove = vi.fn()
  const { container } = render(
    <Board state={createGame(2, 2)} interactive={true} onMove={onMove} />,
  )
  expect(screen.getAllByTestId(/^dot-/)).toHaveLength(9)
  expect(screen.getAllByTestId(/^line-.*-hit$/)).toHaveLength(12)
  expect(container.querySelectorAll('.line-idle')).toHaveLength(12)
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(0)
})

test('clicking a line reports the canonical move', () => {
  const onMove = vi.fn()
  render(<Board state={createGame(2, 2)} interactive={true} onMove={onMove} />)
  fireEvent.click(screen.getByTestId('line-0-1-up-hit'))
  expect(onMove).toHaveBeenCalledTimes(1)
  expect(onMove).toHaveBeenCalledWith({ row: 0, col: 1, direction: 'up' })
})

test('non-interactive boards have no hit areas', () => {
  const onMove = vi.fn()
  render(<Board state={createGame(2, 2)} interactive={false} onMove={onMove} />)
  expect(screen.queryAllByTestId(/^line-.*-hit$/)).toHaveLength(0)
})

test('arrow keys move focus and Enter plays the focused line', () => {
  const onMove = vi.fn()
  render(<Board state={createGame(2, 2)} interactive={true} onMove={onMove} />)
  const board = screen.getByRole('img')
  fireEvent.keyDown(board, { key: 'ArrowRight' })
  expect(screen.getByTestId('line-0-0-up')).toHaveClass('line-focused')
  fireEvent.keyDown(board, { key: 'ArrowRight' })
  expect(screen.getByTestId('line-0-0-up')).not.toHaveClass('line-focused')
  expect(screen.getByTestId('line-0-1-up')).toHaveClass('line-focused')
  fireEvent.keyDown(board, { key: 'Enter' })
  expect(onMove).toHaveBeenCalledTimes(1)
  expect(onMove).toHaveBeenCalledWith({ row: 0, col: 1, direction: 'up' })
})

test('keyboard input is ignored when not interactive', () => {
  const onMove = vi.fn()
  render(<Board state={createGame(2, 2)} interactive={false} onMove={onMove} />)
  const board = screen.getByRole('img')
  expect(board).not.toHaveAttribute('tabindex')
  fireEvent.keyDown(board, { key: 'ArrowRight' })
  fireEvent.keyDown(board, { key: 'Enter' })
  expect(onMove).not.toHaveBeenCalled()
})

test('a hint move is highlighted', () => {
  const onMove = vi.fn()
  render(
    <Board
      state={createGame(2, 2)}
      interactive={true}
      onMove={onMove}
      hint={{ row: 1, col: 1, direction: 'left' }}
    />,
  )
  expect(screen.getByTestId('line-1-1-left')).toHaveClass('line-hint')
  expect(screen.getByTestId('line-0-0-up')).not.toHaveClass('line-hint')
})

test('drawn lines and claimed boxes are marked', () => {
  const onMove = vi.fn()
  let state = createGame(1, 1)
  state = playMove(state, { row: 0, col: 0, direction: 'up' })
  state = playMove(state, { row: 0, col: 0, direction: 'left' })
  state = playMove(state, { row: 0, col: 1, direction: 'left' })
  state = playMove(state, { row: 1, col: 0, direction: 'up' })
  const { container } = render(<Board state={state} interactive={false} onMove={onMove} />)
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(4)
  expect(screen.getByTestId('box-0-0')).toHaveClass('box-owner-1')
})
