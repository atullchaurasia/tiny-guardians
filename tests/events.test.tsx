import { expect, test } from 'claude-code/testing'

import { PROGRAM } from '../hooks/scenes/program'
import { showOf } from '../hooks/state'
import type { Scene } from '../types'

const BESIDE = {
  plugin: 'tiny-guardians',
  component: 'BesidePrompt',
  surface: 'terminal',
  props: { maxColumns: 20, floatRows: 20, floatColumns: 120, isWorking: false, view: {} },
} as const
const STAGE = { in: 'stage' } as const

type Drawn = { find: (q: { key: string }) => Promise<{ props?: unknown } | undefined> }

async function act(ui: Drawn): Promise<string> {
  const stage = await ui.find({ key: 'stage' })

  return showOf((stage?.props as { props: { scene: Scene } }).props.scene)
}

const END = { answer: 'hi', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as const

test('a turn is acted out, and every result passes unchanged', async ($, on) => {
  const chunks = [
    { kind: 'thinking', index: 0, text: 'hm' },
    { kind: 'text', index: 1, text: 'a' },
    { kind: 'text', index: 1, text: 'b' },
    { kind: 'tool', index: 2, id: 'x', name: 'Edit' },
  ] as const
  const result = { turnId: 't', index: 0, answer: 'ab', toolUses: [], stopReason: null }
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.step', async function* () {
    yield* chunks
    return result as never
  })
  on('turn.complete', () => ({ text: 'beneath' }))
  const ui = await $.ui.mount(BESIDE)
  expect(await act(ui)).toBe('idle')

  expect(await $.turn.start({ text: 'secret', turnId: 't' })).toEqual({ turnId: 't' })
  expect(await act(ui)).toBe('think')

  const seen: unknown[] = []
  const acts: string[] = []
  const stream = $.turn.step({ turnId: 't', index: 0, model: 'm', messageCount: 1 })
  let step = await stream.next()
  while (!step.done) {
    seen.push(step.value)
    acts.push(await act(ui))
    step = await stream.next()
  }
  expect(seen).toMatchObject([...chunks])
  expect(acts).toEqual(['think', 'reply', 'reply', 'edit'])
  expect(step.value).toMatchObject({ answer: 'ab' })

  expect(await $.turn.complete(END)).toMatchObject({ text: 'beneath' })
  expect(await act(ui)).toBe('done')

  // The stage says when the cheer is over.
  await ui.advance(5000)
  expect(await act(ui)).toBe('idle')
  await ui.unmount()
})

test('a subagent joins and leaves, and its steps do not move the lead', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  const ui = await $.ui.mount(BESIDE)

  await $.turn.start({ text: '', turnId: 't', agentId: 'a' })
  expect(await act(ui)).toBe('helpers')
  await $.turn.complete({ ...END, agentId: 'a' })
  expect(await act(ui)).toBe('idle')

  await $.turn.start({ text: '', turnId: 'u', agentId: 'b' })
  await $.turn.complete({ ...END, agentId: 'b', reason: 'error' })
  expect(await act(ui)).toBe('helperFail')
  await ui.unmount()
})

test('a refused load changes nothing', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('session.load', () => ({ skip: 'no' }))
  const ui = await $.ui.mount(BESIDE)
  await $.turn.start({ text: '', turnId: 't' })

  expect(await $.session.load({ messages: [] })).toEqual({ skip: 'no' })
  expect(await act(ui)).toBe('think')
  await ui.unmount()
})

test('props step aside for text beneath them', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  const ui = await $.ui.mount({ ...BESIDE, surface: 'desktop' })
  await ui.resize({ columns: 96, rows: 12 })
  await $.turn.start({ text: '', turnId: 't' })
  await ui.advance(1000)
  // The thought bubble.
  expect(JSON.stringify(await ui.drawn(STAGE))).toContain('#785AC8')

  await ui.setBeneath([{ x: 0, y: 3, columns: 60, rows: 1, kind: 'conversation' }])
  await ui.advance(500)
  const alone = JSON.stringify(await ui.drawn(STAGE))
  expect(alone.includes('#785AC8')).toBe(false)
  expect(alone).toContain('#FAD75A')
  await ui.unmount()
})

test('they stand on a line of text at their feet, not in front of it', async $ => {
  const ui = await $.ui.mount({ ...BESIDE, surface: 'desktop' })
  await ui.resize({ columns: 48, rows: 8 })
  await ui.advance(200)
  const lowest = async () => {
    const drawn = JSON.stringify(await ui.drawn(STAGE))
    const tops = [...drawn.matchAll(/"top":([\d.]+)/g)].map(m => Number(m[1]))
    return Math.max(...tops)
  }
  expect((await lowest()) >= 7).toBe(true)

  await ui.setBeneath([{ x: 30, y: 7, columns: 18, rows: 1, kind: 'conversation' }])
  await ui.advance(1500)
  expect((await lowest()) < 7).toBe(true)

  await ui.setBeneath([{ x: 0, y: 0, columns: 48, rows: 8, kind: 'conversation' }])
  await ui.advance(1500)
  expect((await lowest()) >= 7).toBe(true)
  await ui.unmount()
})

