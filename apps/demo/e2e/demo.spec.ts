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

test('move history navigates and undoes', async ({ page }) => {
  await page.goto('/dots-and-boxes/')
  await page.getByTestId('setup-rows').fill('2')
  await page.getByTestId('setup-cols').fill('2')
  await page.getByTestId('setup-slot-b').selectOption('human')
  await page.getByTestId('setup-start').click()
  await page.getByTestId('line-0-0-up-hit').click()
  await page.getByTestId('line-0-0-left-hit').click()
  await expect(page.getByTestId('move-counter')).toHaveText('Move 2 of 2')
  await page.getByTestId('nav-back').click()
  await expect(page.getByTestId('move-counter')).toHaveText('Move 1 of 2')
  await expect(page.locator('.line-drawn')).toHaveCount(1)
  await page.getByTestId('nav-forward').click()
  await expect(page.getByTestId('move-counter')).toHaveText('Move 2 of 2')
  await page.getByTestId('nav-undo').click()
  await expect(page.getByTestId('move-counter')).toHaveText('Move 1 of 1')
})

test('AI reasoning modal opens and closes', async ({ page }) => {
  await page.goto('/dots-and-boxes/')
  await page.getByTestId('setup-slot-b-info').click()
  await expect(page.getByTestId('ai-modal')).toContainText('Smart Greedy')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('ai-modal')).toBeHidden()
})

test('shared links restore the position', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/dots-and-boxes/')
  await page.getByTestId('setup-rows').fill('2')
  await page.getByTestId('setup-cols').fill('2')
  await page.getByTestId('setup-slot-b').selectOption('human')
  await page.getByTestId('setup-start').click()
  await page.getByTestId('line-0-0-up-hit').click()
  await page.getByTestId('copy-link').click()
  const url = await page.evaluate(() => navigator.clipboard.readText())
  await page.goto(url)
  await expect(page.locator('.line-drawn')).toHaveCount(1)
  await expect(page.getByTestId('move-counter')).toHaveText('Move 1 of 1')
})
