import { describe, it, expect } from 'vitest'
import { availableLanguages, isRTL } from './config'

describe('i18n config', () => {
  it('lists bundled languages', () => {
    expect(availableLanguages).toContain('en')
    expect(availableLanguages).toContain('fr')
    expect(availableLanguages).toContain('ar')
  })

  it('detects RTL languages', () => {
    expect(isRTL('ar')).toBe(true)
    expect(isRTL('he')).toBe(true)
    expect(isRTL('en')).toBe(false)
    expect(isRTL('fr')).toBe(false)
  })
})