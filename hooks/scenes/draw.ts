import { blank, toSprite } from '../draw/canvas'
import type { Role, Sprite } from '../sprites/ninjas'
import { ROLES, ninjas } from '../sprites/ninjas'
import type { Show } from '../state'
import type { Pose } from './ninja'
import { ninja } from './ninja'
import { bug, butterfly, hearts, moon, more, smoke } from './props'
import { solos } from './solo'
import type { Area } from './stage'
import { CORNER, STAGE } from './stage'
import { arrive, attack, cheer, doze, duel, join, lineX, message, placeOf } from './team'

/** One tick is one frame of 100 ms. */
export const TICK_MS = 100

export type StageShow = Show | 'asleep'

export type Picture = {
  show: StageShow
  tick: number
  bug: number
  foe: number
  /** How long ago each helper joined, in ticks, oldest first. */
  helpers: readonly number[]
  /** Someone else comes on, or from somewhere else: in a puff of smoke. */
  isEntering: boolean
  isCalm: boolean
  /** For small art in a terminal. */
  blocks?: 'quarters' | 'sixths'
  /** Where on the stage someone clicked, and how long ago. */
  click?: { x: number; age: number }
  /** Whether nothing is in the way there. The corner is always drawn. */
  isFree: (id: string, area: Area) => boolean
}

const BUGS = [
  { w: 10, h: 9 },
  { w: 13, h: 11 },
  { w: 16, h: 14 },
] as const

const BUTTERFLY = { from: 300, to: 360 } as const

export const CLICK_TICKS = 20

/** Who is on, and where: smoke marks a change of it. */
export function castOf(show: StageShow): string {
  switch (show) {
    case 'idle':
      return 'idle'
    case 'done':
    case 'arrive':
    case 'attack':
    case 'helpers':
    case 'message':
    case 'asleep':
      return 'team'
    default:
      return `${solos[show].role}${solos[show].x}`
  }
}

