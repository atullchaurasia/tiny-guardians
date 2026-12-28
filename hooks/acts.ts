import type { Act } from '../types'

/** The act a tool is shown as, or undefined for one that changes nothing. */
export function actOf(tool: string): Act | undefined {
  if (/Todo|AskUserQuestion|PlanMode/.test(tool)) return undefined
  // Messages play when they are delivered.
  if (/SendMessage|send_message/.test(tool)) return undefined
  if (/^Web|browser|web_(search|fetch)/.test(tool)) return 'web'
  if (/^(Agent|Task|Workflow)$/.test(tool)) return 'helpers'
  if (/^(Bash|PowerShell|Monitor)$/.test(tool)) return 'command'
  if (/^(Edit|MultiEdit|Write|NotebookEdit)$/.test(tool)) return 'edit'
  if (/^(Read|Grep|Glob|LSP|ToolSearch|Skill)$/.test(tool)) return 'read'
  if (/(^|_|-)(read|search|list|get|find)/i.test(tool)) return 'read'

  return 'command'
}
