import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Scene, Settings, Size } from '../types'
import type { Art } from './scenes/stage'
import { CORNER, FLOAT, GRAIN, MOST_FOOTING, STAGE } from './scenes/stage'
import { DEFAULTS, command, parse } from './settings'
import { START, reduce, showOf } from './state'
import type { Happening } from './state'


/** Columns between the team and the right end of the desktop's message box. */
const DESKTOP_INSET = 4

// Change the tag when the fields of a Scene change.
const scene = atom({ plugin: 'tiny-guardians', key: 'scene' } as const, START, {
  shape: 'scene-3',
})
const settings = atom({ plugin: 'tiny-guardians', key: 'settings' } as const, DEFAULTS, {
  shape: 'settings-4',
})
const isBroken = atom({ plugin: 'tiny-guardians', key: 'isBroken' } as const, false)
const isDemo = atom({ plugin: 'tiny-guardians', key: 'isDemo' } as const, false)
const faults = atom({ plugin: 'tiny-guardians', key: 'faults' } as const, 0)

const RETRY_MS = 30_000
const MOST_RETRIES = 5

/** Notes what happened. The ninjas never get in the way of the session. */
async function hear($: EngineInterface, happening: Happening) {
  try {
    await update($, scene, now => reduce(now, happening))
  } catch {
    // The next thing that happens puts the scene right.
  }
}

/** Work comes before play. */
async function endDemo($: EngineInterface) {
  try {
    await update($, isDemo, () => false)
  } catch {
    // It ends by itself.
  }
}

/** Whether a command was stopped, or goes on in the background. */
function fateOf(result: unknown): 'over' | 'stopped' | 'background' {
  if (typeof result !== 'object' || result === null) return 'over'
  if ('interrupted' in result && result.interrupted === true) return 'stopped'

  return 'backgroundTaskId' in result && result.backgroundTaskId !== undefined
    ? 'background'
    : 'over'
}

/** Whether a message goes to an agent of this session, or to another session. */
async function isHelper($: EngineInterface, to: string): Promise<boolean> {
  try {
    const agents = await $.agent.list()
    return agents.some(({ id, teammateId }) => id === to || teammateId?.split('@')[0] === to)
  } catch {
    return false
  }
}

async function setUp($: EngineInterface) {
  try {
    const stored = parse(await $.store.get('settings'))
    await update($, settings, () => stored)
    await $.command.register({
      name: 'guardians',
      description: 'Show, hide or calm the tiny ninjas',
      argumentHint: 'on | off | calm | demo',
      immediate: true,
    })
  } catch {
    // Without its settings the mod plays as it comes.
  }
}

/** Leaves the drawing out for a while, longer each time it fails. */
async function rest($: EngineInterface) {
  try {
    const count = await read($, faults)
    await update($, faults, n => n + 1)
    await update($, isBroken, () => true)
    if (count >= MOST_RETRIES) return
    $.clock.after(RETRY_MS * 2 ** count, () => update($, isBroken, () => false))
  } catch {
    // The engine has already left the drawing out.
  }
}

