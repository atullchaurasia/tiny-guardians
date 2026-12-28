# CLAUDE.md: tiny-guardians

Project brief and working rules for Claude Code. Read this whole file before writing code.

## 1. What we are building
A Claude Code **mod** (a plugin with a hooks module) that puts a team of four tiny animated ninjas on the prompt box. They act out what Claude is doing and team up to squash a bug when a command fails.

- **Ninjas only** (Sandy, 28 Dec 2026). The animal Guardians team is dropped. The visual target is `ninjas-all-animations.html` and `reference/ninjas/`. The plugin keeps the name tiny-guardians.
- Fan-made. Not made or endorsed by Anthropic.
- Inspired by https://github.com/samyin999/busy-clawd (MIT). It is a **reference for how mods work**, not something to copy.
- Original characters only. Never draw Clawd, the Claude logo, Power Rangers or any other existing character or brand. No colour-coded helmeted squad, no visor suits, no giant combining robot.
- If any busy-clawd code is copied or adapted, keep its copyright line and MIT notice in LICENSE (or a NOTICE file) and say so in the README.

## 2. Owner and working agreement
- Owner: Sandy. Keep explanations short and plain.
- Work in the milestones of section 13, in order. Stop after each one, say how to try it, and wait for a go-ahead.
- Test first for logic (the state machine, choosing an act, sprite validation).
- Do not commit or push unless asked.
- If this file and the installed type declarations disagree, **the types win**. Say what differs and update this file.
- Lines marked **[CALL]** are defaults chosen for Sandy. He can change them.

## 3. Platform facts (checked against the docs on 28 Dec 2026; re-check)
Docs:
- https://code.claude.com/docs/en/plugins/mods/create
- https://code.claude.com/docs/en/plugins/mods/interface
- https://code.claude.com/docs/en/plugins/mods/reference
- https://code.claude.com/docs/en/plugins/mods/events
- https://code.claude.com/docs/en/plugins/mods/test
- Types: https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts

Run the `/plugin-authoring` skill at the start. Require Claude Code **2.1.334 or newer** [CALL] (BesidePrompt needs 2.1.331). Check with `claude --version`; the desktop Code tab has its own version, shown by `/status`.

Where things draw:
| Surface | AbovePrompt | BesidePrompt | Client (animation) | Svg |
|---|---|---|---|---|
| Desktop app, Code tab | yes | yes | yes | yes |
| Terminal, fullscreen | yes | yes | yes | no |
| Terminal, classic | yes | no | yes | no |
| VS Code extension panel | yes | not listed | **no** | yes |

Normal Claude chats and the phone app are not targets.

Targets: **v1 = desktop Code tab and terminal.** VS Code panel is a later experiment (milestone 8): find out whether an animated or frequently redrawn `Svg` works there. Do not promise it before testing.

Static analysis rules (`claude plugin validate` enforces these):
- Write every API call in full: `$.store.get(...)`. Never alias, destructure or index `$`.
- Event names in `on()` are string literals. No loops over event names. Never redeclare `on`.
- Only relative imports inside the plugin, plus `claude-code`. No dynamic `import()`, no `require`. No Node or DOM APIs.
- Pass `$` only to top-level functions declared with `function`, or imported functions declared that way.
- Module variables reset on every hot reload. Keep lasting values in `$.state` (this session) or `$.store` (across sessions).
- A `Client` file gets no mods API. It receives props and posts data back, which arrives as `ui.message`.
- Every hook is `($, e, next)`. **Always call `next(e)` and pass the result on unchanged.** This mod observes only.

Limits to respect: 20,000 elements per tree; 4 MiB `$.store`; redraws via `$.ui.invalidate` are throttled to about 10 a second (so animate inside the `Client`, not by invalidating).

## 4. Privacy (put this in the README too)
The mod looks only at **what kind** of thing is happening: tool names, stream piece kinds, success or failure, subagent ids and status, how a turn ended. It never reads or stores prompt text, reply text, commands, file contents or paths. No network, no file access, no processes, no dependencies. `$.store` holds only settings.

