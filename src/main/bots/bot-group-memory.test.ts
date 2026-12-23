import { expect, it } from 'vitest'
import type { BotGroup } from '../../shared/bots/bot-group'
import SyncDatabase from '../sqlite/sync-database'
import { BotGroupStore } from './bot-group-store'
import { groupMemoryRules, writeGroupMemory } from './bot-group-memory'

it('scopes notes by group and bot and checks leadership at each write', () => {
  const db = new SyncDatabase(':memory:')
  try {
    const store = new BotGroupStore(db)
    const group: BotGroup = {
      id: 'a',
      name: 'Release',
      hostId: 'local',
      revision: 1,
      folder: '/work/release',
      folderWorkspaceId: 'folder:release',
      createdAt: 0,
      members: [
        { botId: 'dev', sessionId: 'dev-a' },
        { botId: 'pm', sessionId: 'pm-a' }
      ],
      replyMode: { kind: 'bot', botId: 'pm', leader: true }
    }
    store.put(group)
    store.put({
      ...group,
      id: 'b',
      members: [{ botId: 'dev', sessionId: 'dev-b' }],
      replyMode: { kind: 'all' }
    })
    const shared = { callerSessionId: 'pm-a', shared: true, topic: 'stack', note: 'team-note' }
    writeGroupMemory(store, 'pm', shared)
    writeGroupMemory(store, 'dev', {
      ...shared,
      callerSessionId: 'dev-a',
      shared: false,
      note: 'dev-note'
    })
    const reopened = new BotGroupStore(db)
    const view = groupMemoryRules(reopened, 'dev', 'dev-a')
    expect(view).toContain('team-note')
    expect(view).toContain('dev-note')
    expect(groupMemoryRules(reopened, 'pm', 'pm-a')).not.toContain('dev-note')
    expect(groupMemoryRules(reopened, 'dev', 'dev-b')).not.toMatch(/team-note|dev-note/)
    expect(() => writeGroupMemory(reopened, 'dev', shared)).toThrow(/current group/)
    reopened.put({ ...group, replyMode: { kind: 'bot', botId: 'dev', leader: true } })
    expect(() => writeGroupMemory(reopened, 'pm', shared)).toThrow(/leader/)
    reopened.deleteGroup('a')
    expect(db.prepare('SELECT * FROM bot_group_memory').all()).toEqual([])
  } finally {
    db.close()
  }
})
