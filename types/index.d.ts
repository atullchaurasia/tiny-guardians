/** What the main agent is doing. */
export type Act =
  | 'idle'
  | 'think'
  | 'command'
  | 'edit'
  | 'read'
  | 'web'
  | 'reply'
  | 'helpers'
  | 'done'

/** A one-off that plays over the act, then gives way to it. */
export type Moment =
  | 'arrive'
  | 'attack'
  | 'helperFail'
  | 'message'
  | 'portal'
  | 'letter'
  | 'job'
  | 'jobDone'

/** Why no answer comes: no connection, or no usage left. */
export type Trouble = 'offline' | 'spent'

export type Scene = {
  act: Act
  moment: Moment | null
  trouble: Trouble | null
  isCompacting: boolean
  /** The ids of the subagents at work. */
  helpers: string[]
  /** How many commands run in the background. */
  jobs: number
  /** Goes up each time something else starts to show. */
  beat: number
  /** Size of the bug waiting in the corner, 0 for none, 3 at most. */
  bug: number
  /** Size of the bug being fought in an attack. */
  foe: number
}

/** In a terminal: simple, close to the desktop's art, or that art at twice the size. */
export type Size = 'small' | 'sharp' | 'big'

export type Settings = {
  isOff: boolean
  /** No idle play and no flashes. */
  isCalm: boolean
  terminalSize: Size
}

declare module 'claude-code' {
  interface PluginState {
    'tiny-guardians': {
      scene: Shaped<Scene>
      settings: Shaped<Settings>
      /** True for a while after the drawing failed. */
      isBroken: boolean
      /** True while `/guardians demo` plays. */
      isDemo: boolean
      faults: number
    }
  }
}
