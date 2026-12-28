import type { Canvas } from '../draw/canvas'
import { fill, stamp } from '../draw/canvas'
import { STAGE } from './stage'

/** The part of the computer screen a scene may draw on. */
export const SCREEN = { x: 74, y: 4, w: 21, h: 12 } as const

/** A computer standing at the right of the stage. */
export function computer(canvas: Canvas) {
  fill(canvas, SCREEN.x - 1, SCREEN.y - 1, SCREEN.w + 2, SCREEN.h + 2, 'A')
  fill(canvas, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 'D')
  fill(canvas, 83, 17, 3, 6, 'A')
  fill(canvas, 78, 22, 13, 2, 'L')
}

/** One line of writing on the screen, `row` from 0 to 5. */
export function line(canvas: Canvas, row: number, width: number, pixel: string) {
  const { x, y } = SCREEN
  if (!canvas.blocks) return fill(canvas, x + 1, y + 1 + row * 2, width, 1, pixel)
  // Every other line in a terminal, one to a row of blocks, or they run together.
  if (row % 2 === 1) return
  if (canvas.blocks === 'quarters') fill(canvas, x + 2, y + row * 2, width - 1, 2, pixel)
  else fill(canvas, x + 2, y + 3 + (row / 2) * 3, width - 1, 1, pixel)
}

/** A bar behind a line of the screen. */
export function highlight(canvas: Canvas, row: number, width: number, pixel: string) {
  const { x, y } = SCREEN
  if (canvas.blocks !== 'sixths') fill(canvas, x, y + row * 2, width, 2, pixel)
  else fill(canvas, x, y + 2 + (row >> 1) * 3, width, 3, pixel)
}

/** The thought bubble, with up to three dots. */
export function bubble(canvas: Canvas, dots: number) {
  fill(canvas, 73, 1, 17, 9, 'W')
  fill(canvas, 71, 2, 21, 7, 'W')
  fill(canvas, 70, 3, 23, 5, 'W')
  fill(canvas, 68, 9, 3, 2, 'W')
  fill(canvas, 65, 11, 2, 1, 'W')
  for (let i = 0; i < dots; i += 1) fill(canvas, 75 + i * 5, 5, 2, 2, 'P')
}

export function plus(canvas: Canvas, x: number, y: number, pixel: string) {
  fill(canvas, x - 1, y, 3, 1, pixel)
  fill(canvas, x, y - 1, 1, 3, pixel)
}

/** A ring of sparks opening around a point; `age` from 0. */
export function ring(canvas: Canvas, x: number, y: number, age: number, pixel: string) {
  const radius = 3 + age * 2
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2 + 0.3
    const dx = Math.round(Math.cos(angle) * radius)
    const dy = Math.round(Math.sin(angle) * radius * 0.7)
    plus(canvas, x + dx, y + dy, pixel)
  }
}

export const SMOKE_TICKS = 5

/** A smoke puff that covers a ninja, then thins out. */
export function smoke(canvas: Canvas, x: number, age: number) {
  if (age >= SMOKE_TICKS) return
  const y = STAGE.height - 6
  const radius = 5 + age
  for (let dy = -radius; dy <= radius; dy += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      const isInside = dx * dx + dy * dy <= radius * radius
      const isLeft = age < 2 || (dx * 7 + dy * 11 + 700) % (age + 1) === 0
      if (isInside && isLeft) fill(canvas, x + dx, y + dy, 1, 1, (dx + dy) % 5 === 0 ? 'W' : 'S')
    }
  }
}

