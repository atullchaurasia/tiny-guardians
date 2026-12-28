import { expect, test } from 'claude-code/testing'

import type { StageShow } from '../hooks/scenes/draw'
import { CORNER, STAGE, crop, draw } from '../hooks/scenes/draw'
import { LASTS } from '../hooks/scenes/team'
import { toQuarters, toSixths } from '../hooks/draw/cells'
import { palette } from '../hooks/sprites/ninjas'

const SHOWS: StageShow[] = [
  'idle', 'think', 'command', 'edit', 'read', 'web', 'reply', 'done', 'arrive', 'attack',
  'helpers', 'helperFail', 'message', 'portal', 'letter', 'compact', 'job', 'jobDone',
  'offline', 'spent', 'asleep',
]

const at = (show: StageShow, tick: number, more: { bug?: number; foe?: number; isFree?: boolean } = {}) =>
  draw({
    show,
    tick,
    bug: more.bug ?? 0,
    foe: more.foe ?? 1,
    helpers: [40, 30, 20, 10],
    isEntering: false,
    isCalm: false,
    isFree: () => more.isFree ?? true,
  })

test('every show keeps the stage size and uses palette pixels', () => {
  for (const show of SHOWS) {
    for (let tick = 0; tick < 100; tick += 3) {
      const stage = at(show, tick, { bug: tick % 4, foe: 3 })
      expect(stage.length).toBe(STAGE.height)
      expect(stage.every(row => row.length === STAGE.width)).toBe(true)
      for (const pixel of new Set(stage.join(''))) {
        expect(pixel === '.' || palette[pixel] !== undefined).toBe(true)
      }
    }
  }
})

test('every show moves, and each looks different', () => {
  expect(new Set(SHOWS.map(show => at(show, 24).join())).size).toBe(SHOWS.length)
  for (const show of SHOWS) {
    const frames = Array.from({ length: 30 }, (_, tick) => at(show, tick).join())
    expect(new Set(frames).size > 1).toBe(true)
  }
})

test('with no free room one ninja is drawn, inside the corner', () => {
  for (const show of SHOWS) {
    if (show === 'attack') continue // its sparks may fly a little further
    for (let tick = 0; tick < 100; tick += 1) {
      const stage = at(show, tick, { isFree: false, bug: 3 })
      const isAlone = stage.every(row => /^\.+$/.test(row.slice(0, -CORNER.width)))
      expect([show, tick, isAlone]).toEqual([show, tick, true])
    }
    expect(crop(at(show, 24, { isFree: false }), CORNER.width, CORNER.height).length).toBe(16)
  }
})

test('the bug waits in the corner, is fought, and is gone after', () => {
  const hasBug = (stage: readonly string[]) => stage.join('').includes('B')

  expect(hasBug(at('idle', 0))).toBe(false)
  expect(hasBug(at('idle', 0, { bug: 1 }))).toBe(true)
  expect(hasBug(at('command', 0, { bug: 2 }))).toBe(true)
  expect(hasBug(at('attack', 20))).toBe(true)
  expect(hasBug(at('attack', LASTS.attack))).toBe(false)
})

test('the idle leader blinks briefly and hops once every 40 seconds', () => {
  const loop = Array.from({ length: 800 }, (_, tick) => at('idle', tick))
  const isUp = loop.map(stage => /^\.+$/.test(stage[STAGE.height - 1]!))
  const blinks = loop.filter(stage => stage.join('').includes('e')).length

  expect(isUp.filter((up, i) => up && !isUp[i - 1]).length).toBe(2)
  expect(blinks > 20 && blinks < 60).toBe(true)
})

test('calm: no butterfly, no hop, and the bug does not flash white', () => {
  const calm = (show: StageShow, tick: number, isCalm: boolean) =>
    draw({
      show, tick, bug: 0, foe: 3, helpers: [], isEntering: false, isCalm, isFree: () => true,
    }).join('')

  expect(calm('idle', 320, false)).toContain('F')
  expect(calm('idle', 320, true).includes('F')).toBe(false)
  expect(calm('attack', 36, false).includes('B')).toBe(false)
  expect(calm('attack', 36, true)).toContain('B')
})

test('one ninja for each helper, and a count of those that do not fit', () => {
  const team = (helpers: number[]) =>
    draw({
      show: 'helpers', tick: 31, bug: 0, foe: 0, helpers, isEntering: false, isCalm: true,
      isFree: () => true,
    }).join('')
  const eyes = (helpers: number[]) => team(helpers).split('k').length - 1

  expect([0, 1, 2, 3].map(n => eyes(Array(n).fill(50)))).toEqual([2, 4, 6, 8])
  expect(eyes(Array(5).fill(50))).toBe(8)
  expect(team(Array(5).fill(50)) === team(Array(4).fill(50))).toBe(false)
})

for (const [blocks, toCells, down] of [
  ['quarters', toQuarters, 4],
  ['sixths', toSixths, 3],
] as const) {
  test(`in ${blocks} every show draws, moves, and has writing on its screen`, () => {
    const small = (show: StageShow, tick: number) =>
      toCells(
        draw({
          show, tick, bug: tick % 4, foe: 1, helpers: [40, 30, 20, 10], isEntering: false,
          isCalm: false, blocks, isFree: () => true,
        }),
        palette,
      )

    for (const show of SHOWS) {
      const frames = Array.from({ length: 12 }, (_, i) => JSON.stringify(small(show, i * 5)))
      expect([show, new Set(frames).size > 1]).toEqual([show, true])
      for (let tick = 0; tick < 100; tick += 20) {
        const widths = small(show, tick).map(line =>
          line.reduce((sum, run) => sum + [...run.text].length, 0),
        )
        expect(widths).toEqual(Array(STAGE.height / down).fill(STAGE.width / 2))
      }
    }
    for (const show of ['command', 'edit', 'read', 'reply'] as const) {
      const colors = small(show, 30).flat().flatMap(run => [run.color, run.backgroundColor])
      expect(colors.some(c => c === palette.W || c === palette.M)).toBe(true)
    }
  })
}

test('confetti stays away where something is above the heads', () => {
  const cheer = (isClear: boolean) =>
    draw({
      show: 'done', tick: 12, bug: 0, foe: 0, helpers: [], isEntering: false, isCalm: false,
      isFree: id => id !== 'confetti' || isClear,
    })
  const above = (stage: readonly string[]) => stage.slice(0, 5).join('').replaceAll('.', '')

  expect(above(cheer(true)).length > 0).toBe(true)
  expect(above(cheer(false))).toBe('')
})
