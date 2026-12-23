import { botErrorText } from './bot-presentation'
import { callBotGroupRpc } from '@/lib/bot-group-rpc'
import { useTranslate } from '@/i18n/use-translate'
import { useState } from 'react'
import { AtSign, ChevronDown, Crown, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup, BotGroupReplyMode } from '../../../../shared/bots/bot-group'
import { toast } from 'sonner'
import { BotAvatar } from './BotAvatar'

function replyModeValue(mode: BotGroupReplyMode): string {
  return mode.kind === 'bot' ? `${mode.leader ? 'leader' : 'bot'}:${mode.botId}` : mode.kind
}

export function BotGroupReplyPicker({
  group,
  bots,
  label,
  onChange
}: {
  group: BotGroup
  bots: readonly Bot[]
  label: string
  onChange: (group: BotGroup) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const mode = group.replyMode
  const choose = async (replyMode: BotGroupReplyMode) => {
    if (saving || replyModeValue(replyMode) === replyModeValue(mode)) {
      return
    }
    setSaving(true)
    try {
      const result = await callBotGroupRpc<{ group: BotGroup }>(group, 'bots.groups.update', {
        groupId: group.id,
        revision: group.revision,
        replyMode
      })
      // The host's bots-changed refreshes the catalog; the room takes the result now so its next send carries the new revision.
      onChange(result.group)
    } catch (error) {
      toast.error(botErrorText(error))
    }
    setSaving(false)
  }
  return (
    <DropdownMenu open={open} onOpenChange={(next) => setOpen(next && !saving)}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="xs"
          aria-disabled={saving}
          aria-busy={saving}
          aria-label={t('bots.groups.repliesValue', 'Replies: {{value0}}', {
            value0: label
          })}
          className="max-w-64"
        >
          <span className="text-chat-foreground-faint">
            {t('bots.groups.repliesPrefix', 'Replies:')}
          </span>
          <span className="truncate text-chat-foreground" title={label}>
            {label}
          </span>
          {saving ? (
            <span className="inline-flex shrink-0 transition-opacity delay-200 duration-0 starting:opacity-0">
              <LoadingSpinner className="size-3" />
            </span>
          ) : (
            <ChevronDown className="size-3" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="top"
        collisionPadding={8}
        className="w-64 max-w-[calc(100vw-1rem)]"
      >
        <DropdownMenuLabel>
          {t('bots.groups.whoAnswers', 'Who replies by default')}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={replyModeValue(mode)}>
          <DropdownMenuRadioItem
            value="all"
            indicator="check"
            onSelect={() => void choose({ kind: 'all' })}
          >
            <Users className="size-5 p-0.5 text-muted-foreground" />
            {t('bots.groups.allBots', 'All bots')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem
            value="mentions"
            indicator="check"
            onSelect={() => void choose({ kind: 'mentions' })}
          >
            <AtSign className="size-5 p-0.5 text-muted-foreground" />
            {t('bots.groups.onlyWhenMentioned', 'Only when mentioned')}
          </DropdownMenuRadioItem>
          {bots.length ? <DropdownMenuSeparator /> : null}
          {bots.map((bot) => (
            <DropdownMenuRadioItem
              key={bot.id}
              value={`bot:${bot.id}`}
              textValue={bot.name}
              indicator="check"
              onSelect={() => void choose({ kind: 'bot', botId: bot.id })}
            >
              <BotAvatar bot={bot} className="size-5" />
              <span className="truncate" title={bot.name}>
                {bot.name}
              </span>
            </DropdownMenuRadioItem>
          ))}
          {bots.length ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>{t('bots.groups.leader', 'Group leader')}</DropdownMenuLabel>
            </>
          ) : null}
          {bots.map((bot) => (
            <DropdownMenuRadioItem
              key={`leader:${bot.id}`}
              value={`leader:${bot.id}`}
              textValue={bot.name}
              indicator="check"
              disabled={bot.paused}
              aria-label={t('bots.groups.leaderFor', 'Group leader: {{name}}', {
                name: bot.name
              })}
              onSelect={() => void choose({ kind: 'bot', botId: bot.id, leader: true })}
            >
              <Crown className="size-5 p-0.5 text-muted-foreground" />
              <span className="truncate" title={bot.name}>
                {bot.name}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {bots.length ? (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">
            {t(
              'bots.groups.leaderHint',
              'The leader coordinates tasks and summarizes replies. @mentions still go directly to members.'
            )}
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
