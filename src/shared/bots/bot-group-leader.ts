import type { BotGroup } from './bot-group'
import { BotFailureError } from './bot-failure-copy'

/** The member that coordinates the room, when its default replier is set as the group leader. */
export function groupLeaderId(group: Pick<BotGroup, 'replyMode'>): string | undefined {
  const mode = group.replyMode
  return mode.kind === 'bot' && mode.leader ? mode.botId : undefined
}

/** A chosen default replier is one of this computer's members; a leader must also be active. */
export function assertGroupReplier(
  mode: BotGroup['replyMode'],
  bots: readonly { id: string; paused: boolean }[]
): void {
  if (mode.kind !== 'bot') {
    return
  }
  // A remote member answers when mentioned or in "all"; the default stays on this computer.
  const replier = bots.find((bot) => bot.id === mode.botId)
  if (!replier) {
    throw new BotFailureError('groupReplierGone')
  }
  if (mode.leader && replier.paused) {
    throw new BotFailureError('groupBotUnavailable')
  }
}
