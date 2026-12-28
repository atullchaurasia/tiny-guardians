import { expect, test } from 'claude-code/testing'

import { toHalves, toQuarters, toSixths } from '../hooks/draw/cells'
import { toRects } from '../hooks/draw/pixels'
import { ROLES, ninjas, palette } from '../hooks/sprites/ninjas'

const leader = ninjas.A.sprite

test('every row is equally wide and every pixel is in the palette', () => {
  for (const role of ROLES) {
    const { sprite, snug, fine, power } = ninjas[role]
    expect(palette[power]).toBeDefined()
    expect(snug.length).toBe(6)
    expect(fine.length).toBe(9)
    expect(fine.every(row => row.length === fine[0]!.length && row.length % 2 === 0)).toBe(true)
    for (const row of [...sprite, ...snug]) {
      expect(row.length).toBe(sprite[0]!.length)
      expect([...row].every(p => p === '.' || palette[p] !== undefined)).toBe(true)
    }
  }
})

test('the rectangles paint exactly the sprite', () => {
  const grid = leader.map(row => [...row].map(() => '.'))
  for (const r of toRects(leader, palette)) {
    const pixel = Object.keys(palette).find(key => palette[key] === r.color) ?? '?'
    for (let y = r.y; y < r.y + r.h; y += 1) {
      for (let x = r.x; x < r.x + r.w; x += 1) {
        expect(grid[y]![x]).toBe('.')
        grid[y]![x] = pixel
      }
    }
  }

  expect(grid.map(row => row.join(''))).toEqual([...leader])
})

test('quarter blocks hold two pixels across and four down', () => {
  const colors = { a: '#111111', b: '#EEEEEE', c: '#121212' }

  expect(toQuarters(['aaab..', 'aaab..', 'aabbb.', 'aabb..'], colors)).toEqual([
    [
      { text: '█', color: '#111111' },
      { text: '▘', color: '#111111', backgroundColor: '#EEEEEE' },
      { text: '▖', color: '#EEEEEE' },
    ],
  ])
  // A third colour takes the nearest of the two.
  expect(toQuarters(['ab', 'ab', 'cb', 'cb'], colors)[0]!.length).toBe(1)
  expect(toQuarters(['ab', 'ab', 'cb', 'cb'], colors)[0]![0]!.text).toBe('▌')
})

test('no eye of the small art is lost in a cell', () => {
  for (const role of ROLES) {
    const { snug } = ninjas[role]
    const cells = toQuarters(snug.flatMap(row => [row, row]), palette)
    const blinking = snug.map(row => row.replaceAll('k', 'f'))
    expect(cells).not.toEqual(toQuarters(blinking.flatMap(row => [row, row]), palette))
  }
})

test('half blocks keep every pixel of the full art', () => {
  for (const role of ROLES) {
    const { sprite } = ninjas[role]
    toHalves(sprite, palette).forEach((line, y) => {
      const cells = line.flatMap(run => [...run.text].map(text => ({ ...run, text })))
      cells.forEach((cell, x) => {
        const upper = cell.text === '▀' ? cell.color : undefined
        const lower = cell.text === '▄' ? cell.color : cell.backgroundColor
        expect([upper, lower]).toEqual([
          palette[sprite[y * 2]!.charAt(x)],
          palette[sprite[y * 2 + 1]?.charAt(x) ?? '.'],
        ])
      })
    })
  }
})

test('blocks of six hold two pixels across and three down', () => {
  const colors = { a: '#111111', b: '#EEEEEE' }
  const text = (rows: string[]) => toSixths(rows, colors).map(line => line.map(run => run.text).join(''))

  expect(text(['a.', '..', '..'])).toEqual(['\u{1FB00}'])
  expect(text(['..', 'aa', 'aa'])).toEqual(['\u{1FB39}'])
  expect(text(['.a', 'aa', 'aa'])).toEqual(['\u{1FB3B}'])
  expect(text(['a.', 'a.', 'a.'])).toEqual(['▌'])
  expect(text(['.a', '.a', '.a'])).toEqual(['▐'])
  // Equal neighbours join, though each takes two units of the string.
  expect(toSixths(['a.a.', '....', '....'], colors)[0]!.length).toBe(1)
})