test('text at their feet does not take the props away', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  const ui = await $.ui.mount({ ...BESIDE, surface: 'desktop' })
  await ui.resize({ columns: 48, rows: 8 })
  await ui.setBeneath([
    { x: 30, y: 6, columns: 18, rows: 1, kind: 'conversation' },
    { x: 30, y: 7, columns: 18, rows: 1, kind: 'conversation' },
  ])
  await $.turn.start({ text: '', turnId: 't' })
  await ui.advance(3000)
  // The thought bubble.
  expect(JSON.stringify(await ui.drawn(STAGE))).toContain('#785AC8')
  await ui.unmount()
})

test('the strip is there only while something goes on, and only with room', async ($, on) => {
  on('store.set', () => ({ value: undefined }) as never)
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  const mount = (columns: number, rows: number) =>
    $.ui.mount({
      plugin: 'tiny-guardians',
      component: 'AbovePrompt',
      surface: 'terminal',
      viewport: { columns, rows, isFullscreen: true },
      props: {
        hasSurvey: false,
        isCollapsed: false,
        isWorking: false,
        maxRows: Math.floor(rows / 2) - 5,
        bodyColumns: columns - 5,
        scroll: { offset: 0, bodyRows: Math.floor(rows / 2) - 5 },
        view: {},
      },
    })
  const big = await mount(145, 33)
  const low = await mount(145, 24)
  const isThere = async (ui: Drawn) => (await ui.find({ key: 'stage' })) !== undefined

  expect(await isThere(big)).toBe(false)
  await $.turn.start({ text: '', turnId: 't' })
  expect(await isThere(big)).toBe(true)
  expect(await isThere(low)).toBe(false)

  await $.command.run({
    command: 'guardians',
    args: 'calm',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: true, columns: 145 },
  } as never)
  expect(await isThere(big)).toBe(false)
  await big.unmount()
  await low.unmount()
})

test('a failed command brings a bug, a good one the fight', async ($, on) => {
  let answer: object = { isError: true, result: 'secret' }
  on('tool.run', () => answer as never)
  const ui = await $.ui.mount(BESIDE)
  const run = (agentId?: string) =>
    $.tool.run({ tool: 'Bash', command: 'x', tool_use_id: 'a', ...(agentId && { agentId }) } as never)
  const bug = async () => {
    const stage = await ui.find({ key: 'stage' })
    return (stage?.props as { props: { scene: { bug: number } } }).props.scene.bug
  }

  await run('helper')
  expect(await bug()).toBe(0)
  expect(await run()).toMatchObject(answer)
  expect(await bug()).toBe(1)

  answer = { result: { stdout: '', stderr: '', interrupted: true } }
  await run()
  expect(await bug()).toBe(1)
  answer = { result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'b' } }
  await run()
  expect(await bug()).toBe(1)

  answer = { result: { stdout: 'ok', stderr: '', interrupted: false } }
  expect(await run()).toMatchObject(answer)
  expect(await act(ui)).toBe('attack')
  await ui.advance(9000)
  expect(await act(ui)).toBe('idle')
  await ui.unmount()
})

test('they arrive when the session starts', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  const start = { cwd: '/', surface: 'terminal', isInteractive: true } as const
  expect(await $.session.start(start)).toEqual({ cwd: '/' })
  const ui = await $.ui.mount(BESIDE)

  expect(await act(ui)).toBe('arrive')
  await ui.advance(6000)
  expect(await act(ui)).toBe('idle')
  await ui.unmount()
})

test('the settings are kept, and off means nothing is drawn', async ($, on) => {
  const kept: Record<string, unknown> = {}
  on('store.get', (_, e) => ({ value: kept[e.key] }) as never)
  on('store.set', (_, e) => {
    kept[e.key] = e.value
    return { value: undefined } as never
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'guardians' } }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(BESIDE)
  const run = (args: string) =>
    $.command.run({
      command: 'guardians',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: true, columns: 120 },
    } as never)

  expect((await run('')).text).toContain('Now: on')
  await run('off')
  expect(await ui.find({ key: 'stage' })).toBeUndefined()
  await run('calm')
  expect(await ui.find({ key: 'stage' })).toBeDefined()
  expect((await run('')).text).toContain('Now: calm')
  expect(kept.settings).toEqual({ isOff: false, isCalm: true, terminalSize: 'big' })

  const art = async () => {
    const stage = await ui.find({ key: 'stage' })
    return (stage?.props as { props: { art: string } }).props.art
  }
  expect(await art()).toBe('halves')
  await run('sharp')
  expect(await art()).toBe('sixths')
  await run('small')
  expect(await art()).toBe('quarters')
  await run('on')
  expect(await art()).toBe('quarters')
  await run('big')
  expect(await art()).toBe('halves')
  await ui.unmount()
})

