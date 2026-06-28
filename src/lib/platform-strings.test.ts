import { describe, it, expect } from 'vitest'
import { formatShortcut, getPlatformStrings } from './platform-strings'

describe('getPlatformStrings', () => {
  it('returns macOS strings by default', () => {
    expect(getPlatformStrings(undefined).revealInFileManager).toBe(
      'Reveal in Finder'
    )
  })

  it('returns Windows strings on windows', () => {
    expect(getPlatformStrings('windows').fileManagerName).toBe('Explorer')
  })

  it('returns Linux strings on linux', () => {
    expect(getPlatformStrings('linux').preferencesLabel).toBe('Preferences')
  })
})

describe('formatShortcut', () => {
  it('formats macOS modifier shortcut', () => {
    expect(formatShortcut('macos', 'K')).toBe('⌘K')
  })

  it('formats Windows modifier shortcut', () => {
    expect(formatShortcut('windows', 'K')).toBe('Ctrl+K')
  })

  it('formats function keys without modifiers', () => {
    expect(formatShortcut('macos', 'F1', [])).toBe('F1')
  })
})