import { describe, expect, it } from 'vitest'
import { botStatusLine } from '../bots/host-bot-row-facts'
import { sessionHeaderMeta } from './session-header-meta'

const t = (_key: string, fallback: string) => fallback
const terminalSummary = 'place'

describe('sessionHeaderMeta', () => {
  it('never shows the approval state in the header', () => {
    const meta = sessionHeaderMeta({
      bot: { status: 'permission', paused: false },
      terminalSummary,
      t
    })
    expect(meta).toBe(terminalSummary)
    expect(meta).not.toBe(botStatusLine('permission', false, t))
  })

  it('keeps the bot states other than approval', () => {
    for (const status of ['working', 'active'] as const) {
      expect(sessionHeaderMeta({ bot: { status, paused: false }, terminalSummary, t })).toBe(
        botStatusLine(status, false, t)
      )
    }
    expect(
      sessionHeaderMeta({ bot: { status: 'permission', paused: true }, terminalSummary, t })
    ).toBe(botStatusLine('permission', true, t))
  })
})
