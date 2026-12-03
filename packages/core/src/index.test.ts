import { expect, test } from 'vitest'
import { CORE_VERSION } from './index.js'

test('exposes a core version', () => {
  expect(CORE_VERSION).toMatch(/^\d+\.\d+\.\d+$/)
})
