import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { SetupScreen } from './SetupScreen'

test('starts a game with the chosen configuration', () => {
  const onStart = vi.fn()
  render(<SetupScreen onStart={onStart} />)
  fireEvent.change(screen.getByTestId('setup-rows'), { target: { value: '2' } })
  fireEvent.change(screen.getByTestId('setup-player-a'), { target: { value: 'greedy' } })
  fireEvent.click(screen.getByTestId('setup-start'))
  expect(onStart).toHaveBeenCalledTimes(1)
  expect(onStart).toHaveBeenCalledWith({
    rows: 2,
    cols: 4,
    playerA: { kind: 'ai', playerId: 'greedy' },
    playerB: { kind: 'ai', playerId: 'smart-greedy' },
  })
})

test('simulation needs two AI players', () => {
  const onStart = vi.fn()
  render(<SetupScreen onStart={onStart} />)
  expect(screen.getByTestId('sim-run')).toBeDisabled()
  fireEvent.change(screen.getByTestId('setup-player-a'), { target: { value: 'random' } })
  expect(screen.getByTestId('sim-run')).toBeEnabled()
})

test('simulation runs games and reports results', async () => {
  const onStart = vi.fn()
  render(<SetupScreen onStart={onStart} />)
  fireEvent.change(screen.getByTestId('setup-rows'), { target: { value: '2' } })
  fireEvent.change(screen.getByTestId('setup-cols'), { target: { value: '2' } })
  fireEvent.change(screen.getByTestId('setup-player-a'), { target: { value: 'random' } })
  fireEvent.change(screen.getByTestId('setup-player-b'), { target: { value: 'greedy' } })
  fireEvent.change(screen.getByTestId('sim-games'), { target: { value: '10' } })
  fireEvent.click(screen.getByTestId('sim-run'))
  const results = await screen.findByTestId('sim-results', undefined, { timeout: 10000 })
  expect(results.textContent).toContain('10 games')
}, 15000)
