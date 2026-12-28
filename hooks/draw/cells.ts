import type { Palette, Sprite } from '../sprites/ninjas'

export type Run = { text: string; color?: string; backgroundColor?: string }

/** By which quarters are filled: 1 top left, 2 top right, 4 bottom left, 8 bottom right. */
const QUARTERS = ' ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█'

/**
 * By which of its six parts are filled, from the top left, row by row. Unicode
 * leaves out the four that were there already: none, both halves, and all.
 */
function sixth(bits: number): string {
  const known = { 0: ' ', 21: '▌', 42: '▐', 63: '█' }[bits]

  return known ?? String.fromCodePoint(0x1fb00 + bits - 1 - (bits > 21 ? 1 : 0) - (bits > 42 ? 1 : 0))
}

/** One pixel across and two down per character cell, as runs of half blocks: every colour is kept. */
export function toHalves(sprite: Sprite, palette: Palette): Run[][] {
  return toLines(sprite, 1, 2, (x, y) => {
    const upper = palette[sprite[y]!.charAt(x)]
    const lower = palette[sprite[y + 1]?.charAt(x) ?? '.']
    if (upper === undefined) return lower === undefined ? { text: ' ' } : { text: '▄', color: lower }

    return { text: '▀', color: upper, ...(lower !== undefined && { backgroundColor: lower }) }
  })
}

/**
 * Two pixels across and four down per character cell, as runs of quarter blocks.
 * A quarter is two pixels high. A cell holds two colours, or one where part of
 * it is see-through; the others take the nearest of those.
 */
export function toQuarters(sprite: Sprite, palette: Palette): Run[][] {
  return toLines(sprite, 2, 4, (x, y) =>
    toCell(
      [0, 1, 2, 3].map(i => {
        const col = x + (i % 2)
        const row = y + (i >> 1) * 2
        return (
          palette[sprite[row]?.charAt(col) ?? '.'] ?? palette[sprite[row + 1]?.charAt(col) ?? '.']
        )
      }),
      bits => QUARTERS.charAt(bits),
    ),
  )
}

/** Two pixels across and three down per cell, with the same limit on colours. */
export function toSixths(sprite: Sprite, palette: Palette): Run[][] {
  return toLines(sprite, 2, 3, (x, y) =>
    toCell(
      [0, 1, 2, 3, 4, 5].map(i => palette[sprite[y + (i >> 1)]?.charAt(x + (i % 2)) ?? '.']),
      sixth,
    ),
  )
}

/** Cells of so many pixels, equal neighbours joined into runs. */
function toLines(
  sprite: Sprite,
  across: number,
  down: number,
  cellAt: (x: number, y: number) => Run,
): Run[][] {
  const lines: Run[][] = []

  for (let y = 0; y < sprite.length; y += down) {
    const line: Run[] = []
    for (let x = 0; x < sprite[y]!.length; x += across) {
      const cell = cellAt(x, y)
      const last = line[line.length - 1]
      const isSame =
        last !== undefined &&
        last.text.startsWith(cell.text) &&
        last.color === cell.color &&
        last.backgroundColor === cell.backgroundColor
      if (isSame) last.text += cell.text
      else line.push(cell)
    }
    lines.push(line)
  }

  return lines
}

function toCell(parts: readonly (string | undefined)[], glyph: (bits: number) => string): Run {
  const filled = parts.filter(color => color !== undefined)
  const colors = [...new Set(filled)]
  if (colors.length === 0) return { text: ' ' }

  const isWhole = filled.length === parts.length
  if (!isWhole || colors.length === 1) {
    const color = colors.length === 1 ? colors[0]! : closest(colors.map(c => [c]), filled)[0]!
    return { text: glyph(bitsOf(parts.map(c => c !== undefined))), color }
  }

  const pairs = colors.flatMap((a, i) => colors.slice(i + 1).map(b => [a, b]))
  const [front, back] = pairs.length === 1 ? pairs[0]! : closest(pairs, filled)

  return {
    text: glyph(bitsOf(filled.map(c => distance(c, front!) <= distance(c, back!)))),
    color: front!,
    backgroundColor: back!,
  }
}

function bitsOf(isFilled: readonly boolean[]): number {
  return isFilled.reduce((sum, is, i) => sum + (is ? 1 << i : 0), 0)
}

/** The choice of colours that changes these the least. */
function closest(choices: readonly string[][], colors: readonly string[]): string[] {
  const costs = choices.map(choice =>
    colors.reduce((sum, c) => sum + Math.min(...choice.map(to => distance(c, to))), 0),
  )

  return choices[costs.indexOf(Math.min(...costs))]!
}

function distance(a: string, b: string): number {
  if (a === b) return 0
  const [x, y] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)]

  return [16, 8, 0].reduce((sum, at) => sum + (((x >> at) & 255) - ((y >> at) & 255)) ** 2, 0)
}
