import { describe, it, expect, vi, beforeEach } from 'vitest'
import { logger } from './logger'

describe('logger', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('exposes all log levels', () => {
    expect(typeof logger.trace).toBe('function')
    expect(typeof logger.debug).toBe('function')
    expect(typeof logger.info).toBe('function')
    expect(typeof logger.warn).toBe('function')
    expect(typeof logger.error).toBe('function')
  })

  it('logs info without throwing', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    logger.info('test message', { ok: true })
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })
})