import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'
import type { CommandSpec } from '../discovery/command-spec'

export const BOT_MEMORY_GROUP_COMMAND_SPEC: CommandSpec = {
  path: ['bot', 'memory', 'group'],
  hidden: true,
  summary: 'Keep a note in this group, personal by default or shared by the leader',
  usage: 'orca bot memory group --topic <key> (--note <text> | --remove) [--shared] [--json]',
  allowedFlags: [...GLOBAL_FLAGS, 'topic', 'note', 'remove', 'shared'],
  booleanFlags: ['remove', 'shared']
}