export function draw(picture: Picture): Sprite {
  const { show, tick, isFree, isEntering, isCalm, click } = picture
  const canvas = blank(STAGE.width, STAGE.height)
  if (picture.blocks) canvas.blocks = picture.blocks

  switch (show) {
    case 'attack':
      if (isFree('fight', { x: 0, y: 2, w: STAGE.width, h: 22 })) {
        attack(canvas, tick, picture.foe, isCalm)
      } else {
        duel(canvas, cornerX('A'), tick, isCalm)
      }
      break

    case 'arrive':
    case 'done': {
      // It falls from above the heads, where there may be text or buttons.
      const hasConfetti = isFree('confetti', { x: 28, y: 0, w: 68, h: 13 })
      line(ROLES, role => {
        if (show === 'done') cheer(canvas, role, tick, hasConfetti)
        else arrive(canvas, role, tick, isCalm)
      })
      break
    }

    case 'helpers': {
      const ages = picture.helpers
      line(ROLES.slice(0, 1 + ages.length), (role, i) => {
        // The leader has been here all along.
        join(canvas, role, tick, i === 0 ? 99 : ages[i - 1]!, isCalm)
      })
      const extra = ages.length - 3
      if (extra > 0 && isFree('more', { x: 88, y: 0, w: 8, h: 6 })) more(canvas, 88, 1, extra)
      break
    }

    case 'message':
      if (isFree('message', { x: 28, y: 2, w: 68, h: 22 })) message(canvas, tick)
      else alone('A', idle(tick, true))
      break

    case 'asleep': {
      const hasSky = isFree('sky', { x: 28, y: 0, w: 68, h: 12 })
      if (hasSky) moon(canvas, 87, 1)
      const there = ROLES.filter(role => isFree(role, placeOf(role)))
      for (const role of there) doze(canvas, role, lineX(role), tick, hasSky)
      if (there.length === 0) doze(canvas, 'A', cornerX('A'), tick, false)
      waiting(26)
      break
    }

    case 'idle': {
      const time = tick % 400
      alone('A', idle(tick, isCalm))
      const isVisiting = !isCalm && time >= BUTTERFLY.from && time < BUTTERFLY.to
      if (isVisiting && isFree('butterfly', { x: 48, y: 0, w: 48, h: 13 })) {
        const flown = (time - BUTTERFLY.from) / (BUTTERFLY.to - BUTTERFLY.from)
        const x = 90 - Math.round(flown * 42)
        butterfly(canvas, x, 4 + Math.round(Math.sin(flown * 14) * 3), tick)
      }
      waiting(cornerX('A') - 2)
      break
    }

    default: {
      const solo = solos[show]
      if (isFree('solo', { x: 50, y: 2, w: 46, h: 22 })) {
        solo.props(canvas, tick)
        const x = solo.x + (solo.shift?.(tick) ?? 0)
        const isActive = !solo.isResting
        ninja(canvas, solo.role, x, tick, {
          lift: click ? hopOf(click.age) : 0,
          ...solo.pose(tick),
          hasGear: isActive,
          hasAura: isActive,
        })
        solo.over?.(canvas, tick)
        if (isEntering) smoke(canvas, solo.x + 6, tick)
        waiting(48)
      } else {
        const pose = solo.pose(tick)
        // The pile it stands on is not there.
        alone(solo.role, show === 'compact' ? { lift: Math.floor((tick % 8) / 4) * 3 } : pose)
        waiting(cornerX(solo.role) - 2)
      }
    }
  }

  if (click && isFree('hearts', { x: click.x - 8, y: 0, w: 18, h: 12 })) {
    hearts(canvas, click.x, click.age)
  }

  return toSprite(canvas)

  function alone(role: Role, pose: Pose) {
    const x = cornerX(role)
    const lift = click ? hopOf(click.age) : pose.lift
    ninja(canvas, role, x, tick, { ...pose, lift, hasGear: true })
    if (isEntering) smoke(canvas, x + ninjas[role].sprite[0]!.length / 2, tick)
  }

  /** Those of the team there is room for, or the leader in the corner. */
  function line(roles: readonly Role[], each: (role: Role, index: number) => void) {
    let count = 0
    roles.forEach((role, i) => {
      if (!isFree(role, placeOf(role))) return
      count += 1
      each(role, i)
    })
    if (count === 0) alone('A', idle(tick, true))
    waiting(26)
  }

  /** The bug that waits for its fight, its right side at `right`. */
  function waiting(right: number) {
    const size = BUGS[picture.bug - 1]
    if (!size) return
    const area = { x: right - size.w, y: STAGE.height - size.h, w: size.w, h: size.h }
    if (isFree('bug', area)) bug(canvas, area.x, size.w, size.h, tick >> 2)
  }
}

/** The left edge of a ninja standing in the corner, its gear inside the stage. */
function cornerX(role: Role): number {
  return { A: 77, B: 77, C: 79, D: 81 }[role]
}

function hopOf(age: number): number {
  return [1, 2, 3, 3, 2, 1, 0][age % 7]!
}

/** Breathing and blinking; unless calm, a fluttering headband and a hop. */
export function idle(tick: number, isCalm: boolean): Pose {
  const hops = [-1, -1, 1, 2, 2, 2, 1, -1, -1]
  const blink = tick % 43
  const flutter = tick % 97
  const hop = isCalm ? undefined : hops[(tick % 400) - 380]

  return {
    lift: hop ?? (tick % 24 >= 14 ? -1 : 0),
    isBlinking: blink === 30 || blink === 31,
    isFluttering: !isCalm && flutter >= 60 && flutter < 72 && flutter % 4 < 2,
  }
}

/** The bottom right part, for a place with less room. */
export function crop(stage: Sprite, columns: number, height: number): Sprite {
  return stage.slice(-height).map(row => row.slice(-columns))
}

export { CORNER, STAGE }
