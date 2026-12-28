import type { Mounted as MountedAs, TestBody } from 'claude-code/testing'
import { expect, test } from 'claude-code/testing'

import type { StageShow } from '../hooks/scenes/draw'
import { showOf } from '../hooks/state'
import type { Scene } from '../types'

const MESSAGES = [{ role: 'user', text: 'hi', toolUses: [] }]
const STAGE = { in: 'stage' } as const

const VIEWPORT = { columns: 145, rows: 33, isFullscreen: true } as const

/** The room as measured in a real terminal of 145 x 33: 40 x 8 to float in, 11 rows for a strip. */
const BESIDE = {
  terminal: { floatRows: 8, floatColumns: 40 },
  desktop: { floatRows: 6, floatColumns: 52 },
} as const
const ABOVE = {
  hasSurvey: false,
  isCollapsed: false,
  isWorking: true,
  maxRows: 11,
  bodyColumns: 140,
  scroll: { offset: 0, bodyRows: 11 },
  view: {},
} as const

const END = { answer: 'hi', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as const

type Engine = Parameters<TestBody>[0]
type On = Parameters<TestBody>[1]
type Mounted = MountedAs<'terminal' | 'desktop', 'BesidePrompt' | 'AbovePrompt'>

const turn = ($: Engine, agentId?: string) =>
  $.turn.start({ text: '', turnId: 't', ...(agentId && { agentId }) })

/** The main agent's step, with one piece of a reply in it. */
async function step($: Engine, piece: object) {
  pieces = [piece]
  await turn($)
  const stream = $.turn.step({ turnId: 't', index: 0, model: 'm', messageCount: 1 })
  while (!(await stream.next()).done);
}

const uses = ($: Engine, name: string) => step($, { kind: 'tool', index: 0, id: 'x', name })

async function run($: Engine, result: object) {
  ran = result
  await $.tool.run({ tool: 'Bash', command: 'x', tool_use_id: 'a' } as never)
}

let pieces: object[] = []
let ran: object = {}

/** What lies beneath the mod: an engine that agrees to everything. */
function engine(on: On) {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'guardians' } }))
  on('store.get', () => ({ value: undefined }) as never)
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.step', async function* () {
    yield* pieces as never[]
    return { turnId: 't', index: 0, answer: '', toolUses: [], stopReason: null } as never
  })
  on('turn.complete', () => ({ text: '' }))
  on('tool.run', () => ran as never)
  on('session.send', () => ({ isDelivered: true }))
  on('agent.list', () => ({ value: [{ id: 'helper' }] }) as never)
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('classic.StopFailure', () => ({}))
}

const FAILED = { isError: true, result: '' }
const PASSED = { result: { stdout: '', stderr: '', interrupted: false } }
const IN_BACKGROUND = { result: { ...PASSED.result, backgroundTaskId: 'b' } }

type Animation = {
  name: string
  show: StageShow
  /** What Claude does that sets it off. */
  cause: ($: Engine, ui: Mounted, on: On) => Promise<unknown>
  /** Colours only its own props and people have. */
  colors: readonly string[]
  /** Ticks until it is at its fullest. */
  at?: number
}

const LEADER = '#DC4B4B'
const STRAW = '#8C6441'
const BUG = '#BE3C5A'
const WHITE = '#F0F0F0'
const GREEN = '#64DC82'
const RED = '#F05A64'

