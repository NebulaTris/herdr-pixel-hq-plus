---
name: herdr-core
description: "Starts, steers, reads and waits on worker agents and programs inside Herdr App, via herdr-core (`hc`) and `herdr-app`. Use when the user asks for Herdr workers, sub-agents, delegation, panes, tabs or spaces AND `HC_TERMINAL_ID` is set (running inside Herdr App). Takes precedence over the `herdr` skill there: that one is for the older `herdr` terminal multiplexer and needs HERDR_ENV=1."
---

# Herdr App workers (herdr-core)

Herdr App runs every terminal through herdr-core, whose CLI is `hc`. It is not
the older `herdr` terminal multiplexer: inside Herdr App, `herdr` commands
reach that other program's session (or nothing), so never use them here.

## When to Use

- `HC_TERMINAL_ID` is set and the user wants workers, sub-agents, delegation,
  or to read, message or wait on another terminal or agent.
- The user wants panes, tabs or spaces changed in the Herdr App window.

## When NOT to Use

- `HERDR_ENV=1` and `HC_TERMINAL_ID` unset: use the `herdr` skill instead.
- Neither is set: say you are not running inside Herdr and stop.

## Auth

None. `hc` reaches the local core through `$HC_TERMINAL_SOCKET`.

## Workflow

1. Check: `test -n "${HC_TERMINAL_ID:-}"`. If it fails, follow When NOT to Use.
2. Read the current manuals before the first command. They are the authority
   and change with each release:
   - `hc --skill`: workers and programs (run, send, read, wait, kill, rm).
   - `herdr-app --skill`: the window (spaces, tabs, panes); only for what the
     person sees.
3. Start each agent the person should see in its own pane (the default for
   "open codex", "start a cursor/rovo/claude sub-agent", "spawn workers"):
   ```sh
   ~/.agents/skills/herdr-core/scripts/spawn-pane.sh <claude|codex|cursor|rovo> "<task>" --name <name> [--cwd <repo>]
   ```
   It runs `hc run --bg --outlive-parent` (standalone: it survives you), then gives it a
   pane: the first beside you, later ones stacked below. It prints
   `{"terminal","name","place"}`. `--child` ties it to you; `--place tab` opens a tab.
   Harnesses: `claude`, `codex`, `cursor` (cursor-agent), `rovo` (bare `rovo`; the script types the task once it is idle), `rovodev` (`acli rovodev run`).
   Several sub-agents that will **edit** code: give each its own worktree with
   `--worktree <branch>` (one branch per agent, e.g. the ticket), so they never share a
   working tree; Pixel HQ then flags real file clashes between them. Read-only work
   (reviews, research) can share the repo folder.
   Put the whole task in the first message and end it with: "Report with
   `hc send <your $HC_TERMINAL_ID>` when done or stuck."
   Hidden background work that the person need not watch: plain
   `hc run --bg --name <name> --cwd <repo> <agent> "<task>"` (check `hc templates` first).
   For another repo, open or pick its space first (`herdr-app do space.new --folder <repo>`).
4. Wait with `hc wait <name>`, never `sleep`. Read results with `hc read <name>`.
5. Finished workers: `hc rm <name>`. Closing a pane ends the agent in it.

## Reference

- When the person is leaving and wants work to go on ("keep going, I'm off", "I'll close the lid"), keep the Mac awake first: `~/.config/herdr-app/mods/keep-awake/awake.sh agents` (or `1h`, `3h`, `8h`, `forever`; `off`; `status`). It holds sleep off, with the lid closed on power, until no agent has worked for 3 minutes. Tell them to plug in: on battery, the lid still sleeps the Mac.
- Cursor, Rovo (`~/.rovo/config.yml`) and Rovo Dev (`~/.rovodev/config.yml`) report status through `~/.cursor/hooks/herdr-app-status.sh` (OSC 7501). Claude Code and Codex report on their own. Cursor reports idle at launch even with a first task (no prompt hook for it) until its first tool call.

- `hc --help`, `hc <command> --help`, `herdr-app commands`
- `~/.config/herdr-app/AGENTS.md`: Herdr App's full model and files.
