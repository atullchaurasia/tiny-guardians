import type { StageShow } from './draw'

export type Number = {
  name: string
  show: StageShow
  ticks: number
  /** The tick it starts from, where the show has something to wait for. */
  from?: number
  helpers?: number
  isClicked?: true
}

/** Everything the team can do, one after the other, for `/guardians demo`. */
export const PROGRAM: readonly Number[] = [
  { name: 'Arriving', show: 'arrive', ticks: 48 },
  { name: 'Thinking', show: 'think', ticks: 40 },
  { name: 'Running a command', show: 'command', ticks: 48 },
  { name: 'Editing a file', show: 'edit', ticks: 60 },
  { name: 'Reading or searching', show: 'read', ticks: 40 },
  { name: 'Browsing the web', show: 'web', ticks: 40 },
  { name: 'Writing a reply', show: 'reply', ticks: 60 },
  { name: 'Compacting', show: 'compact', ticks: 48 },
  { name: 'Finished', show: 'done', ticks: 32 },
  { name: 'Subagents join', show: 'helpers', ticks: 60, helpers: 3 },
  { name: 'A subagent fails', show: 'helperFail', ticks: 52 },
  { name: 'Messaging a subagent', show: 'message', ticks: 48 },
  { name: 'Messaging a session', show: 'portal', ticks: 44 },
  { name: 'Hearing from a session', show: 'letter', ticks: 44 },
  { name: 'Background command', show: 'job', ticks: 36 },
  { name: 'Background command', show: 'jobDone', ticks: 30 },
  { name: 'No connection', show: 'offline', ticks: 40 },
  { name: 'Out of usage', show: 'spent', ticks: 50 },
  { name: 'Waiting for you', show: 'idle', ticks: 70, from: 300 },
  { name: 'Falling asleep', show: 'asleep', ticks: 50 },
  { name: 'You click', show: 'idle', ticks: 24, isClicked: true },
  { name: 'Bug attack', show: 'attack', ticks: 76 },
]
