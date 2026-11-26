import type { BotRowStatus } from '../../../src/shared/bots/bot-row-status'
import { botStatusLine } from '../bots/host-bot-row-facts'
import type { BotChatTranslate } from '../../../src/shared/bots/bot-chat-tree'

/** The line under the session title: a bot's state, else the connection/place summary. */
export function sessionHeaderMeta({
  bot,
  terminalSummary,
  t
}: {
  bot: { status: BotRowStatus; paused: boolean } | null
  terminalSummary: string
  t: BotChatTranslate
}): string {
  // The Allow/Deny card above the composer is the one approval surface; the header never echoes it.
  if (!bot || (bot.status === 'permission' && !bot.paused)) {
    return terminalSummary
  }
  return botStatusLine(bot.status, bot.paused, t)
}
