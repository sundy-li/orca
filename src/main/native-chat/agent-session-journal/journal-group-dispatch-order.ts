import type Database from '../../sqlite/sync-database'
import {
  queuedMessageMovePlan,
  type QueuedMessageMoveHeader
} from './queued-messages/queued-message-move'
import type { JournalDomainQueuePlacement } from './journal-domain-queue-command'

/** Move only across a trailing run of ordinary peer requests. User input, edits and earlier leaders stay put. */
export function placeGroupLeader(
  db: Database.Database,
  target: { sessionId: string; epoch: string },
  incoming: QueuedMessageMoveHeader,
  now: number
): { position: number; placements: JournalDomainQueuePlacement[] } {
  const rows = db
    .prepare(`SELECT card.message_id, card.position, card.state,
    json_extract(card.payload_json, '$.groupPeer') AS peer,
    EXISTS(SELECT 1 FROM journal_edit_leases AS lease WHERE lease.session_id=card.session_id
      AND lease.epoch=card.epoch AND lease.message_id=card.message_id
      AND lease.card_revision=card.revision AND lease.expires_at>?) AS editing
    FROM journal_queue_cards AS card WHERE card.session_id=? AND card.epoch=?
      AND card.state IN ('waiting','returned') ORDER BY card.position DESC, card.message_id DESC`)
    .all(now, target.sessionId, target.epoch)
  const peers: QueuedMessageMoveHeader[] = []
  for (const row of rows) {
    if (!row.peer || row.editing || row.state !== 'waiting') {
      break
    }
    peers.push({
      messageId: String(row.message_id),
      position: Number(row.position),
      state: 'waiting'
    })
  }
  const first = peers.at(-1)
  if (!first) {
    return { position: incoming.position, placements: [] }
  }
  const plan = queuedMessageMovePlan([...peers.toReversed(), incoming], {
    messageId: incoming.messageId,
    beforeMessageId: first.messageId
  })
  const placements = plan.changes.flatMap(({ messageId, change }) =>
    messageId !== incoming.messageId && change?.op === 'moved'
      ? [{ messageId, position: change.position }]
      : []
  )
  return { position: first.position, placements }
}