## 5. Repository layout
```
tiny-guardians/
  .claude-plugin/plugin.json
  .claude-plugin/marketplace.json
  hooks/hooks.json            {"modules": ["./register.tsx"]}
  hooks/register.tsx          events only: hear, update state, render
  hooks/state.ts              pure reducer: events -> Scene (no $)
  hooks/acts.ts               tool name -> act
  hooks/stage.tsx             the Client: clock, animation, drawing
  hooks/scenes/draw.ts        a show and a tick -> the stage in pixels
  hooks/scenes/solo.ts        acts one ninja plays; team.ts: arrive, cheer, fight
  hooks/scenes/program.ts     the order of `/guardians demo`
  hooks/sprites/ninjas.ts
  hooks/draw/pixels.ts        pixels -> Box rectangles (desktop)
  hooks/draw/cells.ts         pixels -> half or quarter blocks (terminal)
  types/index.d.ts            $.state contract
  tests/*.test.ts
  docs/                       README GIFs
  reference/                  design previews (do not ship in code)
  README.md  LICENSE  CLAUDE.md  .gitignore
```
`.gitignore`: `.claude-plugin/types/`, `node_modules/`.

`plugin.json`:
```json
{
  "name": "tiny-guardians",
  "version": "0.1.0",
  "description": "Tiny ninjas that act out what Claude Code is doing and team up to squash bugs.",
  "author": { "name": "Sandy" },
  "license": "MIT",
  "types": "./types/index.d.ts",
  "engines": { "claude-code": ">=2.1.334" }
}
```
`marketplace.json`:
```json
{
  "name": "tiny-guardians",
  "owner": { "name": "Sandy" },
  "plugins": [{ "name": "tiny-guardians", "source": "./", "description": "Tiny ninjas on your Claude Code prompt." }]
}
```

## 6. Events to hook
Verify every field against the types before using it.

| Event | Use |
|---|---|
| `session.start` | register `/guardians`, load settings, restore state, show Arriving |
| `session.load` | call next, then reset everything (`/clear`, `/resume`) |
| `turn.start` | main turn: Thinking. With `e.agentId`: a helper joins |
| `turn.step` (async generator) | by `piece.kind`: thinking, text (Writing), tool (act from `piece.name`). Yield every piece unchanged |
| `tool.run` matched to `Bash`, `PowerShell` only | success or failure of commands. It never fires for a refused command, which `tool.call` does. Listening to a tool can change its behaviour, so do not match all tools |
| `turn.complete` | `e.reason`: answer = Finished; error = No connection or Out of usage; aborted or refusal = back to idle. With `e.agentId`: helper leaves, or fails |
| `session.compact` | wrap `next(e)`: Compacting while it runs (ignore `precompute`) |
| `session.send` | messaging a subagent or another session, only if delivered |
| `prompt.submit` | only `e.origin.kind`, to detect incoming messages and task notifications |
| `classic.StopFailure` | error kind, to tell rate limit or billing from network |
| `session.append` with `{door:'notice', message:{name:'api_error'}}` | a request is being retried |
| `ui.render` | draw the stage |
| `ui.message` | click from the Client |
| `ui.fault` | if the drawing fails, remove it and retry later with backoff |
| `command.run` `{command:'guardians'}` | settings |

## 7. State machine (`state.ts`, pure and tested)
`Scene = { act, lead, helpers[], bug, team, since }`

Priority when several things are true, highest first:
1. spent (out of usage)
2. offline
3. compact
4. attack (bug being defeated)
5. a running tool of the main agent
6. the current stream piece (think, reply)
7. waiting on subagents
8. done (about 3 s), then idle, then asleep

Rules:
- One-off moments (arrive, attack, done, click, message, letter) play once, then fall back.
- Idle: after a turn ends. A small idle plays about every 40 s. **Asleep** after 5 quiet minutes.
- **Bug:** a failed main-agent Bash/PowerShell call (`isError`) spawns a bug that stays in the corner while work continues. The next successful command triggers Bug attack and removes it. A new turn does not remove it. `session.load` does. Several failures make one bigger bug (max 3 sizes) [CALL].
- A command the user denied or interrupted is not a failure.
- Tool name to act: `^Web|browser|web_(search|fetch)` = web; `^(Agent|Task|Workflow)$` = subagents; `SendMessage|send_message` = message; `^(Bash|PowerShell|Monitor)$` = command; `^(Edit|MultiEdit|Write|NotebookEdit)$` = edit; `^(Read|Grep|Glob|LSP|ToolSearch|Skill)$` or names with read/search/list/get/find = read; `Todo|AskUserQuestion|PlanMode` = ignore; anything else = command.
- Hide the stage while Claude is asking the user a question.

## 8. The team and its sprites
Four ninjas with fixed **roles**: A (leader: commands, replies, idle, messages), B (tiny: web, background, click, subagent failure), C (straw hat: thinking, reading, offline), D (big: editing, compacting, incoming letter, out of usage). Scenes use roles only.

