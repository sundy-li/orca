import { expect, it } from 'vitest'
import Database from '../../sqlite/sync-database'
import { ensureAgentSessionAttachmentClaimTables } from '../agent-session-attachments/agent-session-attachment-claims'
import { applyJournalDomainQueueCommand } from './journal-domain-queue-command'
import { readJournalDomainQueueList } from './journal-domain-queue-reads'
import { migrateJournalDomainSchema } from './journal-domain-schema'

it('lets leaders pass waiting peers once, preserving owner barriers and FIFO within each tier', () => {
  const db = new Database(':memory:')
  const target = { sessionId: 'bot-group-member-dev', epoch: 'e' }
  try {
    migrateJournalDomainSchema(db)
    ensureAgentSessionAttachmentClaimTables(db)
    db.prepare(
      `INSERT INTO journal_chat_state(workspace_id, session_id, epoch, last_sequence, highest_fence) VALUES('workspace', ?, ?, 0, 1)`
    ).run(target.sessionId, target.epoch)
    const add = (messageId: string, groupOrder?: 'leader' | 'peer') =>
      applyJournalDomainQueueCommand(
        db,
        '',
        target,
        {
          kind: 'queue-insert',
          input: {
            messageId,
            groupOrder,
            body: { kind: 'message', role: 'user', blocks: [{ type: 'text', text: messageId }] }
          }
        },
        1
      )
    db.exec('BEGIN IMMEDIATE')
    add('earlier', 'peer')
    add('owner')
    add('peer-1', 'peer')
    add('leader-1', 'leader')
    add('peer-2', 'peer')
    add('leader-2', 'leader')
    add('leader-1', 'leader')
    db.exec('COMMIT')
    expect(readJournalDomainQueueList(db, target).map(({ messageId }) => messageId)).toEqual([
      'earlier',
      'owner',
      'leader-1',
      'leader-2',
      'peer-1',
      'peer-2'
    ])
  } finally {
    db.close()
  }
})