test('compaction, messages and trouble pass unchanged and are acted out', async ($, on) => {
  const messages = [{ role: 'user', text: 'hi', toolUses: [] }]
  const compacted = { messages }
  let during = ''
  let look = async () => ''
  on('session.compact', async () => {
    during = await look()
    return compacted as never
  })
  on('session.send', () => ({ isDelivered: true }))
  on('agent.list', () => ({ value: [] }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('classic.StopFailure', () => ({}))
  const ui = await $.ui.mount(BESIDE)
  look = () => act(ui)

  const compact = (trigger: string) => $.session.compact({ trigger, messages } as never)
  expect((await compact('precompute')).messages?.length).toBe(1)
  expect(during).toBe('idle')
  expect((await compact('manual')).messages?.length).toBe(1)
  expect(during).toBe('compact')
  expect(await act(ui)).toBe('idle')

  expect(await $.session.send({ to: 'x', text: 'secret' } as never)).toMatchObject({ isDelivered: true })
  expect(await act(ui)).toBe('portal')

  const sent = await $.prompt.submit({ text: 'hi', origin: { kind: 'peer' } } as never)
  expect(sent).toMatchObject({ text: 'hi' })
  expect(await act(ui)).toBe('letter')

  await $.classic.StopFailure({ error: 'rate_limit' } as never)
  expect(await act(ui)).toBe('spent')
  await ui.unmount()
})

test('a click brings hearts, and five quiet minutes bring sleep', async $ => {
  const ui = await $.ui.mount(BESIDE)
  const shown = async () => JSON.stringify(await ui.drawn(STAGE))
  await ui.advance(300)
  expect((await shown()).includes('#F05A64')).toBe(false)
  await ui.pointer({ type: 'down', x: 84, y: 9, button: 'left' })
  await ui.advance(500)
  expect(await shown()).toContain('#F05A64')

  await ui.advance(301_000)
  // The moon.
  expect(await shown()).toContain('#EBEBC8')
  await ui.unmount()
})

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: the demo plays every animation over the text, then ends`, async ($, on) => {
    on('store.set', () => ({ value: undefined }) as never)
    const ui = await $.ui.mount({ ...BESIDE, surface })
    const run = (args: string) =>
      $.command.run({
        command: 'guardians',
        args,
        origin: { kind: 'composer' },
        presentation: { isFullscreen: true, columns: 120 },
      } as never)
    const isDemo = async () => {
      const stage = await ui.find({ key: 'stage' })
      return (stage?.props as { props: { isDemo: boolean } }).props.isDemo
    }

    await ui.setBeneath([{ x: 0, y: 0, columns: 96, rows: 12, kind: 'conversation' }])
    await run('demo')
    expect(await isDemo()).toBe(true)
    const names = PROGRAM.map(({ name }) => name)
    const seen = new Set<string>()
    let isFight = false
    for (let i = 0; i < 80 && (await isDemo()); i += 1) {
      await ui.advance(1500)
      const drawn = JSON.stringify(await ui.drawn(STAGE))
      for (const name of names) if (drawn.includes(`"${name}"`)) seen.add(name)
      isFight ||= drawn.includes('#BE3C5A')
    }
    expect([...seen]).toEqual([...new Set(names)])
    expect(seen.size).toBe(21)
    expect(isFight).toBe(true)
    expect(await isDemo()).toBe(false)
    expect(await act(ui)).toBe('idle')
    await ui.unmount()
  })
}

test('a message ends the demo', async ($, on) => {
  on('store.set', () => ({ value: undefined }) as never)
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  const ui = await $.ui.mount(BESIDE)
  await $.command.run({
    command: 'guardians',
    args: 'demo',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: true, columns: 120 },
  } as never)
  await ui.advance(1000)
  expect(JSON.stringify(await ui.drawn(STAGE))).toContain('"Arriving"')

  await $.turn.start({ text: '', turnId: 't' })
  await ui.advance(3000)
  const drawn = JSON.stringify(await ui.drawn(STAGE))
  expect(drawn.includes('"Arriving"')).toBe(false)
  // The thought bubble.
  expect(drawn).toContain('#785AC8')
  await ui.unmount()
})
