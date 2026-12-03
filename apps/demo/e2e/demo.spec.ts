import { expect, test } from '@playwright/test'

test('a human can start a game and play a line', async ({ page }) => {
  await page.goto('/dots-and-boxes/')
  await page.getByTestId('setup-rows').fill('2')
  await page.getByTestId('setup-cols').fill('2')
  await page.getByTestId('setup-start').click()
  await page.getByTestId('line-0-0-up-hit').click()
  // The human line plus the AI reply.
  await expect(page.locator('.line-drawn')).toHaveCount(2, { timeout: 10000 })
})

test('AI-vs-AI games complete', async ({ page }) => {
  await page.goto('/dots-and-boxes/')
  await page.getByTestId('setup-rows').fill('2')
  await page.getByTestId('setup-cols').fill('2')
  await page.getByTestId('setup-slot-a').selectOption('greedy')
  await page.getByTestId('setup-slot-b').selectOption('random')
  await page.getByTestId('setup-start').click()
  await expect(page.getByTestId('winner')).toBeVisible({ timeout: 60000 })
})

test('simulations report results', async ({ page }) => {
  await page.goto('/dots-and-boxes/')
  await page.getByTestId('setup-rows').fill('2')
  await page.getByTestId('setup-cols').fill('2')
  await page.getByTestId('setup-slot-a').selectOption('greedy')
  await page.getByTestId('setup-slot-b').selectOption('random')
  await page.getByTestId('sim-games').selectOption('10')
  await page.getByTestId('sim-run').click()
  await expect(page.getByTestId('sim-results')).toBeVisible({ timeout: 120000 })
})
