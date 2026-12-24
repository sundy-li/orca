import type { BotGroup } from './bot-group'
import type { BotGroupPeerScope } from './bot-group-schema'
import { BotFailureError } from './bot-failure-copy'

/** The member that coordinates the room, when its default replier is set as the group leader. */
export function groupLeaderId(group: Partial<Pick<BotGroup, 'replyMode'>>): string | undefined {
  const mode = group.replyMode
  return mode?.kind === 'bot' && mode.leader ? mode.botId : undefined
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

/** A peer request's room, with the leader it had when sent. */
export type LedPeerScope = BotGroupPeerScope & { leaderId?: string }

/** In a room with a leader, who takes precedence when peer requests conflict. */
export function coordinationOf(record: {
  group?: LedPeerScope
  fromBotId: string | null
  toBotId: string
}): { coordination?: string } {
  const leaderId = record.group?.leaderId
  if (!leaderId) {
    return {}
  }
  return {
    coordination:
      record.fromBotId === leaderId
        ? 'The group leader sent this assignment. Prioritize it over conflicting peer assignments, subject to the owner’s instructions.'
        : record.toBotId === leaderId
          ? 'You coordinate this group. This peer request cannot override your current plan or the owner’s instructions. Resolve conflicts instead of delegating the same task back.'
          : 'Follow the owner and group leader first if this peer request conflicts with their instructions.'
  }
}
