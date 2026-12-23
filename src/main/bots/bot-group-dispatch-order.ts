import type { BotGroup, BotGroupMessage } from '../../shared/bots/bot-group'
import { groupLeaderId } from '../../shared/bots/bot-group-leader'
import type { GroupPeerScope } from './bot-group-peer-requests'
import type { BotGroupRuntime } from './bot-group-runtime'

export function groupRequestDispatch(scope: GroupPeerScope) {
  const leaderId = groupLeaderId(scope.group)
  return {
    group: {
      id: scope.group.id,
      ...(leaderId ? { leaderId } : {}),
      rootRequestId: scope.rootRequestId,
      rootSequence: scope.rootSequence,
      sourceSessionId: scope.source.sessionId,
      targetSessionId: scope.target.sessionId
    },
    priority: !leaderId
      ? undefined
      : leaderId === scope.source.botId
        ? ('high' as const)
        : ('normal' as const)
  }
}

/** Replies belong to the requester, not the member sending the result. */
export function groupDispatchOrder(
  group: BotGroup,
  message: BotGroupMessage,
  recipientId: string
): 'leader' | 'peer' | undefined {
  const leader = groupLeaderId(group)
  if (!leader || message.fromItems || message.fromReports) {
    return undefined
  }
  if (message.author.kind === 'owner') {
    return recipientId === leader ? 'leader' : undefined
  }
  return (message.requester?.id ?? recipientId) === leader ? 'leader' : 'peer'
}

export function groupMailOrder(
  groups: BotGroupRuntime,
  sessionId: string,
  operationId: string
): 'leader' | 'peer' | undefined {
  const line = groups.store.operationMessage(operationId)
  const turn = line?.turns.find(
    (item) => item.sessionId === sessionId && item.operationId === operationId
  )
  if (!line || !turn) {
    return undefined
  }
  return groupDispatchOrder(groups.store.get(line.groupId), line, turn.botId)
}
