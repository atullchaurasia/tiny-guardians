import type { Palette, Sprite } from '../sprites/ninjas'

export type Rect = { x: number; y: number; w: number; h: number; color: string }

/** Merges equal neighbours along each row, then equal runs down the rows. */
export function toRects(sprite: Sprite, palette: Palette): Rect[] {
  const rects: Rect[] = []

  sprite.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const pixel = row.charAt(x)
      let end = x + 1
      while (end < row.length && row.charAt(end) === pixel) end += 1

      const color = palette[pixel]
      if (color !== undefined) {
        const above = rects.find(
          r => r.x === x && r.w === end - x && r.color === color && r.y + r.h === y,
        )
        if (above) above.h += 1
        else rects.push({ x, y, w: end - x, h: 1, color })
      }
      x = end
    }
  })

  return rects
}
