import { AtSign, Crown, Users } from 'lucide-react-native'
import { botFailureMessage } from './bot-failure-message'
import { MobileBotAvatar } from './MobileBotAvatar'
import { mobileBotAvatarSource } from './host-bot-row-facts'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { ActionSheetModal } from '../components/sheets/ActionSheetModal'
import { botGroupRoom, type BotGroup } from '../../../src/shared/bots/bot-group'
import type { BotGroupTranscriptAction } from '../../../src/shared/bots/bot-group-transcript'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import { groupUpdate } from './bot-group-operations'
import type { PhoneBot } from './host-bots-operations'

/** Who answers the owner's posts: one member, all of them, or only who's mentioned. */
export function MobileBotGroupRepliesSheet({
  visible,
  group,
  threadId,
  bots,
  client,
  apply,
  onError,
  onClose
}: {
  visible: boolean
  group: BotGroup
  /** The room the sheet opened in, whose members the saved group is read for. */
  threadId: string | undefined
  bots: readonly PhoneBot[]
  client: RpcClient
  apply: (action: BotGroupTranscriptAction) => void
  onError: (message: string) => void
  onClose: () => void
}) {
  const t = useMobileTranslation()
  const mode = group.replyMode
  const members = bots.filter((bot) => group.members.some((member) => member.botId === bot.id))
  const choose = async (replyMode: BotGroup['replyMode']) => {
    try {
      const result = groupUpdate.interpret(
        await groupUpdate.request(client, {
          groupId: group.id,
          revision: group.revision,
          replyMode
        })
      )
      apply({ kind: 'group', group: botGroupRoom(result.group, threadId) })
      onClose()
    } catch (error) {
      onError(botFailureMessage(error) ?? String(error))
    }
  }
  return (
    <ActionSheetModal
      visible={visible}
      title={t('bots.groups.whoAnswers', 'Who answers your messages')}
      message={t(
        'bots.groups.leaderHint',
        'The leader coordinates tasks and summarizes replies. @mentions still go directly to members.'
      )}
      actions={[
        ...members.map((bot) => ({
          id: `bot:${bot.id}`,
          label: bot.name,
          renderIcon: () => <MobileBotAvatar avatar={mobileBotAvatarSource(bot)} size={20} />,
          checked: mode.kind === 'bot' && !mode.leader && mode.botId === bot.id,
          onPress: () => void choose({ kind: 'bot', botId: bot.id }),
          skipAutoClose: true
        })),
        ...members.map((bot) => ({
          id: `leader:${bot.id}`,
          label: `${t('bots.groups.leader', 'Group leader')} · ${bot.name}`,
          icon: Crown,
          disabled: bot.paused,
          checked: mode.kind === 'bot' && mode.leader === true && mode.botId === bot.id,
          onPress: () => void choose({ kind: 'bot', botId: bot.id, leader: true }),
          skipAutoClose: true
        })),
        {
          label: t('bots.groups.allBots', 'All bots'),
          icon: Users,
          checked: mode.kind === 'all',
          onPress: () => void choose({ kind: 'all' }),
          skipAutoClose: true
        },
        {
          label: t('bots.groups.onlyWhenMentioned', 'Only when mentioned'),
          icon: AtSign,
          checked: mode.kind === 'mentions',
          onPress: () => void choose({ kind: 'mentions' }),
          skipAutoClose: true
        }
      ]}
      onClose={onClose}
    />
  )
}
