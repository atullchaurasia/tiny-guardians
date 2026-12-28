import { expect, test } from 'claude-code/testing'

import { actOf } from '../hooks/acts'
import { START, reduce, showOf } from '../hooks/state'
import type { Happening } from '../hooks/state'

const play = (...happenings: Happening[]) => happenings.reduce(reduce, START)

test('tools map to acts', () => {
  const expected = {
    WebSearch: 'web',
    WebFetch: 'web',
    mcp__x__web_search: 'web',
    mcp__browser__click: 'web',
    Bash: 'command',
    PowerShell: 'command',
    Edit: 'edit',
    Write: 'edit',
    NotebookEdit: 'edit',
    Read: 'read',
    Grep: 'read',
    mcp__docs__get_page: 'read',
    mcp__docs__search: 'read',
    mcp__docs__publish: 'command',
    mcp__x__budget: 'command',
    Agent: 'helpers',
    SendMessage: undefined,
    TodoWrite: undefined,
    AskUserQuestion: undefined,
    ExitPlanMode: undefined,
  }
  for (const [tool, act] of Object.entries(expected)) {
    expect([tool, actOf(tool)]).toEqual([tool, act])
  }
})

test('a turn goes from thinking through a tool to done, then idle', () => {
  expect(play({ kind: 'turn' }).act).toBe('think')
  expect(play({ kind: 'turn' }, { kind: 'tool', name: 'Edit' }).act).toBe('edit')
  expect(play({ kind: 'tool', name: 'Edit' }, { kind: 'step' }).act).toBe('think')
  expect(play({ kind: 'turn' }, { kind: 'text' }).act).toBe('reply')

  const done = play({ kind: 'turn' }, { kind: 'text' }, { kind: 'end', reason: 'answer' })
  expect(done.act).toBe('done')
  expect(reduce(done, { kind: 'settled', beat: done.beat }).act).toBe('idle')
})

test('only an answer is celebrated', () => {
  for (const reason of ['aborted', 'refusal', 'error'] as const) {
    expect(play({ kind: 'turn' }, { kind: 'end', reason }).act).toBe('idle')
  }
})

test('a late settle does not end the next act', () => {
  const done = play({ kind: 'turn' }, { kind: 'end', reason: 'answer' })
  const next = reduce(done, { kind: 'turn' })

  expect(reduce(next, { kind: 'settled', beat: done.beat })).toBe(next)
})

test('an act that goes on keeps its beat, and ignored tools change nothing', () => {
  const thinking = play({ kind: 'turn' })

  expect(reduce(thinking, { kind: 'thinking' })).toBe(thinking)
  expect(reduce(thinking, { kind: 'tool', name: 'TodoWrite' })).toBe(thinking)
})

test('loading another conversation goes back to idle', () => {
  expect(play({ kind: 'tool', name: 'Bash' }, { kind: 'load' }).act).toBe('idle')
})

const fail = { kind: 'failed' } as const
const pass = { kind: 'passed' } as const

test('failures make one bug that grows to three sizes, and a new turn keeps it', () => {
  expect(play(fail).bug).toBe(1)
  expect(play(fail, fail, fail, fail).bug).toBe(3)
  expect(play(fail, { kind: 'end', reason: 'answer' }, { kind: 'turn' }).bug).toBe(1)
})

test('the next success starts one attack, which ends when it has played', () => {
  expect(play(pass)).toBe(START)

  const fight = play({ kind: 'turn' }, fail, fail, pass)
  expect([showOf(fight), fight.foe, fight.bug]).toEqual(['attack', 2, 0])
  expect(reduce(fight, pass)).toBe(fight)

  // Work goes on behind the fight, and shows again after it.
  const later = reduce(fight, { kind: 'tool', name: 'Edit' })
  expect(showOf(later)).toBe('attack')
  expect(showOf(reduce(later, { kind: 'settled', beat: later.beat }))).toBe('edit')
})

test('a failure during the fight is a new bug', () => {
  const fight = play(fail, pass, fail)
  const after = reduce(fight, { kind: 'settled', beat: fight.beat })

  expect([showOf(fight), after.bug, showOf(after)]).toEqual(['attack', 1, 'idle'])
})

test('they arrive at the start, unless there is work', () => {
  const arriving = play({ kind: 'start' })
  expect(showOf(arriving)).toBe('arrive')
  expect(showOf(reduce(arriving, { kind: 'settled', beat: arriving.beat }))).toBe('idle')
  expect(showOf(reduce(arriving, { kind: 'turn' }))).toBe('think')
})

test('loading another conversation clears the bug and the fight', () => {
  expect(play(fail, { kind: 'load' }).bug).toBe(0)
  expect(showOf(play(fail, pass, { kind: 'load' }))).toBe('idle')
})

const join = (id: string) => ({ kind: 'helperJoined', id }) as const
const leave = (id: string, hasFailed = false) => ({ kind: 'helperLeft', id, hasFailed }) as const

test('helpers join and leave, and a failed one is mourned', () => {
  expect(play(join('a'), join('b'), join('a')).helpers).toEqual(['a', 'b'])
  expect(showOf(play(join('a')))).toBe('helpers')
  expect(showOf(play(join('a'), { kind: 'turn' }))).toBe('think')
  expect(showOf(play(join('a'), leave('a')))).toBe('idle')
  expect(showOf(play(join('a'), leave('a', true)))).toBe('helperFail')
  expect(play(leave('never'))).toBe(START)
})

test('the most pressing thing is on stage', () => {
  let scene = play({ kind: 'turn' }, fail, pass)
  expect(showOf(scene)).toBe('attack')
  scene = reduce(scene, { kind: 'compacting', isOver: false })
  expect(showOf(scene)).toBe('compact')
  scene = reduce(scene, { kind: 'trouble', trouble: 'offline' })
  expect(showOf(scene)).toBe('offline')
  scene = reduce(scene, { kind: 'trouble', trouble: 'spent' })
  expect(showOf(scene)).toBe('spent')

  // Work clears the trouble, and what waited is still there.
  scene = reduce(scene, { kind: 'text' })
  expect(showOf(scene)).toBe('compact')
  scene = reduce(scene, { kind: 'compacting', isOver: true })
  expect(showOf(scene)).toBe('attack')
})

test('trouble stays after the turn it ended, until the next one', () => {
  const stuck = play(
    { kind: 'turn' },
    { kind: 'trouble', trouble: 'spent' },
    { kind: 'end', reason: 'error' },
  )
  expect(showOf(stuck)).toBe('spent')
  expect(showOf(reduce(stuck, { kind: 'turn' }))).toBe('think')
})

test('a background command is seen off and welcomed back', () => {
  const started = play({ kind: 'jobStarted' })
  expect([showOf(started), started.jobs]).toEqual(['job', 1])
  expect(showOf(reduce(started, { kind: 'jobEnded' }))).toBe('jobDone')
  expect(play({ kind: 'jobEnded' })).toBe(START)
})

test('messages play once, but do not interrupt a fight', () => {
  expect(showOf(play({ kind: 'sent', to: 'helper' }))).toBe('message')
  expect(showOf(play({ kind: 'sent', to: 'session' }))).toBe('portal')
  expect(showOf(play({ kind: 'received' }))).toBe('letter')
  expect(showOf(play(fail, pass, { kind: 'received' }))).toBe('attack')
})
