import type { Canvas } from '../draw/canvas'
import { fill, stamp } from '../draw/canvas'
import type { Role } from '../sprites/ninjas'
import { ninjas } from '../sprites/ninjas'
import { STAGE } from './stage'

export type Pose = {
  /** Pixels off the ground; below 0 is a squash. */
  lift?: number
  isBlinking?: boolean
  /** The tails of the leader's headband blow about. */
  isFluttering?: boolean
  hasGear?: boolean
  hasAura?: boolean
}

/** Draws a ninja with its left foot side at `x`, standing on the ground. */
export function ninja(canvas: Canvas, role: Role, x: number, tick: number, pose: Pose) {
  if (canvas.blocks === 'quarters') return snug(canvas, role, x, tick, pose)
  if (canvas.blocks === 'sixths') return fine(canvas, role, x, tick, pose)
  const { sprite, squash, power } = ninjas[role]
  const lift = pose.lift ?? 0
  let rows = [...sprite]
  if (pose.isBlinking) rows = rows.map(row => row.replaceAll('k', 'e'))
  if (pose.isFluttering && role === 'A') {
    rows[2] = '...rrrrrr.rr'
    rows[3] = '...nffffnrr.'
  }
  // A squash drops one row of the body, so the head sinks and the feet stay put.
  if (lift < 0) rows = rows.filter((_, y) => y !== squash)

  const top = STAGE.height - rows.length - Math.max(lift, 0)
  if (pose.hasAura) aura(canvas, x, top, sprite[0]!.length, rows.length, tick, power)
  stamp(canvas, rows, x, top)
  if (pose.hasGear) gear(canvas, role, x, top, tick)
}

/** The small art for blocks of two pixels by three, on their grid as `snug` is on its own. */
function fine(canvas: Canvas, role: Role, at: number, tick: number, pose: Pose) {
  const { fine: art, power } = ninjas[role]
  const x = at & ~1
  const lift = Math.max(pose.lift ?? 0, 0)
  const raised = lift - (lift % 3)
  let rows = [...art]
  if (pose.isBlinking) rows = rows.map(row => row.replaceAll('k', 'f'))
  if (pose.isFluttering && role === 'A') rows[3] = rows[3]!.replace('r', '.')
  const top = STAGE.height - rows.length - raised
  if (pose.hasAura) {
    ;[-2, rows[0]!.length + 2].forEach((dx, i) => {
      const rise = (tick + i * 7) % 15
      fill(canvas, x + dx, STAGE.height - raised - rise, 1, 2, power)
    })
  }
  stamp(canvas, rows, x, top)
  if (pose.hasGear) gear(canvas, role, x + 1, top + ((pose.lift ?? 0) < 0 ? 1 : 0), tick)
}

/**
 * The small art. It keeps to the grid of the terminal's cells, two pixels across
 * and two down at a time, so that no cell needs more colours than it can hold.
 */
function snug(canvas: Canvas, role: Role, at: number, tick: number, pose: Pose) {
  const { snug: art, power } = ninjas[role]
  const x = at - (at % 2)
  const lift = Math.max(pose.lift ?? 0, 0) & ~1
  let rows = [...art]
  if (pose.isBlinking) rows = rows.map(row => row.replaceAll('k', 'f'))
  if (pose.isFluttering && role === 'A') {
    rows[0] = '....nnnn..rr'
    rows[1] = '..rrrrrrrr..'
  }
  const top = STAGE.height - 12 - lift
  if (pose.hasAura) {
    const width = art[0]!.length
    ;[-2, width].forEach((dx, i) => {
      const rise = ((tick + i * 7) % 14) & ~1
      fill(canvas, x + dx, STAGE.height - lift - rise, 1, 2, power)
    })
  }
  stamp(canvas, rows.flatMap(row => [row, row]), x, top)
  // Too small to squash: the gear alone sinks with each breath.
  if (pose.hasGear) gear(canvas, role, x + 1, top + ((pose.lift ?? 0) < 0 ? 2 : 0), tick)
}

function gear(canvas: Canvas, role: Role, x: number, top: number, tick: number) {
  if (role === 'A') {
    for (let i = 0; i <= 8; i += 1) fill(canvas, x + 11 + Math.round(i * 0.75), top + 5 - i, 2, 1, 's')
  }
  if (role === 'B') star(canvas, x + 13, top + 2, tick)
  if (role === 'C') fill(canvas, x + 14, top, 2, 12, 'h')
}

/** The spinning throwing star, five pixels across. */
export function star(canvas: Canvas, x: number, y: number, tick: number) {
  const isPlus = tick % 4 < 2
  for (let i = 0; i < 5; i += 1) {
    fill(canvas, x + i, isPlus ? y + 2 : y + i, 1, 1, 's')
    fill(canvas, isPlus ? x + 2 : x + 4 - i, y + i, 1, 1, 's')
  }
}

function aura(
  canvas: Canvas,
  x: number,
  top: number,
  width: number,
  height: number,
  tick: number,
  pixel: string,
) {
  const sides = [-1, width, 1, width - 2]
  sides.forEach((dx, i) => {
    const rise = (tick + i * 4) % (height + 3)
    fill(canvas, x + dx, top + height - rise, 1, 2, pixel)
  })
}
