import type { ClientModule, ClientSurface } from 'claude-code'

import type { Scene } from '../types'
import { toHalves, toQuarters, toSixths } from './draw/cells'
import { toRects } from './draw/pixels'
import type { StageShow } from './scenes/draw'
import { CLICK_TICKS, CORNER, STAGE, TICK_MS, castOf, crop, draw } from './scenes/draw'
import { PROGRAM } from './scenes/program'
import type { Area, Art } from './scenes/stage'
import { GRAIN, MOST_FOOTING } from './scenes/stage'
import { LASTS } from './scenes/team'
import type { Sprite } from './sprites/ninjas'
import { palette } from './sprites/ninjas'
import { lastingShowOf, showOf } from './state'

export type StageProps = {
  scene: Scene
  /** Every animation in turn, whatever goes on. */
  isDemo: boolean
  isCalm: boolean
  /** In a strip of its own, where nothing is beneath and the top may be cut. */
  isBand: boolean
  art: Art
  /** The room there is, in cells. */
  columns: number
  rows: number
}

type Surface = ClientSurface<Sprite>

/** A show stays this long, so quick tools do not flicker. */
const HOLD_TICKS = 8

/** The least that shows a ninja with its props, in pixels. */
const SCENE_WIDTH = 46

/** Where a still picture is taken: props all there, feet on the ground. */
const STILL_TICK = 59

/** Five quiet minutes, and they fall asleep. */
const SLEEP_TICKS = 3000

type Clock = {
  /** The hooks' last word; what it shows is taken up once the show had its time. */
  props: StageProps
  show: StageShow
  beat: number
  foe: number
  tick: number
  /** Ticks since the clock started, whatever showed. */
  time: number
  /** When each helper was first seen. */
  joined: Map<string, number>
  click?: { x: number; at: number }
  isEntering: boolean
  /** Which number of the demo is on; past the last one it is over. */
  number?: number
  /** The parts that had something beneath them, left out until the next show. */
  hidden: Set<string>
  /** Rows of text the team stands above, and for how many ticks there were others. */
  footing: number
  unsteady: number
  shown: string
  stop: () => void
}

// One clock for each stage on screen, gone while nothing should move.
const clocks = new WeakMap<Surface, Clock>()

const Stage: ClientModule<StageProps, Sprite> = (props, surface) => {
  const isMoving = surface.isWindowFocused && !surface.isMotionReduced
  const clock = isMoving ? start(surface, props) : stop(surface)
  if (clock) clock.props = props

  const sprite = clock ? picture(clock, surface) : still(props, surface)
  const { Box, Text } = surface.elements
  const title = clock?.number === undefined ? undefined : PROGRAM[clock.number]?.name
  const caption = title !== undefined && (
    <Box position="absolute" top={0} left={0}>
      <Text>{title}</Text>
    </Box>
  )

  if (props.art === 'boxes') {
    const { across, down } = GRAIN.boxes

    return (
      <Box width="100%" height="100%">
        {toRects(sprite, palette).map(r => (
          <Box
            position="absolute"
            left={r.x / across}
            top={r.y / down}
            width={r.w / across}
            height={r.h / down}
            backgroundColor={r.color}
          />
        ))}
        {caption}
      </Box>
    )
  }

  const toLines = { halves: toHalves, quarters: toQuarters, sixths: toSixths }[props.art]

  return (
    <Box flexDirection="column">
      {toLines(sprite, palette).map(line => (
        <Box>
          {line.map(run => (
            <Text color={run.color} backgroundColor={run.backgroundColor}>
              {run.text}
            </Text>
          ))}
        </Box>
      ))}
      {caption}
    </Box>
  )
}

export default Stage

function start(surface: Surface, props: StageProps): Clock {
  const running = clocks.get(surface)
  if (running) return running

  const clock: Clock = {
    props,
    show: showOf(props.scene),
    beat: props.scene.beat,
    foe: props.scene.foe,
    tick: 0,
    time: 0,
    // Those already at work do not pop in again.
    joined: new Map(props.scene.helpers.map(id => [id, -99])),
    isEntering: false,
    hidden: new Set(),
    footing: footingOf(surface, props),
    unsteady: 0,
    shown: '',
    stop: () => {
      stopClock()
      stopListening()
    },
  }
  const stopClock = surface.every(TICK_MS, () => advance(clock, surface))
  const stopListening = surface.onPointer(event => {
    if (event.type !== 'down' || clock.click) return
    const { columns, art } = clock.props
    const { across } = GRAIN[art]
    const x = Math.floor((event.fine?.x ?? event.x) * across)
    clock.click = { x: x + STAGE.width - columns * across, at: clock.time }
  })
  clocks.set(surface, clock)

  return clock
}

function stop(surface: Surface): undefined {
  clocks.get(surface)?.stop()
  clocks.delete(surface)
}

function advance(clock: Clock, surface: Surface) {
  clock.tick += 1
  clock.time += 1
  const { scene } = clock.props
  for (const id of scene.helpers) if (!clock.joined.has(id)) clock.joined.set(id, clock.time)
  if (clock.click && clock.time - clock.click.at >= CLICK_TICKS) clock.click = undefined

  if (clock.props.isDemo) {
    perform(clock, surface)
  } else if (clock.number !== undefined) {
    clock.number = undefined
    clock.beat = scene.beat
    clock.foe = scene.foe
    change(clock, showOf(scene))
  } else if (scene.beat !== clock.beat && (isResting(clock.show) || clock.tick >= HOLD_TICKS)) {
    const next = showOf(scene)
    clock.beat = scene.beat
    clock.foe = scene.foe
    change(clock, next)
  } else if (clock.show === 'idle' && clock.tick >= SLEEP_TICKS) {
    change(clock, 'asleep')
  } else if (clock.show === 'asleep' && clock.click) {
    change(clock, 'idle')
  } else {
    const lasts = lengthOf(clock.show)
    // Said again now and then, in case the first word was lost.
    if (clock.tick >= lasts && (clock.tick - lasts) % 10 === 0) surface.post({ settled: clock.beat })
  }

  // Text that only passes by does not move them.
  const footing = footingOf(surface, clock.props)
  clock.unsteady = footing === clock.footing ? 0 : clock.unsteady + 1
  if (clock.unsteady >= HOLD_TICKS) {
    clock.footing = footing
    clock.unsteady = 0
    clock.hidden.clear()
  }

  const before = clock.shown
  const next = picture(clock, surface)
  if (clock.shown !== before) surface.setState(next)
}

