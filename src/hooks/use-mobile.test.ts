import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useIsMobile } from './use-mobile'

describe('useIsMobile', () => {
  const listeners = new Map<string, () => void>()

  beforeEach(() => {
    listeners.clear()
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: (_: string, cb: () => void) => listeners.set(query, cb),
      removeEventListener: vi.fn(),
    }))
    vi.stubGlobal('innerWidth', 1024)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns false on desktop width', () => {
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(false)
  })

  it('returns true when viewport is narrow', () => {
    vi.stubGlobal('innerWidth', 500)
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(true)
  })

  it('updates when media query changes', () => {
    const { result } = renderHook(() => useIsMobile())
    vi.stubGlobal('innerWidth', 400)
    act(() => {
      listeners.forEach(cb => cb())
    })
    expect(result.current).toBe(true)
  })
})