# tiny-guardians

Four tiny ninjas live on your Claude Code prompt. They act out what Claude is doing, and when a command fails they team up to squash the bug.

![The team fights a bug](docs/bug-attack.gif)

Fan-made. Not made or endorsed by Anthropic.

## Install

Needs Claude Code 2.1.334 or newer (`claude --version`; update with `claude update`).

```
claude plugin install tiny-guardians --marketplace atullchaurasia/tiny-guardians
```

In the terminal, turn on the fullscreen layout with `/tui fullscreen`.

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

They keep out of the way. In a terminal, scenes play in a strip above the prompt, which is there only while something goes on; then one ninja waits in the corner. That needs a window of at least 28 rows and 60 columns, and about 101 columns for the whole team. In a smaller one, and with `/guardians calm`, there is just the one ninja. In the desktop app, whatever would cover text is left out.

## Settings

| Command | |
|---|---|
| `/guardians on` | show them |
| `/guardians off` | hide them |
| `/guardians calm` | no idle play and no flashes |
| `/guardians demo` | play all 21 animations once, each with its name, over whatever text is there; a message stops it |
| `/guardians small` | in a terminal: small and simple, for any terminal |
| `/guardians sharp` | in a terminal: small, and close to the desktop app's drawings |
| `/guardians big` | in a terminal: exactly the desktop app's drawings, at twice the size (as it comes) |

`sharp` needs a terminal that draws Unicode's 2 x 3 blocks. VS Code's does, but changes their colours to raise the contrast: set `terminal.integrated.minimumContrastRatio` to `1` there.

They stand still when reduced motion is on or the window is not focused. For a terminal that is not fullscreen, turn on the plugin's "Show in the classic terminal" option to get one ninja above the prompt.

## Where it works

| | |
|---|---|
| Terminal, fullscreen | yes |
| Terminal, classic | one ninja, off by default |
| Desktop app, Code tab | yes |
| VS Code extension panel | no (the terminal inside VS Code works) |

## Privacy

The mod uses only **what kind** of thing is happening: tool names, whether a piece of the reply is thinking or text, whether a command succeeded, subagent ids, how a turn ended, and where a message came from. When Claude sends a message, its recipient is compared with the list of running agents and then forgotten.

It never uses or stores your prompts, replies, commands, file contents or paths. No network, no file access, no processes, no dependencies. The only thing it saves is the setting above.

It only watches: it never changes what Claude does, and if the drawing fails, it is left out and your session goes on.

## Known limits

- A background command that ends always gets a green tick. Whether it failed is only in the notification's text, which the mod does not read.

## Credits

Inspired by [busy-clawd](https://github.com/samyin999/busy-clawd). No code or art is taken from it. The characters are original.

[MIT](LICENSE)