Sprites are string arrays, one character per pixel, `.` = transparent. A test must check that all rows of a sprite have equal width and every character is in the palette. The sprites in `hooks/sprites/ninjas.ts` win over the ones below (tiny was redrawn 12 px wide).

A=leader, B=tiny, C=straw hat, D=big.
Palette: n #464E78, d #2D3250, f #F0C8A5, k #141419, r #DC4B4B, h #8C6441, s #D2DAE8, y #FAD75A
```
leader:
....nnnn....
...nnnnnn...
...rrrrrrrr.
...nffffn.rr
...nfkfkn...
...nnnnnn...
..nnnddnnn..
.f.nddddn.f.
...rrrrrr...
...nn..nn...
..dd....dd..
tiny:
...nnnn...
..nnnnnn..
..nffffn..
..nfkfkn..
..nnnnnn..
.fnnyynnf.
...nnnn...
..dd..dd..
straw:
......yy......
....yyyyyy....
..yyyyyyyyyy..
yyyyyyyyyyyyyy
....ffffff....
....fkffkf....
....nnnnnn....
...nnnddnnn...
..f.nddddn.f..
....rrrrrr....
....nn..nn....
...dd....dd...
big:
....dddddd....
...dddddddd...
...dffffffd...
...dfkffkfd...
...dddddddd...
.nnnnnnnnnnnn.
fnnnnnnnnnnnnf
fnnyyyyyyyynnf
.nnnnnnnnnnnn.
...nnn..nnn...
..ddd....ddd..
```
Gear: leader sword (11,5)-(17,-3) in s; straw-hat staff (13,-1)-(13,9) in h; tiny throws a spinning 5x5 star. Make tiny at least 12 px wide in the real build, it is hard to see now.
Ninja power colours (auras, confetti): leader #EB5A5A, tiny #FAD75A, straw hat #96DCA0, big #96A0FF.
Sprites are bottom-aligned on one ground line. Gear-up shows a ring of sparks in the power colour; a change of ninja shows a smoke puff.

## 9. The 21 animations
Stage is 96 x 56 logical pixels in the previews; the mod draws 96 x 24 (12 rows). The props' pixels are taken from `ninjas-all-animations.html` (Sandy: match it). What would cover text is left out, down to one ninja in the corner. One frame = 100 ms. Shared props: computer screen, envelope, portal (two rotating arcs), tick, cross, zzz, sparkle burst, per-hero aura particles in the power colour.

