import type { Sprite } from '../sprites/ninjas'

export type Canvas = string[][] & {
  /** For small art in a terminal: the blocks that its ninjas have to fit. */
  blocks?: 'quarters' | 'sixths'
}

export function blank(width: number, height: number): Canvas {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => '.'))
}

/** Fills a rectangle; what falls outside the canvas is left out. */
export function fill(canvas: Canvas, x: number, y: number, w: number, h: number, pixel: string) {
  for (let row = Math.max(y, 0); row < Math.min(y + h, canvas.length); row += 1) {
    const line = canvas[row]!
    for (let col = Math.max(x, 0); col < Math.min(x + w, line.length); col += 1) line[col] = pixel
  }
}

/** Stamps a sprite, leaving what is under its transparent pixels. */
export function stamp(canvas: Canvas, sprite: Sprite, x: number, y: number) {
  sprite.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      const pixel = row.charAt(dx)
      if (pixel !== '.') fill(canvas, x + dx, y + dy, 1, 1, pixel)
    }
  })
}

export function toSprite(canvas: Canvas): Sprite {
  return canvas.map(row => row.join(''))
}
