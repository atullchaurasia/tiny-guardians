/** The stage in pixels, and the corner of it one ninja alone stands in. */
export const STAGE = { width: 96, height: 24 } as const
export const CORNER = { width: 19, height: 16 } as const

/**
 * How the stage is drawn: `boxes` on the desktop. In a terminal `halves`, the
 * same art at twice the size; about the desktop's size are `quarters`, simple
 * art that any terminal shows, and `sixths`, close to the desktop's art.
 */
export type Art = 'boxes' | 'halves' | 'quarters' | 'sixths'

/** Pixels across and down one character cell. */
export const GRAIN: Record<Art, { across: number; down: number }> = {
  boxes: { across: 2, down: 4 },
  halves: { across: 1, down: 2 },
  quarters: { across: 2, down: 4 },
  sixths: { across: 2, down: 3 },
}

/** The most a terminal lets float, in cells: one ninja, and a little beside it. */
export const FLOAT = { columns: 40, rows: 8 } as const

/** Rows of text at their feet that the team can stand on, where there is room to rise. */
export const MOST_FOOTING = 2

export type Area = { x: number; y: number; w: number; h: number }
