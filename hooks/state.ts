import type { Act, Moment, Scene, Trouble } from '../types'
import { actOf } from './acts'

/** What happened, by kind alone: no text, arguments or results. */
export type Happening =
  | { kind: 'start' }
  | { kind: 'turn' }
  | { kind: 'step' }
  | { kind: 'thinking' }
  | { kind: 'text' }
  | { kind: 'tool'; name: string }
  | { kind: 'failed' }
  | { kind: 'passed' }
  | { kind: 'jobStarted' }
  | { kind: 'jobEnded' }
  | { kind: 'helperJoined'; id: string }
  | { kind: 'helperLeft'; id: string; hasFailed: boolean }
  | { kind: 'sent'; to: 'helper' | 'session' }
  | { kind: 'received' }
  | { kind: 'compacting'; isOver: boolean }
  | { kind: 'trouble'; trouble: Trouble }
  | { kind: 'end'; reason: 'answer' | 'aborted' | 'refusal' | 'error' }
  | { kind: 'settled'; beat: number }
  | { kind: 'load' }

export type Show = Act | Moment | Trouble | 'compact'

export const START: Scene = {
  act: 'idle',
  moment: null,
  trouble: null,
  isCompacting: false,
  helpers: [],
  jobs: 0,
  beat: 0,
  bug: 0,
  foe: 0,
}

export const BIGGEST_BUG = 3

/** What is on stage, the most pressing thing first. */
export function showOf(scene: Scene): Show {
  return scene.trouble ?? (scene.isCompacting ? 'compact' : (scene.moment ?? actShown(scene)))
}

/** What goes on for as long as it lasts, leaving out the one-offs. */
export function lastingShowOf(scene: Scene): Show {
  const act = scene.act === 'done' ? 'idle' : scene.act

  return showOf({ ...scene, moment: null, act })
}

function actShown({ act, helpers }: Scene): Act {
  return act === 'idle' && helpers.length > 0 ? 'helpers' : act
}

/** The same object comes back when nothing changes. */
export function reduce(scene: Scene, happening: Happening): Scene {
  const next = step(scene, happening)
  const isRestart = happening.kind === 'start' || happening.kind === 'load'
  if (next === scene || (!isRestart && showOf(next) === showOf(scene))) return next

  return { ...next, beat: scene.beat + 1 }
}

function step(scene: Scene, happening: Happening): Scene {
  switch (happening.kind) {
    case 'start':
      return { ...scene, moment: 'arrive' }
    case 'turn':
    case 'step':
    case 'thinking':
      return play(scene, 'think')
    case 'text':
      return play(scene, 'reply')
    case 'tool':
      return play(scene, actOf(happening.name) ?? scene.act)
    case 'failed':
      return { ...scene, bug: Math.min(scene.bug + 1, BIGGEST_BUG) }
    case 'passed':
      if (scene.bug === 0 || scene.moment === 'attack') return scene
      return { ...scene, moment: 'attack', bug: 0, foe: scene.bug }
    case 'jobStarted':
      return begin({ ...scene, jobs: scene.jobs + 1 }, 'job')
    case 'jobEnded':
      return scene.jobs === 0 ? scene : begin({ ...scene, jobs: scene.jobs - 1 }, 'jobDone')
    case 'helperJoined':
      if (scene.helpers.includes(happening.id)) return scene
      return { ...scene, helpers: [...scene.helpers, happening.id] }
    case 'helperLeft': {
      if (!scene.helpers.includes(happening.id)) return scene
      const left = { ...scene, helpers: scene.helpers.filter(id => id !== happening.id) }
      return happening.hasFailed ? begin(left, 'helperFail') : left
    }
    case 'sent':
      return begin(scene, happening.to === 'helper' ? 'message' : 'portal')
    case 'received':
      return begin(scene, 'letter')
    case 'compacting':
      return { ...scene, isCompacting: !happening.isOver }
    case 'trouble':
      return scene.trouble === happening.trouble ? scene : { ...scene, trouble: happening.trouble }
    case 'end':
      // An error leaves its trouble on show until something works again.
      if (happening.reason === 'error') return { ...scene, act: 'idle' }
      return play(scene, happening.reason === 'answer' ? 'done' : 'idle')
    case 'settled':
      // A late word about something earlier must not end what is on stage.
      if (happening.beat !== scene.beat) return scene
      if (scene.moment !== null && showOf(scene) === scene.moment) return { ...scene, moment: null }
      return showOf(scene) === 'done' ? { ...scene, act: 'idle' } : scene
    case 'load':
      return { ...START, beat: scene.beat }
  }
}

/** The main agent gets on with something, so whatever was in its way is over. */
function play(scene: Scene, act: Act): Scene {
  // Work cuts the arrival short; other one-offs are played out first.
  const moment = scene.moment === 'arrive' ? null : scene.moment
  if (act === scene.act && moment === scene.moment && scene.trouble === null) return scene

  return { ...scene, act, moment, trouble: null }
}

/** Nothing interrupts a fight. */
function begin(scene: Scene, moment: Moment): Scene {
  return scene.moment === 'attack' ? scene : { ...scene, moment }
}
