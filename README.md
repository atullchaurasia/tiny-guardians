# tiny-guardians

Four tiny ninjas live on your Claude Code prompt. They act out what Claude is doing, and when a command fails they team up to squash the bug.

![The team fights a bug](docs/bug-attack.gif)

Fan-made. Not made or endorsed by Anthropic.

## Install

Needs Claude Code 2.1.334 or newer (`claude --version`; update with `claude update`).

```
claude plugin install tiny-guardians --marketplace atullchaurasia/tiny-guardians
```

In the terminal, turn on the fullscreen layout with `/tui fullscreen`. Then type `/guardians demo` to see every animation.

To get a newer version, run this and restart Claude Code:

```
claude plugin update tiny-guardians
```

To try it from a copy of this folder instead: `claude --plugin-dir .`

## What you will see

| | |
|---|---|
| ![Thinking](docs/think.gif) Thinking | ![Running a command](docs/command.gif) Running a command |
| ![Editing](docs/edit.gif) Editing a file | ![Reading](docs/read.gif) Reading or searching |
| ![Web](docs/web.gif) Browsing the web | ![Finished](docs/done.gif) Finished |

- **Bugs.** A failed command leaves a bug in the corner. More failures make it bigger. The next command that works starts the fight. A command you refuse or stop is not a failure.
- **Subagents** join the leader, one ninja each, and a count when there are more than three.
- **Also:** arriving, writing a reply, compacting, messages between agents and sessions, background commands, no connection, out of usage, a visiting butterfly, and sleep after five quiet minutes.
- **Click a ninja.** Go on.

They keep out of the way:

- **In a terminal,** scenes play in a strip above the prompt, only while something goes on. Then one ninja waits in the corner. The strip needs a window of at least 28 rows and 60 columns, and about 101 columns for the whole team. In a smaller window, and with `/guardians calm`, there is just the one ninja.
- **In the desktop app,** whatever would cover text is left out.

## Try it

Type these one at a time:

| Type this | What happens |
|---|---|
| `explain what a ninja is in 5 lines` | one ninja thinks, another types the reply, and the team cheers |
| `run ls nofolder, and do not fix it` | the command fails and a bug appears |
| `run git --version` | the command works, so the team fights the bug |
| `use 2 subagents: one counts the files here, one lists the folders` | helper ninjas join the leader |
| `run sleep 10 in the background` | a ninja waits by a small terminal, then a green tick |
| `/compact` | the big ninja squashes a stack of lines |

## Settings

| Command | |
|---|---|
| `/guardians on` | show them |
| `/guardians off` | hide them |
| `/guardians calm` | no strip, no idle play and no flashes; `/guardians on` ends it |
| `/guardians demo` | play all 21 animations once, each with its name, over whatever text is there; a message stops it |
| `/guardians small` | in a terminal: small and simple, for any terminal |
| `/guardians sharp` | in a terminal: small, and close to the desktop app's drawings |
| `/guardians big` | in a terminal: exactly the desktop app's drawings, at twice the size (as it comes) |

With `small` and `sharp` there is no strip: the ninjas stay in the corner and show what fits.

`sharp` needs a terminal that draws Unicode's 2 x 3 blocks. VS Code's does, but changes their colours to raise the contrast: set `terminal.integrated.minimumContrastRatio` to `1` there.

They stand still when reduced motion is on or the window is not focused. For a terminal that is not fullscreen, turn on the plugin's "Show in the classic terminal" option to get one ninja above the prompt.

## Where it works

| | |
|---|---|
| Terminal, fullscreen | yes |
| Terminal, classic | one ninja, off by default |
| Desktop app, Code tab | yes |
| VS Code extension panel | no (the terminal inside VS Code works) |

## If something looks wrong

- **No ninjas in the terminal:** type `/tui fullscreen`, then `/guardians on`.
- **Only one ninja while Claude works:** make the window at least 28 rows tall, and type `/guardians big` and `/guardians on`.
- **Part of the team is missing:** make the window wider, about 101 columns.
- **They do not move:** click the window, and check that reduced motion is off.

## Privacy

The mod uses only **what kind** of thing is happening: tool names, whether a piece of the reply is thinking or text, whether a command succeeded, subagent ids, how a turn ended, and where a message came from. When Claude sends a message, its recipient is compared with the list of running agents and then forgotten.

It never uses or stores your prompts, replies, commands, file contents or paths. No network, no file access, no processes, no dependencies. The only thing it saves is the setting above.

It only watches: it never changes what Claude does, and if the drawing fails, it is left out and your session goes on.

## Known limits

- A background command that ends always gets a green tick. Whether it failed is only in the notification's text, which the mod does not read.

## Working on it

```
claude --plugin-dir .
claude plugin validate .
claude plugin test .
```

The first runs Claude Code with this copy and reloads it as you edit. The other two are the checks.

## Credits

Inspired by [busy-clawd](https://github.com/samyin999/busy-clawd). No code or art is taken from it. The characters are original.

[MIT](LICENSE)
