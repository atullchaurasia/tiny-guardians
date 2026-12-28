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
  nightcap,
  note,
  portal,
  ring,
  snore,
  sweat,
  terminal,
  tickMark,
  wifi,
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
      fill(canvas, 51, 23, 20, 1, 'L')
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
      fill(canvas, 65, 23, 7, 1, 'L')
      if (t % 4 < 2) fill(canvas, 67, 22, 3, 1, '1')
      const written = (t % 72) * 2
      LINES.forEach((_, row) => {
        line(canvas, row, Math.min(Math.max(written - row * 21, 0), row === 5 ? 12 : 19), 'W')
      })
    },
  },

  // A jump onto a loose pile of lines, which it squashes flat.
  compact: {
    role: 'D',
    x: 66,
    pose: t => ({ lift: JUMP[t % JUMP.length]! }),
    props: (canvas, t) => {
      const isFlat = t % JUMP.length >= LANDS && t % JUMP.length < JUMP.length - 2
      for (let i = 0; i < 5; i += 1) {
        fill(canvas, 54, 23 - i * (isFlat ? 1 : 2), 38, 1, i % 2 === 0 ? 'Z' : 'W')
      }
    },
    over: (canvas, t) => {
      const age = (t % JUMP.length) - LANDS
      if (age >= 0 && age < 4) ring(canvas, 73, 18, age + 1, 'Y')
    },
  },

  // The signal grows, and never gets there.
  offline: {
    role: 'C',
    x: 53,
    pose: t => ({ lift: breath(t), isBlinking: t % 20 >= 17 }),
    props: (canvas, t) => {
      computer(canvas)
      const time = Math.floor(t / 5) % 8
      wifi(canvas, Math.min(time, 3))
      if (time >= 5) cross(canvas, 86, 5)
      for (let i = 0; i < 3; i += 1) fill(canvas, 68 + i * 2, 14 - i * 2 - (t % 2), 1, 1, 'Y')
    },
  },

  spent: {
    role: 'D',
    x: 65,
    isResting: true,
    pose: t => ({ lift: t % 24 >= 12 ? -1 : 0, isBlinking: true }),
    props: (canvas, t) => {
      clockFace(canvas, 50, 4, t)
      fill(canvas, 62, 22, 34, 2, 'Q')
    },
    over: (canvas, t) => {
      // The head is lower in the art for blocks of six, and does not sink.
      const brow = canvas.blocks === 'sixths' ? 17 : t % 24 >= 12 ? 15 : 14
      nightcap(canvas, 68, brow - 10)
      snore(canvas, 87, 6, t)
    },
  },

  helperFail: {
    role: 'B',
    x: 57,
    shift: t => (t < 14 ? 0 : -Math.min(Math.floor((t - 14) / 4), 6)),
    pose: t => ({ lift: t < 6 ? at([2, 4, 5, 4, 2, 0], t) : -1, isBlinking: t % 16 >= 11 }),
    props: (canvas, t) => {
      computer(canvas)
      if (t >= 6) cross(canvas, 80, 5)
      if (t >= 10 && t < 34) sweat(canvas, 68, 6 + Math.floor((t - 10) / 4))
    },
  },

  portal: {
    role: 'A',
    x: 50,
    pose: t => ({ lift: t >= 10 && t < 16 ? at([1, 2, 3, 3, 2, 1], t - 10) : 0 }),
    props: (canvas, t) => portal(canvas, 84, 12, t),
    over: (canvas, t) => {
      const flown = Math.max(t - 8, 0) / 18
      if (flown < 1) {
        envelope(canvas, 62 + Math.round(flown * 17), 9 - Math.round(flown * (1 - flown) * 24))
      } else if (t < 30) {
        ring(canvas, 84, 12, t - 26, 'Y')
      }
    },
  },

  letter: {
    role: 'D',
    x: 51,
    pose: t => ({ lift: t >= 26 && t < 34 ? at([1, 3, 4, 4, 3, 1, 0, 0], t - 26) : 0 }),
    props: (canvas, t) => portal(canvas, 84, 12, t),
    over: (canvas, t) => {
      const flown = Math.min(Math.max(t - 8, 0) / 16, 1)
      if (t >= 8) envelope(canvas, 79 - Math.round(flown * 13), 9 + Math.round(flown * 4))
    },
  },

  job: {
    role: 'B',
    x: 53,
    pose: t => ({ lift: breath(t), isBlinking: t % 27 === 20 }),
    props: (canvas, t) => {
      terminal(canvas)
      // Three dashes bobbing in turn, to a tune.
      const up = Math.floor(t / 4) % 3
      for (let i = 0; i < 3; i += 1) fill(canvas, 78 + i * 5, i === up ? 13 : 15, 3, 1, 'G')
      note(canvas, 63 + (t % 8 < 4 ? 0 : 1), 6 - (Math.floor(t / 3) % 4))
    },
  },

  jobDone: {
    role: 'B',
    x: 53,
    pose: t => ({ lift: t < 24 ? at([0, 2, 4, 5, 4, 2, 0, 0], t) : 0 }),
    props: canvas => {
      terminal(canvas)
      tickMark(canvas, 79, 11)
    },
  },
}

/** How high the big one is, jump by jump, and when it lands on the pile. */
const JUMP = [9, 9, 9, 8, 8, 10, 12, 13, 13, 12, 9, 5, 5, 4, 4, 5, 5, 4, 4, 5, 5, 5, 7, 9] as const
const LANDS = 11

/** A picture with two lines beside it, cut to the screen. */
function card(canvas: Canvas, y: number) {
  for (let dy = 0; dy < 3; dy += 1) {
    const row = y + dy
    if (row < SCREEN.y || row >= SCREEN.y + SCREEN.h) continue
    fill(canvas, SCREEN.x + 1, row, 6, 1, 'Y')
    if (dy !== 1) fill(canvas, SCREEN.x + 9, row, dy === 0 ? 10 : 7, 1, 'W')
  }
}
