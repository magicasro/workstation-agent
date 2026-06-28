import { describe, it, expect } from 'vitest'
import { render, screen } from './test-utils'

describe('test-utils render wrapper', () => {
  it('wraps components with providers', () => {
    render(<p>Provider smoke test</p>)
    expect(screen.getByText('Provider smoke test')).toBeInTheDocument()
  })
})