/** A round bug on six short legs, standing on the ground. */
export function bug(
  canvas: Canvas,
  x: number,
  w: number,
  h: number,
  tick: number,
  isHit = false,
) {
  const pixel = isHit ? 'W' : 'B'
  const legs = 3
  const feelers = h > 14 ? 5 : 3
  const top = STAGE.height - h + feelers
  const body = h - feelers - legs + 1

  for (let row = 0; row < body; row += 1) {
    const at = ((row + 0.5) / body) * 2 - 1
    const half = Math.round((w / 2) * Math.sqrt(1 - at * at * 0.85))
    fill(canvas, x + Math.floor(w / 2) - half, top + row, half * 2, 1, pixel)
  }
  const step = tick % 6 < 3 ? 0 : 1
  const thick = w > 14 ? 2 : 1
  for (const leg of [2, Math.floor(w / 2) - 1, w - 3 - thick]) {
    fill(canvas, x + leg + step, STAGE.height - legs, thick, legs, pixel)
  }
  for (let i = 0; i < feelers; i += 1) {
    const out = Math.floor(i / 2)
    fill(canvas, x + Math.floor(w * 0.3) - out, top - 1 - i, 1, 1, pixel)
    fill(canvas, x + Math.floor(w * 0.7) + out, top - 1 - i, 1, 1, pixel)
  }
  const eye = w > 14 ? 3 : 2
  const eyeY = top + Math.floor(body * 0.3)
  for (const eyeX of [Math.floor(w * 0.22), Math.floor(w * 0.58)]) {
    fill(canvas, x + eyeX, eyeY, eye, eye, 'Y')
    fill(canvas, x + eyeX, eyeY + eye - 1, 1, 1, 'k')
  }
}

const TICK = [
  '........G.', '.......GGG', '......GGG.', '.G...GGG..',
  'GGG.GGG...', '.GGGGG....', '..GGG.....', '...G......',
] as const
const CROSS = [
  '.......X.', '.X....XXX', 'XXX..XXX.', '.XXXXXX..', '..XXXX...',
  '..XXXX...', '.XXXXXX..', 'XXX..XXX.', '.X....XXX', '.......X.',
] as const
const ENVELOPE = [
  'MMMMMMMMMM', 'MMWWWWWMMM', 'MWMMWMMWWM', 'MWWWMWWWWM', 'MWWWWWWWWM', 'MWWWWWWWWM', 'MMMMMMMMMM',
] as const
const PLANE = [
  'WW..........', '.WWW........', '..WWWWW.....', '..WWWWWWWW..', '...WWWWWWWWW',
  '..WWWWWWWW..', '..WWWWW.....', '.WWW........', 'WW..........',
] as const
const HEART = ['XX.XX', 'XX.XX', '.XXX.', '..X..'] as const
const NOTE = ['..W', '..W', '..W', '..W', 'WWW', 'WWW'] as const
const MOON = [
  '......V......', '......VV.....', '.......VV....', '.......VVV...', '.......VVVV..', '.......VVVV..',
  '......VVVVV..', '......VVVVV..', '.....VVVVVV..', '...VVVVVVV...', 'VVVVVVVVV....', '.VVVVVVV.....',
  '..VVVVV......',
] as const
const CAP = [
  '..............WWW...', '.............WWWWW..', '.............WWWWW..', '............NWWWWW..',
  '...........NNNWWW...', '.........NNNN.......', '.......NNNNNN.......', '.....NNNNNNN........',
  '....NNNNNNNN........', '..NNNNNNNNN.........', 'NNNNNNNNNNN.........',
] as const
const CLOCK = [
  '.....WWWWW.....', '...WW.....WW...', '..W.........W..', '.W.....W.....W.', '.W.....W.....W.',
  'W......W......W', 'W......W......W', 'W......W......W', 'W.............W', 'W.............W',
  '.W...........W.', '.W...........W.', '..W.........W..', '...WW.....WW...', '.....WWWWW.....',
] as const
const WINGS = {
  folded: ['F...F', 'FF.FF', 'FF.FF', '.FFF.', '.F.F.', '.F.F.'],
  spread: ['F.......F', 'FF.....FF', 'FFFF.FFFF', '.FFFFFFF.', '.FF...FF.', '.F.....F.'],
} as const
const WIFI = [
  { art: ['.WWW.', 'W...W'], x: 82, y: 10 },
  { art: ['..WWWWW..', 'WW.....WW'], x: 80, y: 7 },
  { art: ['...WWWWWWW...', 'WWW.......WWW'], x: 78, y: 4 },
] as const
const LETTER_Z = ['ZZZ', '.Z.', 'ZZZ'] as const
const DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111',
] as const

