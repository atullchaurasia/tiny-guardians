import type { Canvas } from '../draw/canvas'
import { fill } from '../draw/canvas'
import type { Role } from '../sprites/ninjas'
import { ROLES, ninjas } from '../sprites/ninjas'
import { ninja } from './ninja'
import { bug, computer, plane, plus, ring, snore } from './props'
import { STAGE } from './stage'

/** How long each one-off lasts, in ticks. */
export const LASTS = {
  arrive: 48,
  attack: 76,
  done: 32,
  helperFail: 52,
  message: 48,
  portal: 44,
  letter: 44,
  job: 40,
  jobDone: 36,
} as const

/** Where the team lines up at the right of the stage; for a fight, at the left. */
const LINE: Record<Role, number> = { A: 28, B: 47, C: 64, D: 81 }
const FIGHT: Record<Role, number> = { A: 1, B: 18, C: 34, D: 51 }
/** At work: the leader at the computer, the helpers behind. */
const DESK: Record<Role, number> = { A: 53, B: 0, C: 18, D: 35 }

const FOES = [
  { w: 24, h: 20 },
  { w: 26, h: 22 },
  { w: 29, h: 24 },
] as const

const HOPS = [-1, 1, 3, 4, 4, 3, 1, -1] as const

export function placeOf(role: Role) {
  return { x: LINE[role], y: 6, w: ninjas[role].sprite[0]!.length + 2, h: 18 }
}

/** One by one they drop in, land in a ring of sparks and take their gear. */
export function arrive(canvas: Canvas, role: Role, tick: number, isCalm: boolean) {
  const age = tick - ROLES.indexOf(role) * 8
  if (age < 0) return
  const landed = 5
  const lift = age < landed ? (landed - age) * 4 : age < landed + 2 ? -1 : 0
  const x = LINE[role]
  ninja(canvas, role, x, tick, {
    lift,
    hasGear: age >= landed + 4,
    hasAura: age >= landed && age < landed + 16,
  })
  if (!isCalm) flash(canvas, role, x, age - landed)
}

/** Hops and confetti in each ninja's own colour. */
export function cheer(canvas: Canvas, role: Role, tick: number, hasConfetti: boolean) {
  const x = LINE[role]
  hop(canvas, role, x, tick, tick < LASTS.done - 4)
  if (tick >= LASTS.done || !hasConfetti) return
  for (let i = 0; i < 3; i += 1) {
    const y = 12 - ((tick + i * 7) % 16)
    plus(canvas, x + 2 + i * 5, y, ninjas[role].power)
  }
}

/** The bug walks in, they gear up, take turns to strike, and it bursts. */
export function attack(canvas: Canvas, tick: number, size: number, isCalm: boolean) {
  const foe = FOES[Math.min(Math.max(size, 1), FOES.length) - 1]!
  const foeX = STAGE.width - foe.w - 1
  const strikes = ROLES.map((_, i) => 36 + i * 5)
  const isHit = !isCalm && strikes.some(at => tick >= at && tick < at + 2)
  const burst = tick - 56

  if (burst < 0) {
    const walked = Math.max(foeX, STAGE.width - tick * 2)
    bug(canvas, walked, foe.w, foe.h, walked > foeX ? tick : 0, isHit)
  } else if (burst < 7 && !isCalm) {
    const middle = STAGE.height - Math.floor(foe.h / 2)
    ring(canvas, foeX + Math.floor(foe.w / 2), middle, burst, 'W')
    ring(canvas, foeX + Math.floor(foe.w / 2), middle, burst + 2, 'Y')
  }

  ROLES.forEach((role, i) => {
    const home = FIGHT[role]
    if (burst >= 0) return hop(canvas, role, home, tick + i * 2, tick < LASTS.attack - 4)

    const geared = 12 + i * 5
    // Eight ticks there and back, striking halfway.
    const leap = (tick - (strikes[i]! - 4)) / 8
    const isLeaping = leap > 0 && leap < 1
    const reach = isLeaping ? 1 - Math.abs(leap * 2 - 1) : 0
    const x = Math.round(home + (foeX - 9 - home) * reach)
    ninja(canvas, role, x, tick, {
      lift: isLeaping ? Math.round(leap * (1 - leap) * 32) : 0,
      hasGear: tick >= geared + 2,
      hasAura: tick >= geared,
    })
    if (!isCalm) flash(canvas, role, home, tick - geared)
  })
}