export const register: Register = (on, options) => {
  on('session.start', async ($, e, next) => {
    await setUp($)
    await hear($, { kind: 'start' })

    return next(e)
  })

  on('command.run', { command: 'guardians' }, async ($, e) => {
    const answer = command(e.args, parse(await read($, settings)))
    await update($, settings, () => answer.settings)
    await update($, isDemo, () => answer.isDemo === true)
    await $.store.set('settings', answer.settings)

    return { text: answer.text }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await endDemo($)
    await hear($, e.agentId === undefined ? { kind: 'turn' } : { kind: 'helperJoined', id: e.agentId })

    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    if (e.agentId !== undefined) return yield* next(e)

    await hear($, { kind: 'step' })
    const stream = next(e)
    let last = ''
    for await (const piece of stream) {
      // Text comes in many pieces; only the first of a run is news.
      if (piece.kind === 'tool') {
        await hear($, { kind: 'tool', name: piece.name })
      } else if (piece.kind !== last && (piece.kind === 'text' || piece.kind === 'thinking')) {
        await hear($, { kind: piece.kind })
      }
      if (piece.kind !== 'engine') last = piece.kind
      yield piece
    }

    return await stream.result
  })

  // Heard where a command runs, so one the person refused is no failure.
  on('tool.run', { tool: ['Bash', 'PowerShell'] }, async ($, e, next) => {
    const ran = await next(e)
    const isOurs = e.agentId === undefined && !next.signal.aborted && ran.deny === undefined
    const fate = isOurs ? fateOf(ran.result) : 'stopped'
    if (fate === 'background') await hear($, { kind: 'jobStarted' })
    if (fate === 'over') await hear($, { kind: ran.isError ? 'failed' : 'passed' })

    return ran
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await hear($, { kind: 'end', reason: e.reason })
    } else {
      await hear($, { kind: 'helperLeft', id: e.agentId, hasFailed: e.reason === 'error' })
    }

    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    switch (e.origin.kind) {
      case 'peer':
      case 'peer-send-message':
      case 'projects-relay':
      case 'channel':
        await hear($, { kind: 'received' })
        break
      case 'task-notification':
        await hear($, { kind: 'jobEnded' })
        break
    }

    return next(e)
  })

  on('session.send', async ($, e, next) => {
    const sent = await next(e)
    if (sent.isDelivered && e.agentId === undefined) {
      await hear($, { kind: 'sent', to: (await isHelper($, e.to)) ? 'helper' : 'session' })
    }

    return sent
  })

  on('session.compact', async ($, e, next) => {
    // One worked out ahead of time changes nothing the person sees.
    if (e.trigger === 'precompute' || e.agentId !== undefined) return next(e)

    await hear($, { kind: 'compacting', isOver: false })
    try {
      return await next(e)
    } finally {
      await hear($, { kind: 'compacting', isOver: true })
    }
  })

  // A request that failed and is being tried again.
  on('session.append', { door: 'notice' }, async ($, e, next) => {
    if (e.message.name === 'api_error' && e.agentId === undefined) {
      await hear($, { kind: 'trouble', trouble: 'offline' })
    }

    return next(e)
  })

  on('classic.StopFailure', async ($, e, next) => {
    if (e.agent_id === undefined) {
      if (e.error === 'rate_limit' || e.error === 'billing_error') {
        await hear($, { kind: 'trouble', trouble: 'spent' })
      } else if (['overloaded', 'server_error', 'unknown'].includes(e.error)) {
        await hear($, { kind: 'trouble', trouble: 'offline' })
      }
    }

    return next(e)
  })

  on('session.load', async ($, e, next) => {
    const loaded = await next(e)
    if (loaded.skip === undefined) await hear($, { kind: 'load' })

    return loaded
  })

  on('ui.message', async ($, e, next) => {
    const data = e.data
    if (typeof data === 'object' && data !== null && 'settled' in data) {
      if (typeof data.settled === 'number') await hear($, { kind: 'settled', beat: data.settled })
    }
    if (typeof data === 'object' && data !== null && 'isDemoOver' in data) await endDemo($)

    return next(e)
  })

  on('ui.fault', async ($, e, next) => {
    await rest($)

    return next(e)
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' && e.surface !== 'desktop') return next(e)
    const now = parse(await read($, settings))
    const { isOff, isCalm, terminalSize } = now
    if (isOff || (await read($, isBroken))) return next(e)
    const isOnBand =
      e.surface === 'terminal' && hasBand(e.viewport, now, await read($, scene), await read($, isDemo))
    if (isOnBand) return next(e)

    const { floatRows, floatColumns } = e.props
    const right = e.surface === 'desktop' ? DESKTOP_INSET : 0
    const columns = floatColumns - right
    const place = placeIn(columns, floatRows, e.surface === 'desktop' ? 'boxes' : TERMINAL_ART[terminalSize])
    if (!place) return next(e)

    const { Box, Client } = $.ui.resolve(e)

    // The cell itself is empty, so it takes no room; the team floats from it.
    return (
      <Box width={0} height={0}>
        <Box
          position="absolute"
          anchor="above"
          right={right}
          width={place.columns}
          height={place.rows}
        >
          <Client
            key="stage"
            module="./stage.tsx"
            props={{
              scene: await read($, scene),
              isDemo: await read($, isDemo),
              isCalm,
              isBand: false,
              ...place,
            }}
            width={place.columns}
            height={place.rows}
          />
        </Box>
      </Box>
    )
  })

  // A terminal lets only a corner float, so whole scenes get a strip of their own.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.hasSurvey) return next(e)
    const now = parse(await read($, settings))
    if (now.isOff || (await read($, isBroken))) return next(e)
    const shown = await read($, scene)
    const isPlaying = await read($, isDemo)
    if (!hasBand(e.viewport, now, shown, isPlaying)) return next(e)

    const { Box, Client } = $.ui.resolve(e)
    const columns = Math.min(e.props.bodyColumns, STAGE.width)
    const rows = Math.min(e.props.maxRows, STAGE.height / GRAIN.halves.down)

    return (
      <Box justifyContent="flex-end">
        <Client
          key="stage"
          module="./stage.tsx"
          props={{ scene: shown, isDemo: isPlaying, isCalm: false, isBand: true, art: 'halves', columns, rows }}
          width={columns}
          height={rows}
        />
      </Box>
    )
  })

  // The classic terminal has no BesidePrompt. Off unless the person asks.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (
      options.classicTerminal !== true ||
      e.surface !== 'terminal' ||
      e.viewport?.isFullscreen !== false ||
      e.props.hasSurvey
    ) {
      return next(e)
    }
    const { isOff, isCalm, terminalSize } = parse(await read($, settings))
    if (isOff || (await read($, isBroken))) return next(e)

    // One ninja: a row for the whole team would take too much of the screen.
    const place = cornerIn(e.props.bodyColumns, e.props.maxRows, TERMINAL_ART[terminalSize])
    if (!place) return next(e)

    const { Box, Client } = $.ui.resolve(e)

    return (
      <Box justifyContent="flex-end">
        <Client
          key="stage"
          module="./stage.tsx"
          props={{ scene: await read($, scene), isDemo: await read($, isDemo), isCalm, isBand: false, ...place }}
          width={place.columns}
          height={place.rows}
        />
      </Box>
    )
  })
}

