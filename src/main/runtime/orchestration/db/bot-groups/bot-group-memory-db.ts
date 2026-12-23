import type { OrchestrationDbConnection } from '../orchestration-db'

export type BotGroupMemoryNote = { topic: string; note: string }

export function ensureBotGroupMemoryTable(db: OrchestrationDbConnection): void {
  db.db.exec(`CREATE TABLE IF NOT EXISTS bot_group_memory (
    group_id TEXT NOT NULL, owner TEXT NOT NULL, topic TEXT NOT NULL, note TEXT NOT NULL,
    PRIMARY KEY(group_id, owner, topic))`)
}

function listBotGroupMemory(
  this: OrchestrationDbConnection,
  groupId: string,
  owner: string,
  limit: number
): BotGroupMemoryNote[] {
  return this.db
    .prepare(
      'SELECT topic, note FROM bot_group_memory WHERE group_id=? AND owner=? ORDER BY topic LIMIT ?'
    )
    .all(groupId, owner, limit)
    .map((row) => ({ topic: String(row.topic), note: String(row.note) }))
}

/** Upserts a topic, or removes it when `note` is null; refuses past `limit` topics per owner. */
function writeBotGroupMemory(
  this: OrchestrationDbConnection,
  input: { groupId: string; owner: string; topic: string; note: string | null; limit: number }
): 'saved' | 'removed' | 'full' {
  const { groupId, owner, topic, note, limit } = input
  if (note === null) {
    this.db
      .prepare('DELETE FROM bot_group_memory WHERE group_id=? AND owner=? AND topic=?')
      .run(groupId, owner, topic)
    return 'removed'
  }
  const known = this.db
    .prepare('SELECT 1 FROM bot_group_memory WHERE group_id=? AND owner=? AND topic=?')
    .get(groupId, owner, topic)
  const full = this.db
    .prepare('SELECT 1 FROM bot_group_memory WHERE group_id=? AND owner=? LIMIT 1 OFFSET ?')
    .get(groupId, owner, limit - 1)
  if (!known && full) {
    return 'full'
  }
  this.db
    .prepare(`INSERT INTO bot_group_memory(group_id, owner, topic, note) VALUES (?, ?, ?, ?)
      ON CONFLICT(group_id, owner, topic) DO UPDATE SET note=excluded.note`)
    .run(groupId, owner, topic, note)
  return 'saved'
}

export const botGroupMemoryDbMethods = { listBotGroupMemory, writeBotGroupMemory }