/** The fight where there is room for the leader alone. */
export function duel(canvas: Canvas, x: number, tick: number, isCalm: boolean) {
  hop(canvas, 'A', x, tick, tick < LASTS.attack - 4)
  if (!isCalm && tick % 16 < 5 && tick < 60) flash(canvas, 'A', x, tick % 16)
}

function hop(canvas: Canvas, role: Role, x: number, tick: number, isHopping: boolean) {
  const time = tick + ROLES.indexOf(role) * 3
  ninja(canvas, role, x, tick, {
    lift: isHopping ? HOPS[time % HOPS.length]! : 0,
    hasGear: true,
    hasAura: isHopping,
  })
}

function flash(canvas: Canvas, role: Role, x: number, age: number) {
  if (age < 0 || age >= 5) return
  const { sprite, power } = ninjas[role]
  ring(canvas, x + sprite[0]!.length / 2, STAGE.height - 6, age, power)
}

/** A helper pops in beside the leader; `age` counts from when it joined. */
export function join(
  canvas: Canvas,
  role: Role,
  tick: number,
  age: number,
  isCalm: boolean,
  x = LINE[role],
) {
  const time = tick + ROLES.indexOf(role) * 7
  ninja(canvas, role, x, tick, {
    lift: age < 6 ? [1, 3, 5, 5, 3, 1][age]! : time % 20 >= 12 ? -1 : 0,
    isBlinking: time % 41 === 30,
    hasGear: age >= 4,
    hasAura: age < 24,
  })
  if (!isCalm) flash(canvas, role, x, age)
}

/** The leader throws a paper plane, and the helper catches it. */
export function message(canvas: Canvas, tick: number) {
  const flown = Math.min(Math.max(tick - 6, 0) / 24, 1)
  ninja(canvas, 'A', LINE.A, tick, { lift: tick >= 4 && tick < 9 ? 2 : 0, hasGear: true })
  const lift = tick >= 30 && tick < 38 ? HOPS[tick - 30]! : 0
  ninja(canvas, 'C', 78, tick, { lift, hasGear: true })
  if (tick < 6 || tick >= 36) return
  const x = 44 + Math.round(flown * 28)
  const y = 5 - Math.round(flown * (1 - flown) * 20)
  plane(canvas, x, y)
  // It leaves a trail.
  for (let i = 1; i <= 3 && flown < 1; i += 1) fill(canvas, x - i * 4, y + 4 + (i >> 1), 1, 1, '1')
}

/** Fast asleep, each breathing in its own time. */
export function doze(canvas: Canvas, role: Role, x: number, tick: number, canSnore: boolean) {
  const time = tick + ROLES.indexOf(role) * 9
  ninja(canvas, role, x, tick, { lift: time % 36 >= 18 ? -1 : 0, isBlinking: true })
  if (canSnore && (role === 'A' || role === 'C')) snore(canvas, x + 11, 9, time)
}

/** The leader at the computer, and a helper behind for each subagent. */
export function atDesk(canvas: Canvas, ages: readonly number[], tick: number, isCalm: boolean) {
  computer(canvas)
  ages.slice(0, 3).forEach((age, i) => {
    const role = ROLES[i + 1]!
    join(canvas, role, tick, age, isCalm, DESK[role])
  })
  join(canvas, 'A', tick, 99, isCalm, DESK.A)
}

export const lineX = (role: Role) => LINE[role]
