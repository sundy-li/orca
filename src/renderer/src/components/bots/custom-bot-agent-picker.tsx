import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { getAgentLabel } from '@/lib/agent-catalog/agent-catalog'
import {
  isCustomAcpAgentId,
  type CustomAcpAgentId
} from '../../../../shared/agent-launch/custom-acp/custom-acp-agent'
import type { BotAgent } from '../../../../shared/bot-types'
import type { AgentPickerChoice } from '../agent/agent-picker-search-rows'
import type { NewTabAgentMenuModel } from '../agent/launch-menu/new-tab-agent-menu-model'

function label(model: NewTabAgentMenuModel, agent: CustomAcpAgentId): string {
  return (
    (model.state === 'settled'
      ? model.customAgents?.find((row) => row.agent === agent)?.label
      : undefined) ?? getAgentLabel(agent)
  )
}

export function customBotAgentPickerChoices(
  model: NewTabAgentMenuModel,
  choices: readonly BotAgent[],
  current: BotAgent | undefined,
  select: (id: CustomAcpAgentId) => void
): AgentPickerChoice[] {
  return choices.filter(isCustomAcpAgentId).map((agent) => ({
    id: agent,
    label: label(model, agent),
    icon: <AgentIcon agent={agent} />,
    checked: current === agent,
    onSelect: () => select(agent)
  }))
}

export function customBotAgentTrigger(model: NewTabAgentMenuModel, agent: BotAgent) {
  return isCustomAcpAgentId(agent)
    ? { triggerLabel: label(model, agent), triggerIcon: <AgentIcon agent={agent} /> }
    : {}
}
