import { describe, expect, it } from 'vitest'
import { sessionHeaderMeta } from './session-header-meta'

const t = (_key: string, fallback: string) => fallback

describe('sessionHeaderMeta', () => {
  it('leaves approval to the prompt card instead of the header', () => {
    expect(
      sessionHeaderMeta({
        bot: { status: 'permission', paused: false },
        terminalSummary: 'place',
        t
      })
    ).toBe('place')
  })
})