| # | Name | Role | What happens | Frames |
|---|---|---|---|---|
| 1 | Arriving | all | heroes drop in one by one, dust burst, gear appears | 48 |
| 2 | Thinking | C | thought bubble with 1-3 dots, slow blink | 48 |
| 3 | Running a command | A | hops along a long keyboard, green lines fill the screen | 48 |
| 4 | Editing a file | D | hammers the screen; red line out, green line draws in | 80 |
| 5 | Reading or searching | C | a highlight moves down a page, sparkle beam | 48 |
| 6 | Browsing the web | B | page scrolls, B leaps to it | 72 |
| 7 | Writing a reply | A | taps keys, screen fills line by line | 72 |
| 8 | Compacting | D | jumps on a stack of lines and squashes it | 48 |
| 9 | Finished | all | two hops with confetti in power colours | 32 |
| 10 | Subagents join | B, C, D | each pops in beside A, one per subagent (max 3, then "+N") | 56 |
| 11 | A subagent fails | B | red cross on screen, droops, backs away | 52 |
| 12 | Messaging a subagent | A, C | paper plane flies across | 80 |
| 13 | Messaging a session | A | envelope goes into a portal | 48 |
| 14 | Hearing from a session | D | envelope comes out of the portal | 48 |
| 15 | Background command | B | small terminal with dots, then a green tick (whether it failed is only in the notification's text, which we do not read) | 56 |
| 16 | No connection | C | signal arcs never arrive, cross | 40 |
| 17 | Out of usage | D | nightcap, mat, clock, zzz; wakes when usage returns | 50 |
| 18 | Waiting for you | A | butterfly visits; add more idles later | 57 |
| 19 | Falling asleep | all | moon, everyone dozes | 48 |
| 20 | You click | clicked hero | cursor, hop, hearts | 40 |
| 21 | Bug attack | all | bug walks in, gear-up one by one, team leap, burst, cheer | 72 |

The GIFs in `reference/` are the visual target, and `reference/preview-scenes.py` (a Python/Pillow mockup, not mod code) shows the positions and timing of each scene. Match the feel, and improve the art where you can: more frames on gear-up and attack, squash and stretch, blinking.

## 10. Rendering
- `stage.tsx` is a `Client`. It runs its own clock with `surface.every(...)`, computes a list of rectangles `[x, y, w, h, color]` and calls `surface.setState` **only when the drawing changes**.
- Hooks pass the `Scene` as props. The `Client` picks the frame from time since the act began.
- Desktop: merge equal-coloured neighbour pixels into rectangles, draw each as an absolute `Box` with `backgroundColor`. Two art pixels per column (`GRAIN` in `scenes/stage.ts`): one per column looked too big (Sandy, 28 Dec 2026). Keep well under the element limit.
- Terminal, by size (Sandy: the same as the desktop, so `big` is the default; the same drawing at the same size is not possible in characters): `small` is 2 x 2 quarter blocks with simple art (`snug` in `sprites/ninjas.ts`); `sharp` is 2 x 3 blocks with art close to the desktop's (`fine`), but VS Code recolours those unless `terminal.integrated.minimumContrastRatio` is 1; `big` (default) is the desktop's art in half blocks, twice the size. A small cell holds two colours at most, so its art is aligned to the cells; transparent stays the terminal's background. Scale sprites down or show fewer helpers when narrow.
- **A fullscreen terminal lets only 40 x 8 cells float** (`floatColumns`, `floatRows`, measured live on 2.1.358 at any window size), so whole scenes cannot float there. They play in `AbovePrompt` instead (`hasBand` in `register.tsx`), only while something goes on; idle and asleep float in the corner. Test with these limits, not with more room.
- Try changes in a real terminal too, and leave with `/exit`: killing sessions early makes Claude Code turn fullscreen off.
- Mount point: `ui.render` for `BesidePrompt`, with a zero-size box and an absolute child anchored above the prompt (see how busy-clawd does it). Fallback for the classic terminal: `AbovePrompt`, off by default.
- Always return `next(e)` output too, so other mods still draw.
- Respect reduced motion: show a still pose. Do not draw for screen readers. Stop timers when nothing is moving or the window is unfocused.
- Colours must read on dark and light themes; give dark sprites a 1 px lighter edge if needed. Set no theme.

## 11. Settings: `/guardians`
`/guardians` shows help. `/guardians off`, `/guardians on`, `/guardians calm` (no idles, no flashes), `/guardians small`, `sharp` and `big` (terminal size). `/guardians demo` plays all 21 animations once, each with its name (`scenes/program.ts`), over any text; a message stops it. Save with `$.store`.

## 12. Testing and checks
- `claude plugin validate .` and `claude plugin test` must pass after every milestone.
- `claude --plugin-dir .` to try it live (hot reloads).
- Unit tests: act mapping, priority order, bug spawn and clear, subagent join/leave/fail, reset on `session.load`, settings persist, sprite validation.
- Every hook test also checks that `next`'s result is returned unchanged.
- Manual: desktop Code tab; VS Code terminal with `/tui fullscreen`; Windows 11; narrow window; light theme.

## 13. Milestones
1. **Spike:** minimal mod draws one still fox above the prompt on desktop and terminal. Report what works before going further.
2. Animated fox: idle and blink in a `Client`, on both surfaces.
3. `state.ts` and `acts.ts` with tests; wire think, command, edit, read, web, reply, done.
4. All four ninjas, arriving, gear-up, and the bug fight.
5. Subagents, messages, letters, compaction.
6. Offline, out of usage, background command, sleep, click, `/guardians`.
7. Dropped (was: second team and team switching).
8. Experiment: VS Code panel with `Svg`. Report only, then decide. Types (2.1.358) say the editor draws an `Svg` as an image in which SMIL animation can run, with no `Client`, no clicks and no posts back. So looping scenes look possible in `AbovePrompt`; one-offs would need a timer in the hooks. Untested on screen.
9. README with GIFs, install steps, privacy, credits; tag v1.0.0.

Install line for the README (replace OWNER):
`claude plugin install tiny-guardians --marketplace OWNER/tiny-guardians`

## 14. Done means
- Works in the desktop Code tab and a fullscreen terminal.
- Never changes what Claude does or slows it; a broken drawing never breaks a session.
- All 21 animations reachable.
- Validate and tests pass.
