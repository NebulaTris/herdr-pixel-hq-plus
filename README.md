<div align="center">

<img src="pets/claude.svg" width="64" alt=""> &nbsp; <img src="pets/codex.svg" width="64" alt=""> &nbsp; <img src="pets/gemini.svg" width="64" alt=""> &nbsp; <img src="pets/opencode.svg" width="64" alt=""> &nbsp; <img src="pets/kiro.svg" width="64" alt="">

# Pixel HQ Plus

### A calm, pixel-art headquarters for every coding agent you run in your terminal.

Every agent gets a desk and a pixel pet. Around them: an editor, a diff, search, token usage, automations, Spotify, Stay Awake, Harness HQ, Agent Threads, a real browser, Dispatch and Voice.

**27 features · one install · a layout for [Herdr App](https://herdr.dev)**

[![Herdr layout](https://img.shields.io/badge/herdr-layout-E2B866?style=flat-square&labelColor=101014)](https://herdr.dev/layouts)
[![27 mods](https://img.shields.io/badge/mods-27-E2B866?style=flat-square&labelColor=101014)](#-the-27-features)
[![37 pixel pets](https://img.shields.io/badge/pixel%20pets-37-E2B866?style=flat-square&labelColor=101014)](#-the-team)
[![macOS](https://img.shields.io/badge/macOS-ready-F1EBDF?style=flat-square&labelColor=101014)](#-install)
[![License: MIT](https://img.shields.io/badge/license-MIT-F1EBDF?style=flat-square&labelColor=101014)](LICENSE)

[**Install**](#-install) · [**The 27 features**](#-the-27-features) · [**Tour**](#-a-short-tour) · [**Shortcuts**](#%EF%B8%8F-shortcuts) · [**Privacy**](#-what-reaches-outside-herdr)

<br>

<img src="docs/screenshots/overview.png" alt="Pixel HQ Plus, with all 27 features numbered" width="100%">

<sub>Every number on the picture matches a row in <a href="#-the-27-features">the table below</a>.</sub>

</div>

<br>

## 🚀 Install

You need **Herdr App** (open it once), **`jq`**, **Node 18+** for the usage meter and **ripgrep** for search.

```sh
git clone https://github.com/NebulaTris/herdr-pixel-hq-plus pixel-hq-plus
cd pixel-hq-plus
./install.sh --dry-run   # see exactly what it will do
./install.sh             # install, and switch to Pixel HQ Plus
```

> [!TIP]
> **Or let your agent do it.** Inside Herdr, tell Claude Code, Codex or Cursor:
> *"Read ~/.config/herdr-app/AGENTS.md, then add this layout: https://github.com/NebulaTris/herdr-pixel-hq-plus"*
> The repo's [`AGENTS.md`](AGENTS.md) points it at the installer.

<details>
<summary><b>What the installer does</b></summary>
<br>

- Backs up anything it would replace into `~/.config/herdr-app/backup-pixel-hq-<time>/`.
- Adds the layout and its theme before the mods, so Herdr doesn't dock stray copies.
- Merges `keys.json` and `programs.json`. A shortcut you already use stays yours, and the installer lists it.
- Runs `herdr-app check` on every mod, then switches to **Pixel HQ Plus**.

Opening Herdr once first matters: it writes its built-in mods then, and Pixel HQ Plus uses two of them (the Changes panel and the spinner).

`ctrl-shift-l` switches layouts any time. `ctrl-alt-shift-escape` always takes you back to Herdr's default.

</details>

<details>
<summary><b>Optional extras</b>: agents in their own panes · a browser pane</summary>
<br>

```sh
./install.sh --with-agents         # sub-agents open in visible panes; status for Cursor and Rovo
./install.sh --with-browser-pane   # cmd-click a web link → terminal-browser beside you
```

- **`--with-agents`** adds the **herdr-core** skill: when you ask Claude, Codex or Cursor for sub-agents, each opens in its own pane (`--worktree` gives each its own git worktree). It also adds a status script so **Cursor** and **Rovo** show working, needs-you and done like Claude and Codex do. Copy the lines from [`extras/agent-status/`](extras/agent-status) into `~/.cursor/hooks.json` and `~/.rovo/config.yml`.
- **`--with-browser-pane`** is off by default, because some company devices block terminal-browser.

</details>

<br>

## ✨ The 27 features

<table>
<tr><th colspan="3" align="left">On the screen</th></tr>
<tr><td align="center"><b>1</b></td><td><b>Usage, today</b></td><td>Claude and Codex tokens and cost in the sidebar, refreshed every 5 minutes</td></tr>
<tr><td align="center"><b>2</b></td><td><b>Spaces as a metro line</b></td><td>Every space is a station; every agent sits under it with a live status light</td></tr>
<tr><td align="center"><b>3</b></td><td><b>The office</b></td><td>Each agent at a desk as its pixel pet; sub-agents sit in front as interns</td></tr>
<tr><td align="center"><b>4</b></td><td><b>Every pane has a pet</b></td><td>The pane header shows its agent's pet, role and status</td></tr>
<tr><td align="center"><b>5</b></td><td><b>Tabs that tell you</b></td><td>A pet and a mark on any tab whose agent needs you</td></tr>
<tr><td align="center"><b>6</b></td><td><b>Your terminal</b></td><td>Claude Code, Codex, Kiro or a shell, exactly as they are</td></tr>
<tr><td align="center"><b>7</b></td><td><b>Pixel Browser</b></td><td>A real browser drawn inside a pane, beside your agent</td></tr>
<tr><td align="center"><b>8</b></td><td><b>Point and record</b></td><td>Click an element or record a flow and send it to your agent</td></tr>
<tr><td align="center"><b>9</b></td><td><b>Files</b></td><td>Browse, open, move and leave the project folder when you need to</td></tr>
<tr><td align="center"><b>10</b></td><td><b>Changes</b></td><td>Every edit the agents made, ready to review</td></tr>
<tr><td align="center"><b>11</b></td><td><b>Dispatch</b></td><td>Who is stuck and why, plus new tasks by text or voice</td></tr>
<tr><td align="center"><b>12</b></td><td><b>One-click answers</b></td><td>A stuck agent's choices as buttons: yes, always, no</td></tr>
<tr><td align="center"><b>13</b></td><td><b>Voice</b></td><td>Talk to any CLI agent with local Whisper (<code>cmd-shift-j</code>)</td></tr>
<tr><td align="center"><b>14</b></td><td><b>Status bar</b></td><td>The team, who needs you, who is on a break</td></tr>
<tr><td align="center"><b>15</b></td><td><b>MusicBox + Spotify</b></td><td>Lo-fi streams, YouTube, SoundCloud and Spotify controls</td></tr>
<tr><td align="center"><b>16</b></td><td><b>Floor switcher</b></td><td>Whole workspaces a keystroke apart: hold ctrl, tap P</td></tr>
<tr><td align="center"><b>17</b></td><td><b>Hotkeys</b></td><td>Every shortcut on one read-only sheet</td></tr>
<tr><th colspan="3" align="left">One click away</th></tr>
<tr><td align="center"><b>18</b></td><td><b>File editor</b></td><td>Edit, save, find and preview Markdown</td></tr>
<tr><td align="center"><b>19</b></td><td><b>Git diff</b></td><td>Split or unified, changed words highlighted, stage a single hunk</td></tr>
<tr><td align="center"><b>20</b></td><td><b>Go to file</b></td><td><code>cmd-o</code>, a few letters, Enter; <code>name:12</code> lands on line 12</td></tr>
<tr><td align="center"><b>21</b></td><td><b>Search</b></td><td>Every file in the project: regex, whole word, match case, replace</td></tr>
<tr><td align="center"><b>22</b></td><td><b>Automations</b></td><td>Run an agent on a schedule, when another finishes, or when files change</td></tr>
<tr><td align="center"><b>23</b></td><td><b>Stay Awake</b></td><td>Close the lid; on power, the Mac keeps going until your agents finish</td></tr>
<tr><td align="center"><b>24</b></td><td><b>Agent Usage</b></td><td>Tokens per day and per model, with what it would cost</td></tr>
<tr><td align="center"><b>25</b></td><td><b>Agent Threads</b></td><td>Search every agent's conversations and resume any of them</td></tr>
<tr><td align="center"><b>26</b></td><td><b>Harness HQ</b></td><td>Every agent CLI: installed or not, running, start it or install it</td></tr>
<tr><td align="center"><b>27</b></td><td><b>37 pixel pets</b></td><td>One for every agent, each drawn from its own logo</td></tr>
</table>

<br>

## 🖼️ A short tour

### 🏢 The sidebar: usage, spaces and the office

<img src="docs/screenshots/sidebar.png" width="250" align="right" alt="The sidebar">

**Usage · today.** One row each for Claude and Codex: the program's logo, a pixel bar comparing today with your busiest day this week, and today's tokens and cost. Hover for the last 7 days; click to open **Agent Usage** (`cmd-shift-u`).

**The metro line.** Your Mac is a line and each space is a station. A station card shows the repo, the branch, who is aboard, and chips for *typing*, *needs you*, *shipped* and *break*. Under it, one row per agent:

| | |
|---|---|
| 🔵 spinner | working |
| 🔴 pulsing | needs you |
| 🟢 | done |
| ⚪ | idle |

Click a row to jump to that agent; the arrow on a station folds its agents away.

**The office.** Every agent works at a desk as its pet. Sub-agents sit in front of the desk as interns, and if two worktrees of one repo touch the same file, a clash warning appears.

<br clear="right">

### 🐾 The team

One pixel pet per agent program, each at its own desk.

<table align="center">
  <tr>
    <td align="center"><img src="pets/claude.svg" width="96" alt="orange crab"><br><b>Claude Code</b><br><sub>Staff Engineer</sub></td>
    <td align="center"><img src="pets/codex.svg" width="96" alt="blue terminal robot"><br><b>Codex</b><br><sub>Code Reviewer</sub></td>
    <td align="center"><img src="pets/cursor.svg" width="96" alt="graphite cube"><br><b>Cursor</b><br><sub>Frontend Engineer</sub></td>
    <td align="center"><img src="pets/rovo.svg" width="96" alt="four-colour panels"><br><b>Rovo</b><br><sub>Teamwork Lead</sub></td>
    <td align="center"><img src="pets/opencode.svg" width="96" alt="penguin"><br><b>OpenCode</b><br><sub>Platform Engineer</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="pets/antigravity.svg" width="96" alt="gradient cube astronaut"><br><b>Antigravity</b><br><sub>Systems Architect</sub></td>
    <td align="center"><img src="pets/hermes.svg" width="96" alt="herald in a gold winged helmet"><br><b>Hermes Agent</b><br><sub>Chief of Staff</sub></td>
    <td align="center"><img src="pets/cerebras.svg" width="96" alt="orange wafer chip"><br><b>Cerebras</b><br><sub>Inference Engineer</sub></td>
    <td align="center"><img src="pets/gemini.svg" width="96" alt="blue gem"><br><b>Gemini</b><br><sub>Gemini CLI</sub></td>
    <td align="center"><img src="pets/other.svg" width="96" alt="sheep"><br><b>anything else</b><br><sub>its own name</sub></td>
  </tr>
</table>

**And the rest of the staff:** Pi, PiG, Copilot, Amp, Grok, DeepSeek, goose, Kimi, Kiro, Mastra Code, Qoder, Muse, Crush, Command Code, Prime, Ollama, oh-my-pi, Qwen Code, Cline, Kilo Code, Junie, OpenHands, CodeBuddy, Trae, Aider, Droid, Roo Code and Windsurf. Each is drawn from its own logo: its brand colours, a signature shape (Kiro's ghost, Crush's heart, Ollama's llama ears, DeepSeek's whale tail, Copilot's goggles), the logo in pixels on its chest, and on its laptop lid while it types.

<p align="center"><img src="docs/design/team-plus.png" alt="All 37 pets" width="88%"></p>

### 🐕 Dispatch: who is stuck, and why

<img src="docs/screenshots/dispatch.png" width="420" align="right" alt="Dispatch">

The lower half of the right panel. Inspired by [herdr-sheepdog](https://github.com/kccarlos/herdr-sheepdog), but local and quiet: nothing moves unless something changed.

- **STUCK** lists every agent that needs you, with the reason read from its screen (*"Wants your OK: Do you want to proceed?"*, *"Hit a limit: 429"*), its choices as buttons, **JUMP**, and **EXPLAIN** (one sentence from Claude Haiku, only when you press it). Agents that haven't changed their screen for 4 minutes show as **STALLED**.
- **Say or type a task**: *"in a codex session, add tests for the parser"*. It picks the agent, opens a tab in your space and folder, and hands over the task. **SUB-AGENTS** asks it to split the work.
- **DISPATCHED** shows what you sent and how each one is doing.

<br clear="right">

### 🎙️ Voice: talk to any CLI agent

Press `cmd-shift-j` and speak. It listens until you stop, transcribes on your Mac, and sends the words where they belong. Nothing is written per agent, so it works with Claude Code, Codex, Kiro, Cursor, OpenCode, Gemini or a plain shell.

| You say | What happens |
|---|---|
| *"yes"*, *"two"*, *"no, use pnpm instead"* | Answers the stuck agent Dispatch connected you to. Approvals only happen on clear words |
| *"What's going on?"* | Who needs you and why, who is working, who finished |
| *"Tell me when the auth fix is done"* | A reminder when it finishes |
| *"In a codex session, …"* | A new task in Dispatch, after a 4-second countdown you can cancel |
| anything else | Typed into the focused terminal; end with *"send it"* to press Enter |

The engine is [whisper.cpp](https://github.com/ggml-org/whisper.cpp) with [OpenSuperWhisper](https://github.com/Starmel/OpenSuperWhisper)'s model and language. While voice is on, `whisper-server` keeps the model loaded on 127.0.0.1, so each phrase comes back in about a second. Without whisper.cpp it falls back to Apple's on-device speech; **GET WHISPER** in Dispatch installs it when you click it. Switches: **ON/OFF**, **ANSWER STUCK**, **SPEAK BACK** and **AUTO-SEND**.

### 🔎 Agent Threads: every conversation, findable

<p align="center"><img src="docs/screenshots/threads.png" alt="Agent Threads" width="88%"></p>

`cmd-shift-k`. Spotlight for every coding agent's conversations on this Mac: **Claude Code, Codex, Antigravity, Kiro, Cursor, Hermes, OpenCode, Pi, Gemini CLI, Copilot CLI** and **Ollama**.

- Type a few words: titles, folders and what you or the agent said all match. Chips filter by agent, this project or the past two weeks.
- **Enter** resumes the thread in a new tab, in its own folder, with the agent's own command (`claude --resume`, `codex resume`, `opencode --session`…), or focuses it if it is already running.
- Everything is indexed locally, in a private SQLite FTS5 index. No network.

### 🧑‍💼 Harness HQ: every agent CLI, one roster

<p align="center"><img src="docs/screenshots/harness.png" alt="Harness HQ" width="88%"></p>

`cmd-shift-h`, or the **HQ** pill in the status bar. One card per agent CLI Herdr knows: its pet (alive when it runs), its maker and role, `READY` or `NOT INSTALLED`, and how many are on the floor right now.

- **JUMP** goes to the most urgent one running. **NEW TAB** and **SPLIT** start one with Herdr's own launcher.
- **COPY INSTALL** copies a one-line install command (nothing runs from here). **DOCS** opens its page.
- Filter by **ALL / INSTALLED / ON THE FLOOR**, or type a name, maker or role.

### 🌐 Pixel Browser

<p align="center"><img src="docs/screenshots/browser.png" alt="Pixel Browser" width="88%"></p>

Cmd-click a link an agent printed, a dev server, a PR or a preview deploy, and it opens in [terminal-browser](https://terminal-browser.com), a real browser drawn in a pane beside you. The Pixel HQ toolbar adds ◀ ▶ ⟳, the address, **POINT** (click an element and its context goes to your agent), **REC** and ↗. Video plays in it too. The **WEB** pill opens one.

### 📝 Files, editor and diff

<p align="center"><img src="docs/screenshots/editor-diff.png" alt="Terminal, git diff, file editor and files" width="100%"></p>

- **Open a file** from **FILES**, or cmd-click a path an agent printed. It opens in the **File Editor**: save (`cmd-s`), find (`cmd-f`), Markdown preview (`cmd-shift-v`).
- **Review a change** with **Open Diff**: split or unified, changed words highlighted. `J` / `K` move between files, `V` marks one viewed, `S` switches the view, and you can stage a single hunk.
- **Leave the project folder.** **↑** goes up a folder, double-click goes in, **⌂** comes back.
- **Search** every file (`cmd-shift-f`) with regex, whole word, match case and replace. **Go to File** (`cmd-o`): `name:12` lands on line 12.

<p align="center"><img src="docs/screenshots/gotofile.png" alt="Go to File" width="62%"></p>

### ☕ Stay Awake

<img src="docs/screenshots/awake.png" width="340" align="right" alt="Stay Awake">

Tell an agent *"keep going, I'm off"* and close the lid. The ☕ **AWAKE** pill opens it:

- **How long:** *while agents work* (stops 3 minutes after the last one finishes, 12 hours at most), 1 h, 3 h, 8 h, or until you stop it.
- **Lid closed:** on power, the Mac keeps running with the lid shut. On battery macOS still sleeps, and the dialog says so.
- **Battery guard:** stops by itself at 10 %.

It uses macOS's own `/usr/bin/caffeinate`, with no admin rights and nothing to install. Agents can switch it on too:

```sh
~/.config/herdr-app/mods/keep-awake/awake.sh agents   # or 1h, 3h, 8h, forever, off, status
```

<br clear="right">

### ⚡ Automations

<p align="center"><img src="docs/screenshots/automations.png" alt="Automations" width="72%"></p>

Run an agent with a prompt, in a folder, when something happens: on a schedule, from a button, when another agent finishes or gets stuck, when files change, or on a new commit or branch. Each run can have a check script that skips it, plus scripts before and after.

### 📊 Agent Usage

<p align="center"><img src="docs/screenshots/usage.png" alt="Agent Usage" width="100%"></p>

`cmd-shift-u`. Tokens per day and per model, with what it would cost, read from Claude Code's and Codex's logs on your Mac.

### 🎵 MusicBox, with Spotify

<img src="docs/screenshots/musicbox.png" width="320" align="right" alt="MusicBox">

`ctrl-shift-m`. Stream SomaFM, or search YouTube and SoundCloud. The **Spotify** strip shows what is playing with previous, play and next. **MORE** opens **Spotify Mini** (`ctrl-cmd-m`) for playlists, likes and volume.

<br clear="right">

### 🧭 Floors, hotkeys and the status bar

<table>
<tr>
<td width="50%"><img src="docs/screenshots/switcher.png" alt="Floor switcher"></td>
<td width="50%"><img src="docs/screenshots/hotkeys.png" alt="Hotkeys reference"></td>
</tr>
<tr>
<td><b>Floors.</b> A floor is a whole workspace. Hold ctrl and tap P to cycle; <code>alt-1</code>…<code>alt-9</code> jumps straight to one.</td>
<td><b>Hotkeys.</b> Every shortcut in one read-only sheet, grouped by floors, panes and mods. Esc closes it.</td>
</tr>
</table>

![Status bar](docs/screenshots/status-bar.png)

The left of the status bar shows the team, typing and needs-you counts. On the right: MusicBox, the switcher, hotkeys, commands, Voice, the browser, automations, and back / forward (`cmd-shift-←` / `cmd-shift-→`).

<br>

## 🧩 Also as single mods

Five of these mods also live in their own repos, so you can add just one to any Herdr layout.

| | Mod | What it does |
|:-:|---|---|
| 🔎 | [**Agent Threads**](https://github.com/NebulaTris/herdr-agent-threads) | Search every coding agent's conversations and resume one (`cmd-shift-k`) |
| 🧑‍💼 | [**Harness HQ**](https://github.com/NebulaTris/herdr-harness-hq) | Every agent CLI as a pixel pet: installed, running, start or install (`cmd-shift-h`) |
| 🌐 | [**Pixel Browser**](https://github.com/NebulaTris/herdr-pixel-browser) | Your agents' links in a real browser, inside Herdr |
| 🐕 | [**Dispatch**](https://github.com/NebulaTris/herdr-dispatch) | Who is stuck and why, plus tasks by voice or text |
| 🎙️ | [**Voice**](https://github.com/NebulaTris/herdr-voice) | Talk to any CLI agent with local Whisper (`cmd-shift-j`) |

## ⌨️ Shortcuts

| Key | Does | | Key | Does |
|---|---|---|---|---|
| `cmd-shift-j` | Voice | | `cmd-o` | Go to File |
| `cmd-shift-k` | Agent Threads | | `cmd-shift-f` | Search · `f4` / `shift-f4` next / previous |
| `cmd-shift-h` | Harness HQ | | `cmd-s` · `cmd-f` · `cmd-shift-v` | Save · find · preview (editor) |
| `cmd-shift-u` | Agent Usage | | `cmd-z` (in Files) | Undo a move or delete |
| `ctrl-shift-m` | MusicBox | | `cmd-shift-←` / `→` | Back / forward |
| `ctrl-cmd-m` | Spotify Mini | | `ctrl-shift-l` | Switch layout |

## 🔒 What reaches outside Herdr

Nothing is sent anywhere except Spotify Mini's cover art, MusicBox's streams, and Dispatch's **EXPLAIN** when you press it.

<details>
<summary><b>Everything each mod runs or reads</b></summary>
<br>

| Mod | Runs or reads |
|---|---|
| `company-usage`, `agent-usage` | `node` with Agent Usage's collector. Reads `~/.claude/projects` and `~/.codex/sessions`, keeps totals in `~/.local/state/herdr-usage/`. `agent-usage` may also run `rg` and `docker` |
| `company-music` | `python3` with `ffplay`/`mpv` and `yt-dlp` (its setup guide offers to install them). `osascript` for Spotify: macOS asks once |
| `spotify-mini` | `osascript` to control Spotify; downloads cover art from Spotify |
| `automations` | Starts the agents you set up (`claude -p`, `codex exec`, or in a tab) and your scripts; data in `~/.config/herdr-app/data/` |
| `file-explorer`, `file-editor`, `git-diff`, `company-spaces` | `git`, `sh`, `open` |
| `project-search`, `go-to-file` | `rg` (ripgrep) in the project folder |
| `keep-awake` | `/usr/bin/caffeinate`, `pmset -g batt` / `assertions`, `ps`, `kill` (only its own caffeinate). State in `~/.config/herdr-app/data/keep-awake.json` |
| `agent-threads` | Reads each agent's history read-only; a private index in `data/agent-threads/`. No network |
| `pixel-browser`, `browser-pane` | `terminal-browser` (if installed) in a pane, for the link you clicked |
| `voice` | The microphone (macOS asks once), `swiftc` once to build its recorder, `whisper-server` / `whisper-cli` on 127.0.0.1, `defaults read` for OpenSuperWhisper's model, `pbcopy`/`pbpaste` (your clipboard is put back), `say` if SPEAK BACK is on. Audio stays on this Mac |
| `dispatch` | `hc read` / `hc keys` on agents' terminals; **EXPLAIN** sends the end of that agent's screen to `claude -p --model haiku`; **GET WHISPER** runs `brew install whisper-cpp` |

</details>

<details>
<summary><b>All 27 mods, and where they come from</b></summary>
<br>

| Mod | From | What it does here |
|---|---|---|
| `company-brand`, `company-agents`, `company-pane`, `company-status`, `company-tabs`, `company-toast`, `company-hotkeys`, `company-switcher` | Pixel HQ | The office, pets, pane headers, status bar, tabs and dialogs, with new pets, larger interns and no self-updater |
| `company-spaces` | Pixel HQ | The metro line, with agent rows, logos, spinners, lights and folding |
| `company-music` | Pixel HQ | MusicBox, with a Spotify strip |
| `company-usage` | **new** | The sidebar usage meter |
| `agent-usage` | Power Tools | The Agent Usage dialog, in Pixel HQ colours |
| `file-explorer`, `file-editor`, `editor-links`, `git-diff` | Power Tools | Files, editor, cmd-click to open, diff; Files can leave the project folder |
| `project-search`, `go-to-file` | Power Tools | Search and Go to File |
| `back-and-forward` | Power Tools | Back / forward history |
| `spotify-mini` | Power Tools | Spotify player, in Pixel HQ colours |
| `automations` | dougcunha/herdr-mods | Automations |
| `keep-awake` | **new** | Stay Awake |
| `harness-hub`, `agent-threads` | **new** | Harness HQ and Agent Threads |
| `pixel-browser` | **new** | terminal-browser in Pixel HQ style: links, POINT, REC, video |
| `dispatch`, `voice` | **new** | Dispatch, and Whisper voice for any CLI agent |

Every mod in detail, with its keys and local patches: [`docs/MODS.md`](docs/MODS.md). Colours, type, pixel geometry and how to draw a new pet: [`DESIGN.md`](DESIGN.md).

</details>

## 🧰 Troubleshooting

| You see | Try |
|---|---|
| Usage says "needs node" | Install Node 18+ and make sure `node` is on your PATH |
| An agent has no logo or light | Only Claude and Codex report status on their own. For Cursor and Rovo, add the hook from `extras/agent-status/` |
| The Spotify strip says "not open" | Open Spotify, then allow Herdr in System Settings → Privacy & Security → Automation |
| Voice can't hear you | Allow the microphone for Herdr, or click **GET WHISPER** in Dispatch |
| A mod fails to load | `herdr-app check ~/.config/herdr-app/mods/<mod>` and `herdr-app status` |
| You want the old setup back | Move the folders from `~/.config/herdr-app/backup-pixel-hq-<time>/` back |

**Uninstall:** switch to another layout (`ctrl-shift-l`), then delete `layouts/pixel-hq-plus.*`, `themes/pixel-hq-plus.json` and the mod folders above from `~/.config/herdr-app/`.

## 🙏 Credits

Built on [Pixel HQ](https://github.com/bnhan2710/pixel-hq) by bnhan2710 (MIT), [Herdr Power Tools](https://github.com/stefanoginella/herdr-powertools) by Stefano Ginella (Apache-2.0) and [Automations](https://github.com/dougcunha/herdr-mods/tree/main/automations-app) by Douglas Cunha (MIT). Dispatch is inspired by [herdr-sheepdog](https://github.com/kccarlos/herdr-sheepdog); Agent Threads grew from [herdr-codex-search](https://github.com/vaibhav0806/herdr-codex-search). See [NOTICE.md](NOTICE.md). Every mod folder keeps its own licence.

<div align="center">
<br>
<img src="pets/other.svg" width="48" alt="">
<br>
<sub>Made with care by <a href="https://github.com/NebulaTris">NebulaTris</a> · your terminal, furnished.</sub>
</div>
