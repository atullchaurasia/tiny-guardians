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
  fill(canvas, 78, 22, 13, 2, 'A')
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

const TICK = ['.......G', '......GG', 'G....GG.', 'GG..GG..', '.GGGG...', '..GG....'] as const
const CROSS = ['RR...RR', '.RR.RR.', '..RRR..', '..RRR..', '.RR.RR.', 'RR...RR'] as const
const ENVELOPE = ['WWWWWWWWW', 'WSWWWWWSW', 'WWSWWWSWW', 'WWWSSSWWW', 'WWWWWWWWW'] as const
const PLANE = ['WW.......', '.WWWWW...', '..SWWWWWW', '..SSWW...', '...S.....'] as const
const HEART = ['.1.1.', '11111', '.111.', '..1..'] as const
const LETTER_Z = ['WWWW', '..W.', '.W..', 'WWWW'] as const
const DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111',
] as const

export const tickMark = (canvas: Canvas, x: number, y: number) => stamp(canvas, TICK, x, y)
export const cross = (canvas: Canvas, x: number, y: number) => stamp(canvas, CROSS, x, y)
export const envelope = (canvas: Canvas, x: number, y: number) => stamp(canvas, ENVELOPE, x, y)
export const plane = (canvas: Canvas, x: number, y: number) => stamp(canvas, PLANE, x, y)

const SNUG_Z = ['WWWW', 'WWWW', '..W.', '..W.', '.W..', '.W..', 'WWWW', 'WWWW']

/** Three sleepy letters, rising and swaying from a point. */
export function snore(canvas: Canvas, x: number, y: number, tick: number) {
  const time = Math.floor(tick / 3) % 12
  for (let i = 0; i < 2; i += 1) {
    const rise = (time + i * 6) % 12
    if (rise >= 9) continue
    // One at a time at the small size, and clear of the head.
    if (canvas.blocks !== 'quarters') stamp(canvas, LETTER_Z, x + (rise % 4 < 2 ? 0 : 1) + i, y - rise)
    else if (i === 0) stamp(canvas, SNUG_Z, (x & ~1) + 2, (y - 5 - rise) & ~1)
  }
}

/** Hearts rising from where a ninja was clicked. */
export function hearts(canvas: Canvas, x: number, age: number) {
  for (let i = 0; i < 3; i += 1) {
    const rise = age - i * 3
    if (rise >= 0 && rise < 12) stamp(canvas, HEART, x - 8 + i * 6, 12 - rise)
  }
}

/** A round doorway of two turning arcs. */
export function portal(canvas: Canvas, x: number, y: number, tick: number) {
  for (let i = 0; i < 40; i += 1) {
    const turn = i / 40 + tick / 24
    if ((turn * 2) % 1 > 0.85) continue
    const angle = (i / 40) * Math.PI * 2
    const pixel = Math.floor(turn * 2) % 2 === 0 ? 'U' : 'P'
    fill(canvas, x + Math.round(Math.cos(angle) * 5), y + Math.round(Math.sin(angle) * 8), 2, 1, pixel)
  }
}

/** A small terminal, for a command in the background. */
export function terminal(canvas: Canvas) {
  fill(canvas, 74, 8, 20, 14, 'A')
  fill(canvas, 75, 9, 18, 12, 'D')
  fill(canvas, 75, 9, 18, 2, 'M')
  fill(canvas, 79, 22, 10, 2, 'A')
}

export function moon(canvas: Canvas, x: number, y: number) {
  for (let dy = 0; dy < 7; dy += 1) {
    for (let dx = 0; dx < 7; dx += 1) {
      const isDisc = (dx - 3) ** 2 + (dy - 3) ** 2 <= 11
      const isBite = (dx - 5) ** 2 + (dy - 2) ** 2 <= 8
      if (isDisc && !isBite) fill(canvas, x + dx, y + dy, 1, 1, 'Y')
    }
  }
}

/** A clock whose hand goes round. */
export function clockFace(canvas: Canvas, x: number, y: number, tick: number) {
  for (let dy = -5; dy <= 5; dy += 1) {
    for (let dx = -5; dx <= 5; dx += 1) {
      const far = dx * dx + dy * dy
      if (far <= 29) fill(canvas, x + dx, y + dy, 1, 1, far >= 18 ? 'A' : 'W')
    }
  }
  const angle = (Math.floor(tick / 4) / 12) * Math.PI * 2
  for (let i = 0; i <= 3; i += 1) {
    fill(canvas, x + Math.round(Math.sin(angle) * i), y - Math.round(Math.cos(angle) * i), 1, 1, 'k')
  }
}

export function butterfly(canvas: Canvas, x: number, y: number, tick: number) {
  if (tick % 4 < 2) {
    stamp(canvas, ['FF...FF', 'FFF.FFF', '.FF1FF.', '.FF.FF.'], x, y)
  } else {
    stamp(canvas, ['.F.F.', '.FFF.', '.F1F.', '.F.F.'], x + 1, y)
  }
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