export const tickMark = (canvas: Canvas, x: number, y: number) => stamp(canvas, TICK, x, y)
export const cross = (canvas: Canvas, x: number, y: number) => stamp(canvas, CROSS, x, y)
export const envelope = (canvas: Canvas, x: number, y: number) => stamp(canvas, ENVELOPE, x, y)
export const plane = (canvas: Canvas, x: number, y: number) => stamp(canvas, PLANE, x, y)
export const note = (canvas: Canvas, x: number, y: number) => stamp(canvas, NOTE, x, y)
export const nightcap = (canvas: Canvas, x: number, y: number) => stamp(canvas, CAP, x, y)
export const sweat = (canvas: Canvas, x: number, y: number) => fill(canvas, x, y, 2, 4, 'T')
export const moon = (canvas: Canvas, x: number, y: number) => stamp(canvas, MOON, x, y)

/** A signal on the computer's screen, of up to three waves. */
export function wifi(canvas: Canvas, waves: number) {
  fill(canvas, 83, 13, 3, 2, 'W')
  for (const { art, x, y } of WIFI.slice(0, waves)) stamp(canvas, art, x, y)
}

const SNUG_Z = ['ZZZZ', 'ZZZZ', '..Z.', '..Z.', '.Z..', '.Z..', 'ZZZZ', 'ZZZZ']

/** Sleepy letters, one after the other, away up to the right. */
export function snore(canvas: Canvas, x: number, y: number, tick: number) {
  const time = Math.floor(tick / 5) % 5
  if (canvas.blocks === 'quarters') {
    // One at a time at the small size, and clear of the head.
    if (time < 4) stamp(canvas, SNUG_Z, (x & ~1) + 2, (y - 5 - time * 2) & ~1)
    return
  }
  for (let i = 0; i < Math.min(time, 3); i += 1) stamp(canvas, LETTER_Z, x + i * 3, y - i * 3)
}

/** A heart on either side of a ninja that was clicked, rising. */
export function hearts(canvas: Canvas, x: number, age: number, top: number) {
  for (const [i, dx] of [-10, 5].entries()) {
    const rise = age - i * 3
    const y = Math.max(12 - rise + top / 2, top)
    if (rise >= 0 && rise < 14) stamp(canvas, HEART, Math.min(x, STAGE.width - 10) + dx, y)
  }
}

/** A round doorway: two arcs, one in the other, turning against each other. */
export function portal(canvas: Canvas, x: number, y: number, tick: number) {
  for (const [radius, pixel, way] of [[11, '3', 1], [7, 'Y', -1]] as const) {
    for (let i = 0; i < 100; i += 1) {
      if ((i / 100 + 2 + (way * (tick % 48)) / 48) % 1 > 0.8) continue
      const angle = (i / 100) * Math.PI * 2
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
      fill(canvas, x + Math.round(dx * radius), y + Math.round(dy * radius), 1, 1, pixel)
      fill(canvas, x + Math.round(dx * (radius - 0.7)), y + Math.round(dy * (radius - 0.7)), 1, 1, pixel)
    }
  }
}

/** A small terminal, for a command in the background. */
export function terminal(canvas: Canvas) {
  fill(canvas, 72, 6, 24, 18, 'A')
  fill(canvas, 74, 8, 20, 14, 'D')
}

/** A clock whose golden hand goes round. */
export function clockFace(canvas: Canvas, x: number, y: number, tick: number) {
  stamp(canvas, CLOCK, x, y)
  const angle = (Math.floor(tick / 4) / 12) * Math.PI * 2
  for (let i = 1; i <= 5; i += 1) {
    fill(canvas, x + 7 + Math.round(Math.sin(angle) * i), y + 7 - Math.round(Math.cos(angle) * i), 1, 1, 'Y')
  }
}

export function butterfly(canvas: Canvas, x: number, y: number, tick: number) {
  if (tick % 6 < 3) stamp(canvas, WINGS.spread, x, y)
  else stamp(canvas, WINGS.folded, x + 2, y)
}

/** How many more helpers there are than the stage holds. */
export function more(canvas: Canvas, x: number, y: number, count: number) {
  plus(canvas, x + 1, y + 2, 'W')
  const digit = DIGITS[Math.min(count, 9)]!
  const high = canvas.blocks === 'quarters' ? 2 : 1
  const top = canvas.blocks === 'quarters' ? 0 : y
  for (let i = 0; i < 15; i += 1) {
    if (digit.charAt(i) !== '1') continue
    fill(canvas, x + 4 + (i % 3), top + Math.floor(i / 3) * high, 1, high, 'W')
  }
}
