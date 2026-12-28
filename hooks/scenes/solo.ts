import type { Show } from '../state'
import type { Canvas } from '../draw/canvas'
import { fill } from '../draw/canvas'
import type { Role } from '../sprites/ninjas'
import type { Pose } from './ninja'
import {
  SCREEN,
  bubble,
  clockFace,
  computer,
  cross,
  envelope,
  highlight,
  line,
  portal,
  snore,
  terminal,
  tickMark,
} from './props'

/** The shows one ninja plays beside a prop. */
export type SoloShow = Exclude<
  Show,
  'idle' | 'done' | 'helpers' | 'arrive' | 'attack' | 'message'
>

type Solo = {
  role: Role
  /** Where the ninja stands, and how far it has moved from there. */
  x: number
  shift?: (tick: number) => number
  pose: (tick: number) => Pose
  props: (canvas: Canvas, tick: number) => void
  /** What is drawn in front of the ninja. */
  over?: (canvas: Canvas, tick: number) => void
  /** Too tired, or its hands are full. */
  isResting?: true
}

const LINES = [8, 15, 10, 19, 11, 16] as const

const at = (steps: readonly number[], tick: number) => steps[tick % steps.length]!
const breath = (tick: number) => (tick % 24 >= 14 ? -1 : 0)

export const solos: Record<SoloShow, Solo> = {
  think: {
    role: 'C',
    x: 53,
    pose: t => ({ lift: breath(t), isBlinking: t % 30 >= 24 && t % 30 < 28 }),
    props: (canvas, t) => bubble(canvas, Math.floor(t / 5) % 4),
  },

  command: {
    role: 'A',
    x: 53,
    shift: t => at([0, 0, 1, 2, 2, 2, 2, 2, 1, 0, -1, -1, -1, -1], Math.floor(t / 2)),
    pose: t => ({ lift: at([1, 2, 4, 5, 4, 2], t), isFluttering: t % 6 < 3 }),
    props: (canvas, t) => {
      computer(canvas)
      fill(canvas, 51, 23, 20, 1, 'W')
      LINES.slice(0, Math.floor(t / 5) % 8).forEach((w, i) =>
        line(canvas, i, w, i % 3 === 0 ? 'G' : 'W'),
      )
    },
  },

  edit: {
    role: 'D',
    x: 57,
    pose: t => ({ lift: at([-1, 2, 5, 7, 7, 5, 2, -1, -1, 0], t) }),
    props: (canvas, t) => {
      computer(canvas)
      for (const row of [0, 1, 3, 4, 5]) line(canvas, row, LINES[row]!, 'M')
      // The old line goes at the second landing, and the new one draws in.
      const time = t % 40
      if (time < 17) highlight(canvas, 2, 19, 'R')
      else highlight(canvas, 2, Math.min((time - 16) * 2, 19), 'G')
    },
  },

  read: {
    role: 'C',
    x: 53,
    pose: t => ({ lift: at([0, 0, 0, 1, 1, 1], Math.floor(t / 2)), isBlinking: t % 37 === 30 }),
    props: (canvas, t) => {
      computer(canvas)
      const row = Math.floor(t / 6) % LINES.length
      highlight(canvas, row, SCREEN.w, 'H')
      LINES.forEach((w, i) => line(canvas, i, w, 'W'))
      for (let x = 69 + (t % 2); x < SCREEN.x - 1; x += 2) {
        fill(canvas, x, SCREEN.y + 1 + row * 2, 1, 1, '3')
      }
    },
  },

  web: {
    role: 'B',
    x: 52,
    shift: t => at([0, 0, 0, 1, 2, 2, 2, 1, 0, 0], t),
    pose: t => ({ lift: at([-1, 2, 5, 8, 9, 9, 8, 5, 2, -1], t) }),
    props: (canvas, t) => {
      computer(canvas)
      const scroll = Math.floor(t / 3) % 5
      for (let y = SCREEN.y + 3 - scroll; y < SCREEN.y + SCREEN.h; y += 5) card(canvas, y)
      fill(canvas, SCREEN.x, SCREEN.y, SCREEN.w, 2, 'U')
    },
  },

  reply: {
    role: 'A',
    x: 53,
    pose: t => ({ lift: t % 4 < 2 ? 0 : -1, isBlinking: t % 41 === 30 }),
    props: (canvas, t) => {
      computer(canvas)
      fill(canvas, 65, 23, 7, 1, 'W')
      if (t % 4 < 2) fill(canvas, 67, 22, 3, 1, '1')
      const written = (t % 72) * 2
      LINES.forEach((_, row) => {
        line(canvas, row, Math.min(Math.max(written - row * 21, 0), row === 5 ? 12 : 19), 'W')
      })
    },
  },

  // Three jumps, each pressing the pile of lines flatter and wider.
  compact: {
    role: 'D',
    x: 66,
    pose: t => ({ lift: pile(t) + at([4, 5, 5, 4, 2, 0, 0, 0], t) }),
    props: (canvas, t) => {
      const high = pile(t)
      for (let i = 0; i < high; i += 1) {
        const w = 32 - high * 2 + (i % 3)
        fill(canvas, 73 - Math.floor(w / 2), 23 - i, w, 1, i % 2 === 0 ? 'W' : 'M')
      }
    },
  },

  offline: {
    role: 'C',
    x: 53,
    pose: t => ({ lift: breath(t), isBlinking: t % 20 >= 17 }),
    props: (canvas, t) => {
      const sent = Math.floor(t / 4) % 5
      for (let i = 0; i < Math.min(sent, 3); i += 1) arc(canvas, 70, 14, 4 + i * 4)
      if (sent >= 3) cross(canvas, 87, 11)
    },
  },

  spent: {
    role: 'D',
    x: 60,
    isResting: true,
    pose: t => ({ lift: t % 24 >= 12 ? -1 : 0, isBlinking: true }),
    props: (canvas, t) => {
      clockFace(canvas, 90, 7, t)
      snore(canvas, 77, 9, t)
    },
    over: (canvas, t) => {
      fill(canvas, 57, 23, 21, 1, '4')
      // The head is lower in the art for blocks of six, and does not sink.
      const top = canvas.blocks === 'sixths' ? 16 : t % 24 >= 12 ? 14 : 13
      fill(canvas, 63, top - 1, 8, 2, 'R')
      fill(canvas, 65, top - 3, 6, 2, 'R')
      fill(canvas, 68, top - 4, 5, 2, 'R')
      fill(canvas, 73, top - 3, 2, 3, 'W')
    },
  },

  helperFail: {
    role: 'B',
    x: 59,
    isResting: true,
    shift: t => (t < 14 ? 0 : -Math.min(Math.floor((t - 14) / 4), 8)),
    pose: t => ({ lift: t < 6 ? at([2, 4, 5, 4, 2, 0], t) : -1, isBlinking: t % 16 >= 11 }),
    props: (canvas, t) => {
      computer(canvas)
      if (t % 8 < 6) cross(canvas, 81, 7)
    },
  },

  portal: {
    role: 'A',
    x: 53,
    isResting: true,
    pose: t => ({ lift: t >= 10 && t < 16 ? at([1, 2, 3, 3, 2, 1], t - 10) : 0 }),
    props: (canvas, t) => portal(canvas, 86, 13, t),
    over: (canvas, t) => {
      const flown = Math.min(Math.max(t - 12, 0) / 16, 1)
      if (flown < 1) {
        envelope(canvas, 64 + Math.round(flown * 18), 13 - Math.round(flown * (1 - flown) * 16))
      }
    },
  },

  letter: {
    role: 'D',
    x: 80,
    pose: t => ({ lift: t >= 26 && t < 34 ? at([1, 3, 4, 4, 3, 1, 0, 0], t - 26) : 0 }),
    props: (canvas, t) => portal(canvas, 57, 13, t),
    over: (canvas, t) => {
      const flown = Math.min(Math.max(t - 8, 0) / 16, 1)
      if (t < 8) return
      envelope(canvas, 57 + Math.round(flown * 25), 11 - Math.round(flown * 5))
    },
  },

  job: {
    role: 'B',
    x: 53,
    pose: t => ({ lift: breath(t), isBlinking: t % 27 === 20 }),
    props: (canvas, t) => {
      terminal(canvas)
      for (let i = 0; i < Math.floor(t / 4) % 4; i += 1) fill(canvas, 78 + i * 5, 15, 2, 2, 'G')
    },
  },

  jobDone: {
    role: 'B',
    x: 53,
    pose: t => ({ lift: t < 24 ? at([0, 2, 4, 5, 4, 2, 0, 0], t) : 0 }),
    props: canvas => {
      terminal(canvas)
      tickMark(canvas, 80, 13)
    },
  },
}

function pile(tick: number): number {
  return [8, 6, 4, 3, 3][Math.floor(tick / 8) % 5]!
}

/** A quarter of a wave going out to the right. */
function arc(canvas: Canvas, x: number, y: number, radius: number) {
  for (let i = -4; i <= 4; i += 1) {
    const angle = (i / 4) * 0.8
    fill(canvas, x + Math.round(Math.cos(angle) * radius), y + Math.round(Math.sin(angle) * radius), 1, 1, 'U')
  }
}

/** A picture with two lines beside it, cut to the screen. */
function card(canvas: Canvas, y: number) {
  for (let dy = 0; dy < 3; dy += 1) {
    const row = y + dy
    if (row < SCREEN.y || row >= SCREEN.y + SCREEN.h) continue
    fill(canvas, SCREEN.x + 1, row, 6, 1, 'Y')
    if (dy !== 1) fill(canvas, SCREEN.x + 9, row, dy === 0 ? 10 : 7, 1, 'W')
  }
}
