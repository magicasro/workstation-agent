import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

describe('UPDATER_ENABLED', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is false when VITE_ENABLE_UPDATER is not set', async () => {
    vi.stubEnv('VITE_ENABLE_UPDATER', '')
    const { UPDATER_ENABLED } = await import('./updater-config')
    expect(UPDATER_ENABLED).toBe(false)
  })

  it('is true when VITE_ENABLE_UPDATER is true', async () => {
    vi.stubEnv('VITE_ENABLE_UPDATER', 'true')
    const { UPDATER_ENABLED } = await import('./updater-config')
    expect(UPDATER_ENABLED).toBe(true)
  })
})