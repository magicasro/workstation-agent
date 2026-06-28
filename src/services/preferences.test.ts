import { describe, it, expect } from 'vitest'
import { preferencesQueryKeys } from './preferences'

describe('preferences service', () => {
  describe('preferencesQueryKeys', () => {
    it('defines root key', () => {
      expect(preferencesQueryKeys.all).toEqual(['preferences'])
    })

    it('builds preferences query key from root', () => {
      expect(preferencesQueryKeys.preferences()).toEqual(['preferences'])
    })
  })
})