import { expect, test } from 'claude-code/testing'

import { parse } from '../hooks/settings'

const BESIDE = {
  plugin: 'tiny-guardians',
  component: 'BesidePrompt',
  props: {
    maxColumns: 20,
    floatRows: 20,
    floatColumns: 80,
    isWorking: false,
    view: {},
  },
} as const

const ABOVE = {
  plugin: 'tiny-guardians',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
  viewport: { columns: 80, rows: 40, isFullscreen: false },
} as const

const STAGE = { in: 'stage' } as const

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: the leader is drawn, and moves`, async $ => {
    const ui = await $.ui.mount({ ...BESIDE, surface })
    const first = JSON.stringify(await ui.drawn(STAGE))
    expect(first).toContain('#DC4B4B')

    await ui.advance(1500)
    expect(JSON.stringify(await ui.drawn(STAGE)) === first).toBe(false)
    await ui.unmount()
  })

  test(`${surface}: it stands still under reduced motion`, async $ => {
    const ui = await $.ui.mount({ ...BESIDE, surface })
    const first = JSON.stringify(await ui.drawn(STAGE))
    await ui.advance(1500)
    await ui.setMotionReduced(true)

    for (let i = 0; i < 40; i += 1) {
      await ui.advance(100)
      expect(JSON.stringify(await ui.drawn(STAGE))).toBe(first)
    }
    await ui.unmount()
  })

  test(`${surface}: it rests without the window, then moves again`, async $ => {
    const ui = await $.ui.mount({ ...BESIDE, surface })
    const first = JSON.stringify(await ui.drawn(STAGE))
    await ui.advance(1500)
    await ui.setWindowFocused(false)
    await ui.advance(1500)
    expect(JSON.stringify(await ui.drawn(STAGE))).toBe(first)

    await ui.setWindowFocused(true)
    expect(JSON.stringify(await ui.drawn(STAGE))).toBe(first)
    await ui.advance(1500)
    expect(JSON.stringify(await ui.drawn(STAGE)) === first).toBe(false)
    await ui.unmount()
  })
}

test('desktop floats boxes above the prompt, the terminal half blocks', async $ => {
  const desktop = await $.ui.mount({ ...BESIDE, surface: 'desktop' })
  expect(JSON.stringify(await desktop.drawn())).toContain('"anchor":"above"')
  expect(await desktop.find({ type: 'Text', ...STAGE })).toBeUndefined()
  await desktop.unmount()

  const terminal = await $.ui.mount({ ...BESIDE, surface: 'terminal' })
  expect(await terminal.find({ type: 'Text', text: /▀/, ...STAGE })).toBeDefined()
  await terminal.unmount()
})

test('on desktop the art is fine: two pixels a column, four a row', async $ => {
  const ui = await $.ui.mount({ ...BESIDE, surface: 'desktop' })
  await ui.setMotionReduced(true)
  const drawn = JSON.stringify(await ui.drawn(STAGE))
  const heights = [...drawn.matchAll(/"height":([\d.]+)/g)].map(m => Number(m[1]))
  const lefts = [...drawn.matchAll(/"left":([\d.]+)/g)].map(m => Number(m[1]))

  expect(heights.includes(0.25)).toBe(true)
  expect(lefts.some(x => x % 1 === 0.5)).toBe(true)
  expect(Math.max(...lefts) < 48).toBe(true)
  await ui.unmount()
})

test('with no room, what is beneath is returned unchanged', async ($, on) => {
  const beneath = { type: 'Text' as const, props: {}, children: ['beneath'] }
  on('ui.render', { component: 'BesidePrompt' }, () => beneath)
  const ui = await $.ui.mount({
    ...BESIDE,
    surface: 'terminal',
    props: { ...BESIDE.props, floatRows: 2 },
  })

  expect((await ui.find({ type: 'Text' }))?.text).toBe('beneath')
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.unmount()
})

test('the classic terminal shows nothing by default', async $ => {
  const ui = await $.ui.mount(ABOVE)

  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.unmount()
})

test('the classic terminal shows the leader when asked', { options: { classicTerminal: true } }, async $ => {
  const ui = await $.ui.mount(ABOVE)

  expect(await ui.find({ type: 'Client' })).toBeDefined()
  await ui.unmount()
})

test('a size saved by an earlier version does not keep the desktop art from the terminal', () => {
  expect(parse({ isOff: false, isCalm: true, size: 'sharp' })).toEqual({
    isOff: false,
    isCalm: true,
    terminalSize: 'big',
  })
  expect(parse({ terminalSize: 'sharp' }).terminalSize).toBe('sharp')
})
