/** One character per pixel; `.` is transparent. */
export type Sprite = readonly string[]
export type Palette = Readonly<Record<string, string>>

/** Lower case: the ninjas. Upper case: props. Digits: power colours. */
export const palette: Palette = {
  n: '#464E78',
  d: '#2D3250',
  f: '#F0C8A5',
  k: '#141419',
  r: '#DC4B4B',
  h: '#8C6441',
  s: '#D2DAE8',
  y: '#FAD75A',
  // A closed eye.
  e: '#A87C5F',
  A: '#829691',
  B: '#BE3C5A',
  D: '#141719',
  F: '#FF8CB4',
  G: '#64DC82',
  H: '#7A6428',
  M: '#787D8C',
  P: '#785AC8',
  R: '#C83C46',
  S: '#AAB2C0',
  U: '#5A8CE6',
  W: '#F0F0F0',
  Y: '#FFDC5A',
  1: '#EB5A5A',
  2: '#FAD75A',
  3: '#96DCA0',
  4: '#96A0FF',
}

/** A leads, B is quick, C is wise, D is strong. */
export type Role = 'A' | 'B' | 'C' | 'D'

export const ROLES = ['A', 'B', 'C', 'D'] as const

export type Ninja = {
  sprite: Sprite
  /** For a terminal: six rows, each two pixels high, with at most two colours a cell. */
  snug: Sprite
  /** The same for blocks of two pixels by three: nine rows, close to `sprite`. */
  fine: Sprite
  /** The body row that goes when the ninja squashes. */
  squash: number
  /** Palette key of the aura and confetti. */
  power: string
}

export const ninjas: Record<Role, Ninja> = {
  A: {
    squash: 6,
    power: '1',
    snug: [
      '....nnnn....',
      '..rrrrrrrrrr',
      '..nfkffkfn..',
      '.fnnnddnnnf.',
      '..rrrrrrrr..',
      '..dd....dd..',
    ],
    fine: [
      '....nnnnnn....',
      '....nnnnnn....',
      '....rrrrrrrr..',
      '....nffffn.r..',
      '....nfkfkn....',
      '....nnnnnn....',
      '.f.nnddddnn.f.',
      '....rrrrrr....',
      '...dnnnnnnd...',
    ],
    sprite: [
      '....nnnn....',
      '...nnnnnn...',
      '...rrrrrrrr.',
      '...nffffn.rr',
      '...nfkfkn...',
      '...nnnnnn...',
      '..nnnddnnn..',
      '.f.nddddn.f.',
      '...rrrrrr...',
      '...nn..nn...',
      '..dd....dd..',
    ],
  },
  B: {
    squash: 7,
    power: '2',
    snug: [
      '............',
      '..nnnnnnnn..',
      '..nfkffkfn..',
      '.fnnnnnnnnf.',
      '..nnyyyynn..',
      '..dd....dd..',
    ],
    fine: [
      '............',
      '....nnnn....',
      '..nnnnnnnn..',
      '..nffffffn..',
      '..nfkffkfn..',
      '..nnnnnnnn..',
      '.fnnnnnnnnf.',
      '..nnyyyynn..',
      '..ddnnnndd..',
    ],
    sprite: [
      '....nnnn....',
      '..nnnnnnnn..',
      '..nffffffn..',
      '..nffkffkn..',
      '..nnnnnnnn..',
      '.fnnnyynnnf.',
      '...nnnnnn...',
      '...nnnnnn...',
      '..ddd..ddd..',
    ],
  },
  C: {
    squash: 7,
    power: '3',
    snug: [
      '....yyyyyy....',
      'yyyyyyyyyyyyyy',
      '....fkffkf....',
      '...fnnnnnnf...',
      '....rrrrrr....',
      '....dd..dd....',
    ],
    fine: [
      '......yy......',
      '..yyyyyyyyyy..',
      'yyyyyyyyyyyyyy',
      '....ffffff....',
      '....fkffkf....',
      '....nnnnnn....',
      '.f.nnddddnn.f.',
      '....rrrrrr....',
      '...dnnnnnnd...',
    ],
    sprite: [
      '......yy......',
      '....yyyyyy....',
      '..yyyyyyyyyy..',
      'yyyyyyyyyyyyyy',
      '....ffffff....',
      '....fkffkf....',
      '....nnnnnn....',
      '...nnnddnnn...',
      '..f.nddddn.f..',
      '....rrrrrr....',
      '....nn..nn....',
      '...dd....dd...',
    ],
  },
  D: {
    squash: 8,
    power: '4',
    snug: [
      '....dddddd....',
      '....fkffkf....',
      'nnnnnnnnnnnnnn',
      'ffnnnnnnnnnnff',
      '..yyyyyyyyyy..',
      '..dddd..dddd..',
    ],
    fine: [
      '....dddddd....',
      '...dddddddd...',
      '...dddddddd...',
      '...dffffffd...',
      '...dfkffkfd...',
      '...dddddddd...',
      '.fnnnnnnnnnnf.',
      '.fnnyyyyyynnf.',
      '..dddnnnnddd..',
    ],
    sprite: [
      '....dddddd....',
      '...dddddddd...',
      '...dffffffd...',
      '...dfkffkfd...',
      '...dddddddd...',
      '.nnnnnnnnnnnn.',
      'fnnnnnnnnnnnnf',
      'fnnyyyyyyynnnf',
      '.nnnnnnnnnnnn.',
      '...nnn..nnn...',
      '..ddd....ddd..',
    ],
  },
}
