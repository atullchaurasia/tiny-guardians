# tiny-guardians

Four tiny ninjas live on your Claude Code prompt. They act out what Claude is doing, and when a command fails they team up to squash the bug.

![The ninjas on the message box: they think, read, bring in helpers, edit and run the tests. The tests fail and a bug appears. When the tests pass, the team squashes it.](docs/demo.gif)

*The animations are the real ones. The message box around them is drawn for this picture.*

Fan-made. Not made or endorsed by Anthropic.

## Install

Needs Claude Code 2.1.334 or newer (`claude --version`; update with `claude update`).

Run this once in a normal terminal. It covers the terminal, VS Code's terminal and the Claude desktop app on that computer:

```
claude plugin install tiny-guardians --marketplace atullchaurasia/tiny-guardians
```

## How to use it

### In a terminal, or the terminal inside VS Code

1. Open the terminal (in VS Code: Ctrl + `) and make it at least 28 rows tall.
2. Start Claude Code: `claude`
3. Turn on the fullscreen layout, once: `/tui fullscreen`
4. See every animation: `/guardians demo`

The ninjas do not show in VS Code's Claude side panel.

### In the Claude desktop app

1. Update the app, then close it and open it again.
2. Open the **Code** tab, choose a folder and start a new **local** session.
3. See every animation: `/guardians demo`

If they do not show, type `/status` there: the app has its own copy of Claude Code, which must be 2.1.334 or newer too. They do not show in normal chats or cloud sessions.

After that, use Claude Code as usual. The ninjas come by themselves.

### Update or remove

```
claude plugin update tiny-guardians
claude plugin uninstall tiny-guardians
```

Restart Claude Code after an update.

## What you will see

All 21 animations. The whole team:

<table>
<tr>
<td align="center"><img src="docs/arrive.gif" width="384" alt="Arriving"><br>Arriving</td>
<td align="center"><img src="docs/done.gif" width="384" alt="Finished"><br>Finished</td>
</tr>
<tr>
<td align="center"><img src="docs/subagents-join.gif" width="384" alt="Subagents join"><br>Subagents join</td>
<td align="center"><img src="docs/message-subagent.gif" width="384" alt="Messaging a subagent"><br>Messaging a subagent</td>
</tr>
<tr>
<td align="center"><img src="docs/asleep.gif" width="384" alt="Falling asleep"><br>Falling asleep</td>
<td align="center"><img src="docs/bug-attack.gif" width="384" alt="Bug attack"><br>Bug attack</td>
</tr>
</table>

One ninja at a time:

<table>
<tr>
<td align="center"><img src="docs/think.gif" width="240" alt="Thinking"><br>Thinking</td>
<td align="center"><img src="docs/command.gif" width="240" alt="Running a command"><br>Running a command</td>
<td align="center"><img src="docs/edit.gif" width="240" alt="Editing a file"><br>Editing a file</td>
</tr>
<tr>
<td align="center"><img src="docs/read.gif" width="240" alt="Reading or searching"><br>Reading or searching</td>
<td align="center"><img src="docs/web.gif" width="240" alt="Browsing the web"><br>Browsing the web</td>
<td align="center"><img src="docs/reply.gif" width="240" alt="Writing a reply"><br>Writing a reply</td>
</tr>
<tr>
<td align="center"><img src="docs/compact.gif" width="240" alt="Compacting"><br>Compacting</td>
<td align="center"><img src="docs/subagent-fails.gif" width="240" alt="A subagent fails"><br>A subagent fails</td>
<td align="center"><img src="docs/background.gif" width="240" alt="Background command"><br>Background command</td>
</tr>
<tr>
<td align="center"><img src="docs/message-session.gif" width="240" alt="Messaging a session"><br>Messaging a session</td>
<td align="center"><img src="docs/hear-from-session.gif" width="240" alt="Hearing from a session"><br>Hearing from a session</td>
<td align="center"><img src="docs/no-connection.gif" width="240" alt="No connection"><br>No connection</td>
</tr>
<tr>
<td align="center"><img src="docs/out-of-usage.gif" width="240" alt="Out of usage"><br>Out of usage</td>
<td align="center"><img src="docs/waiting.gif" width="240" alt="Waiting for you"><br>Waiting for you</td>
<td align="center"><img src="docs/click.gif" width="240" alt="You click a ninja"><br>You click a ninja</td>
</tr>
</table>

- **Bugs.** A failed command leaves a bug in the corner. More failures make it bigger. The next command that works starts the fight. A command you refuse or stop is not a failure.
- **Subagents** join the leader, one ninja each, and a count when there are more than three.
- **Quiet times.** A butterfly visits now and then, and after five quiet minutes they fall asleep.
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

[MIT](LICENSE)