const ANIMATIONS: Animation[] = [
  {
    name: 'Arriving', show: 'arrive', at: 34, colors: [LEADER, STRAW],
    cause: $ => $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true }),
  },
  { name: 'Thinking', show: 'think', colors: ['#785AC8', STRAW], cause: $ => turn($) },
  { name: 'Running a command', show: 'command', colors: [LEADER, GREEN], cause: $ => uses($, 'Bash') },
  { name: 'Editing a file', show: 'edit', at: 60, colors: [GREEN], cause: $ => uses($, 'Edit') },
  { name: 'Reading or searching', show: 'read', colors: [STRAW], cause: $ => uses($, 'Grep') },
  { name: 'Browsing the web', show: 'web', colors: [WHITE], cause: $ => uses($, 'WebSearch') },
  {
    name: 'Writing a reply', show: 'reply', colors: [LEADER, WHITE],
    cause: $ => step($, { kind: 'text', index: 0, text: 'a' }),
  },
  { name: 'Compacting', show: 'compact', colors: [], cause: async () => {} },
  {
    name: 'Finished', show: 'done', at: 12, colors: [LEADER, STRAW, '#96DCA0', '#96A0FF'],
    cause: $ => $.turn.complete(END),
  },
  {
    name: 'Subagents join', show: 'helpers', colors: [LEADER, STRAW],
    cause: async $ => {
      for (const id of ['a', 'b', 'c']) await turn($, id)
    },
  },
  {
    name: 'A subagent fails', show: 'helperFail', colors: [RED],
    cause: async $ => {
      await turn($, 'a')
      await $.turn.complete({ ...END, agentId: 'a', reason: 'error' })
    },
  },
  {
    name: 'Messaging a subagent', show: 'message', at: 16, colors: [LEADER, '#FAD75A'],
    cause: $ => $.session.send({ to: 'helper', text: 'hi' } as never),
  },
  {
    name: 'Messaging a session', show: 'portal', at: 12, colors: [LEADER],
    cause: $ => $.session.send({ to: 'other', text: 'hi' } as never),
  },
  {
    name: 'Hearing from a session', show: 'letter', at: 18, colors: [],
    cause: $ => $.prompt.submit({ text: '', origin: { kind: 'peer' } } as never),
  },
  { name: 'Background command', show: 'job', colors: [], cause: $ => run($, IN_BACKGROUND) },
  {
    name: 'Background command, over', show: 'jobDone', at: 20, colors: [GREEN],
    cause: async ($, ui) => {
      await run($, IN_BACKGROUND)
      await ui.advance(6000)
      await $.prompt.submit({ text: '', origin: { kind: 'task-notification' } } as never)
    },
  },
  {
    name: 'No connection', show: 'offline', colors: [STRAW, RED],
    cause: $ => $.classic.StopFailure({ error: 'server_error' } as never),
  },
  {
    name: 'Out of usage', show: 'spent', colors: [],
    cause: $ => $.classic.StopFailure({ error: 'rate_limit' } as never),
  },
  // The butterfly.
  { name: 'Waiting for you', show: 'idle', at: 330, colors: [LEADER, '#FF8CB4'], cause: async () => {} },
  // The moon.
  { name: 'Falling asleep', show: 'idle', at: 3040, colors: [LEADER, '#EBEBC8'], cause: async () => {} },
  {
    name: 'You click', show: 'idle', at: 5, colors: [LEADER, RED],
    cause: async (_, ui) => {
      await ui.advance(300)
      const { columns, rows } = (await sizeOf(ui)).props
      await ui.pointer({ type: 'down', x: columns - 6, y: rows - 2, button: 'left' })
    },
  },
  {
    name: 'Bug attack', show: 'attack', at: 30, colors: [LEADER, STRAW, BUG],
    cause: async $ => {
      await run($, FAILED)
      await run($, PASSED)
    },
  },
]

async function sizeOf(ui: Mounted) {
  const stage = await ui.find({ key: 'stage' })

  return stage?.props as { props: { scene: Scene; columns: number; rows: number } }
}

/** One test for each animation on this surface. */
export function testAnimations(surface: keyof typeof BESIDE) {
  for (const { name, show, cause, colors, at = 24 } of ANIMATIONS) {
    test(`${surface}: ${name}`, async ($, on) => {
      let finish = () => {}
      on('session.compact', async (_, e) => {
        await new Promise<void>(resolve => (finish = resolve))
        return { messages: e.messages } as never
      })
      engine(on)
      const beside = await $.ui.mount({
        plugin: 'tiny-guardians',
        component: 'BesidePrompt',
        surface,
        viewport: VIEWPORT,
        props: { maxColumns: 20, ...BESIDE[surface], isWorking: false, view: {} },
      })
      const above = await $.ui.mount({
        plugin: 'tiny-guardians',
        component: 'AbovePrompt',
        surface,
        viewport: VIEWPORT,
        props: ABOVE,
      })
      const isStrip = surface === 'terminal' && show !== 'idle'
      const [ui, other] = (isStrip ? [above, beside] : [beside, above]) as [Mounted, Mounted]
      const compacting =
        show === 'compact' ? $.session.compact({ trigger: 'manual', messages: MESSAGES } as never) : undefined
      await ui.advance(100)
      await cause($, ui, on)
      expect(showOf((await sizeOf(ui)).props.scene)).toBe(show)
      // Never in two places at once.
      expect(await other.find({ key: 'stage' })).toBeUndefined()

      // Its frames around the fullest moment, a quarter of a second apart.
      const frames: string[] = []
      if (at > 100) await ui.advance((at - 12) * 100)
      for (let tick = at > 100 ? at - 12 : 0; tick < at + 12; tick += 2) {
        await ui.advance(200)
        frames.push(JSON.stringify(await ui.drawn(STAGE)))
      }
      expect(new Set(frames).size > 3).toBe(true)
      expect(colors.filter(color => !frames.some(frame => frame.includes(color)))).toEqual([])
      finish()
      await compacting
      await beside.unmount()
      await above.unmount()
    })
  }
}