/** Moves the demo on to its next number, and says so when that was the last. */
function perform(clock: Clock, surface: Surface) {
  const now = PROGRAM[clock.number ?? -1]
  if (clock.number !== undefined && !now) {
    // Said again now and then, in case the first word was lost.
    if (clock.tick % 10 === 0) surface.post({ isDemoOver: true })
    return
  }
  if (now && clock.tick < (now.from ?? 0) + now.ticks) return

  clock.number = (clock.number ?? -1) + 1
  const next = PROGRAM[clock.number]
  change(clock, next?.show ?? 'idle')
  clock.tick = next?.from ?? 0
  clock.click = next?.isClicked && { x: STAGE.width - 13, at: clock.time }
}

function change(clock: Clock, show: StageShow) {
  clock.isEntering = castOf(show) !== castOf(clock.show)
  clock.show = show
  clock.tick = 0
  clock.hidden.clear()
}

function isResting(show: StageShow): boolean {
  return show === 'idle' || show === 'asleep'
}

function lengthOf(show: StageShow): number {
  return show in LASTS ? LASTS[show as keyof typeof LASTS] : Infinity
}

function picture(clock: Clock, surface: Surface): Sprite {
  const { props, show, tick, foe, isEntering, hidden, click, time, joined } = clock
  const number = clock.number === undefined ? undefined : PROGRAM[clock.number]
  const helpers = number
    ? // One by one, a little over a second apart.
      Array.from({ length: number.helpers ?? 0 }, (_, i) => tick - i * 12).filter(age => age >= 0)
    : props.scene.helpers.map(id => time - (joined.get(id) ?? time))
  const stage = draw({
    show,
    tick,
    foe: number ? 1 : foe,
    bug: number ? 0 : props.scene.bug,
    helpers,
    isEntering,
    isCalm: props.isCalm,
    isNarrow: isNarrow(props),
    ...blocksOf(props.art),
    ...(click && { click: { x: click.x, age: time - click.at } }),
    isFree: (id, area) => {
      // The demo was asked for, so it plays over the text.
      if (!isClear(number ? [] : surface.beneath, props, area, clock.footing)) hidden.add(id)
      return !hidden.has(id)
    },
  })
  const sprite = fit(stage, props, clock.footing)
  clock.shown = sprite.join()

  return sprite
}

/** One picture of the act, for reduced motion and a window without focus. */
function still(props: StageProps, surface: Surface): Sprite {
  const { bug, helpers } = props.scene
  const show = lastingShowOf(props.scene)
  const footing = footingOf(surface, props)
  const stage = draw({
    show,
    tick: show === 'idle' ? 0 : STILL_TICK,
    bug,
    foe: 0,
    helpers: helpers.map(() => 99),
    isEntering: false,
    isCalm: true,
    isNarrow: isNarrow(props),
    ...blocksOf(props.art),
    isFree: (_, area) => isClear(surface.beneath, props, area, footing),
  })

  return fit(stage, props, footing)
}

function isNarrow({ columns, art }: StageProps): boolean {
  return art === 'halves' && columns < SCENE_WIDTH
}

function blocksOf(art: Art) {
  return art === 'quarters' || art === 'sixths' ? { blocks: art } : {}
}

/** The stage in the room there is, raised by the rows of text at its foot. */
function fit(stage: Sprite, { columns, rows, art }: StageProps, footing: number): Sprite {
  const { across, down } = GRAIN[art]
  const cut = crop(stage, columns * across, rows * down)
  const blank = '.'.repeat(cut[0]!.length)
  // Room above the stage is there to rise into.
  const sprite = [...Array<string>(rows * down - cut.length).fill(blank), ...cut]

  return [...sprite.slice(footing * down), ...Array<string>(footing * down).fill(blank)]
}

/**
 * How many rows of text there are under the corner's feet: a hint or two, which
 * the team stands on. More than that is the conversation, and stays beneath.
 */
function footingOf(surface: Surface, { columns, rows, art }: StageProps): number {
  const left = columns - CORNER.width / GRAIN[art].across
  const tops = surface.beneath
    .filter(shape => shape.x + shape.columns > left && shape.y + shape.rows > rows - MOST_FOOTING - 1)
    .map(shape => Math.ceil(rows - shape.y))
  const highest = Math.max(0, ...tops)

  return highest > MOST_FOOTING ? 0 : highest
}

/** Whether an area of the stage is in the room there is, with no text beneath. */
function isClear(beneath: Surface['beneath'], props: StageProps, area: Area, footing: number): boolean {
  const { columns, rows } = props
  const { across, down } = GRAIN[props.art]
  const x = area.x / across - (STAGE.width / across - columns)
  const y = area.y / down - (STAGE.height / down - rows) - footing
  const w = area.w / across
  const h = area.h / down
  if (x < 0 || (y < 0 && !props.isBand)) return false

  return !beneath.some(
    shape =>
      shape.x < x + w &&
      shape.x + shape.columns > x &&
      shape.y < y + h &&
      shape.y + shape.rows > y,
  )
}