/** Rows of the terminal's lower half that the prompt and its footer take. */
const PROMPT_ROWS = 5
/** The least that shows a scene: a ninja and most of its computer. */
const BAND = { columns: 60, rows: 9 } as const

/**
 * Whether the scene plays in a strip above the prompt: only while something
 * goes on, and only in a fullscreen terminal with the room.
 */
function hasBand(
  viewport: { columns: number; rows: number; isFullscreen?: boolean } | undefined,
  { isCalm, terminalSize }: Settings,
  now: Scene,
  isPlaying: boolean,
): boolean {
  if (!viewport?.isFullscreen || terminalSize !== 'big') return false
  // Calm keeps the screen still, unless the demo is asked for.
  if (!isPlaying && (isCalm || showOf(now) === 'idle')) return false

  return viewport.columns >= BAND.columns && Math.floor(viewport.rows / 2) - PROMPT_ROWS >= BAND.rows
}

type Place = { columns: number; rows: number; art: Art }

const TERMINAL_ART: Record<Size, Art> = { small: 'quarters', sharp: 'sixths', big: 'halves' }

/** Room for the whole stage, or as wide as there is; else for the corner. */
function placeIn(columns: number, rows: number, art: Art): Place | undefined {
  const stage = roomFor(STAGE, art)
  const corner = roomFor(CORNER, art)
  if (rows < stage.rows || columns < corner.columns) {
    const place = cornerIn(columns, rows, art)
    // Beside the ninja there is room for a butterfly, or a bug.
    return place?.art === 'halves' ? { ...place, columns: Math.min(columns, FLOAT.columns) } : place
  }

  return {
    columns: Math.min(columns, stage.columns),
    rows: Math.min(rows, stage.rows + MOST_FOOTING),
    art,
  }
}

/** Room for one ninja, in the small art where the full one does not fit. */
function cornerIn(columns: number, rows: number, art: Art): Place | undefined {
  const corner = roomFor(CORNER, art)
  if (rows >= corner.rows && columns >= corner.columns) return { ...corner, art }

  return art === 'halves' || art === 'sixths' ? cornerIn(columns, rows, 'quarters') : undefined
}

/** The cells a drawing of this many pixels takes; a cell is about twice as tall as wide. */
function roomFor(area: { width: number; height: number }, art: Art) {
  return {
    columns: Math.ceil(area.width / GRAIN[art].across),
    rows: Math.ceil(area.height / GRAIN[art].down),
  }
}
