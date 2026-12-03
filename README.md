<div align="center">

# 🏢 Pixel HQ Plus

**A pixel-art engineering office for your coding agents: every agent a pixel pet, plus an editor, diffs, search, usage, automations, Spotify, Stay Awake, Harness HQ, Agent Threads, a browser, Dispatch and Voice.**

A layout for [Herdr App](https://herdr.dev) · built on [Pixel HQ](https://github.com/bnhan2710/pixel-hq) · 27 mods, one install

![Pixel HQ Plus](docs/screenshots/overview.png)

</div>

---

## ✨ What's inside

| | |
|---|---|
| 📊 **Usage at a glance** | Today's Claude and Codex tokens and cost in the sidebar, refreshed every 5 minutes |
| 🚉 **Spaces as a metro line** | Every space is a station; every agent is listed under it with its logo, name and a live status light |
| 🏢 **The office** | Each agent at a desk as a pixel pet — Claude, Codex, Cursor, Rovo, OpenCode, Hermes and Cerebras each have their own |
| 📝 **Editor + diff** | Open a file from the Files panel, edit and save it; view any change side by side |
| 🔎 **Find anything** | Browse beyond the project folder (↑ parent, double-click to go in, ⌂ back), search every file (`cmd-shift-f`), jump to a file by name (`cmd-o`) |
| 🌐 **Browser Pane** *(optional)* | Cmd-click a web link and it opens in [terminal-browser](https://terminal-browser.com), in a pane beside you |
| ⚡ **Automations** | Run an agent on a schedule, when another agent finishes, or when files change |
| 🎵 **MusicBox + Spotify** | Lo-fi streams, YouTube and SoundCloud, plus Spotify controls in the same box |
| ☕ **Stay Awake** | Tell an agent "keep going, I'm off" and close the lid: the Mac keeps running (on power) until your agents finish, a time runs out, or you stop it |
| ↩️ **Back and forward** | Jump back to the tab and pane you were just in |
| 🧑‍💼 **Harness HQ** | Every coding-agent harness Herdr knows (37) as a pixel pet: installed or not, who is on the floor, start one in a tab or split, jump to it, copy its install command (`cmd-shift-h`) |

## 🚀 Install

You need **Herdr App** (start it once), **`jq`**, **Node 18+** (for the usage section) and **ripgrep** (for search).

Starting Herdr once matters: it writes its built-in mods then, and Pixel HQ Plus uses two of them (the Changes panel and the spinner). They aren't in this repo because Herdr keeps them up to date itself. See [`docs/MODS.md`](docs/MODS.md).

```sh
git clone https://github.com/NebulaTris/herdr-pixel-hq-plus pixel-hq-plus
cd pixel-hq-plus
./install.sh --dry-run   # see what it will do
./install.sh             # install and switch to Pixel HQ Plus
```

**Or ask your agent.** Inside Herdr App, tell Claude Code, Codex or Cursor:

> Read ~/.config/herdr-app/AGENTS.md, then add this layout: https://github.com/NebulaTris/herdr-pixel-hq-plus

The repository has an [`AGENTS.md`](AGENTS.md) that tells the agent to use the installer.

**What the installer does**

- Moves anything it would replace into `~/.config/herdr-app/backup-pixel-hq-<time>/` first.
- Adds the layout and its theme before the mods, so Herdr doesn't dock stray copies.
- Merges `keys.json` and `programs.json`. A shortcut you already use stays yours, and the installer lists it.
- Runs `herdr-app check` on every mod, then switches to **Pixel HQ Plus**.

`ctrl-shift-l` switches layouts any time. `ctrl-alt-shift-escape` always takes you back to Herdr's default.

### Optional: agents in their own panes

```sh
./install.sh --with-agents
```

- Adds the **herdr-core** skill. When you ask Claude, Codex or Cursor for sub-agents, each one opens in its own visible pane. The first opens beside you and later ones stack below; `--worktree` gives each its own git worktree.
- Adds a status script so **Cursor** and **Rovo** show working, needs-you and done the way Claude and Codex do. The installer doesn't edit their settings. Copy the lines from [`extras/agent-status/`](extras/agent-status) into `~/.cursor/hooks.json` and `~/.rovo/config.yml`.

---

## 🖼️ Tour

### The sidebar

<img src="docs/screenshots/sidebar.png" width="260" align="right" alt="Sidebar">

**Usage · today.** One row each for Claude and Codex:

- the program's logo
- a pixel bar: today against your busiest day this week
- today's tokens and cost

Hover a row for the last 7 days and the last hour. Click to open the full **Agent Usage** dialog (`cmd-shift-u`).

**This computer line.** Your Mac is a metro line and each space is a station:

- the station card shows the repo, the branch, who's aboard, and chips for *typing*, *needs you*, *shipped* and *break*
- under each station, one row per agent with its logo and name
  - 🔵 spinner — working
  - 🔴 pulsing — needs you
  - 🟢 — done
  - ⚪ — idle
- click a row to jump to that agent
- the arrow on a station folds its agents away

**The office.** Every agent works at a desk:

- Sub-agents sit in front of the desk as interns.
- If two worktrees of one repo change the same file, a clash warning appears.

<br clear="right">

### The team

One pixel pet per agent program, at its own desk in the office. Cursor, Rovo and Cerebras are new in Pixel HQ Plus, and so is everyone below the table.

<table align="center">
  <tr>
    <td align="center"><img src="pets/claude.svg" width="110" alt="orange crab"><br><b>Claude Code</b><br><sub>Staff Engineer</sub></td>
    <td align="center"><img src="pets/codex.svg" width="110" alt="blue terminal robot"><br><b>Codex</b><br><sub>Code Reviewer</sub></td>
    <td align="center"><img src="pets/cursor.svg" width="110" alt="graphite cube"><br><b>Cursor</b> ✨<br><sub>Frontend Engineer</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="pets/rovo.svg" width="110" alt="four-colour panels"><br><b>Rovo</b> ✨<br><sub>Teamwork Lead</sub></td>
    <td align="center"><img src="pets/opencode.svg" width="110" alt="penguin"><br><b>OpenCode</b><br><sub>Platform Engineer</sub></td>
    <td align="center"><img src="pets/antigravity.svg" width="110" alt="gradient cube astronaut"><br><b>Antigravity</b><br><sub>Systems Architect</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="pets/hermes.svg" width="110" alt="herald in a gold winged helmet"><br><b>Hermes Agent</b><br><sub>Chief of Staff</sub></td>
    <td align="center"><img src="pets/cerebras.svg" width="110" alt="orange wafer chip"><br><b>Cerebras</b> ✨<br><sub>Inference Engineer</sub></td>
    <td align="center"><img src="pets/other.svg" width="110" alt="sheep"><br><b>anything else</b><br><sub>the program's name</sub></td>
  </tr>
</table>

**And the rest of the staff** ✨: a pet for every other harness in Herdr's agent table, plus a few more: Pi, PiG, Copilot, Amp, Grok, DeepSeek Harness, goose, Kimi, Kiro, Mastra Code, Qoder, Muse, Crush, Command Code, Prime, Gemini, Ollama, oh-my-pi, Qwen Code, Cline, Kilo Code, Junie, OpenHands, CodeBuddy, Trae, Aider, Droid, Roo Code and Windsurf. Each is drawn from its own logo: its brand colours, a signature shape (Kiro's ghost, Crush's heart, Ollama's llama ears, DeepSeek's whale tail, Copilot's goggles…), the logo in pixels on its chest, and the logo on its laptop lid while it types.

![The whole staff, celebrating](docs/design/team-plus.png)

The pictures are drawn from the same rectangles the office uses (`mods/company-agents/duck.js`, `species-plus.js`), by `docs/tools/render-pets.mjs`. `docs/tools/gen-species.py` builds `species-plus.js` from the logos.

### Harness HQ

`cmd-shift-h`, the palette (**Harness HQ…**), or the **HQ** pill in the status bar (`on the floor / installed`). One card per harness: its pet (alive when it runs, typing, waving or on break), its maker and role, `READY` / `NOT INSTALLED` (asked of the shell agents start in, on the focused space's machine), and how many are on the floor now.

- **JUMP** goes to the most urgent one running; **NEW TAB** and **SPLIT** start it with Herdr's own launcher.
- **COPY INSTALL** copies a one-line install command (nothing runs from here); **DOCS** opens its page.
- Filter by **ALL / INSTALLED / ON THE FLOOR**, or type a name, maker or role.
- **MORE**: past sessions, Codex threads, usage and automations, one click away.

### Agent Threads

`cmd-shift-k`, the palette (**Agent Threads**), or **AGENT THREADS** in Harness HQ. Spotlight-style search over every coding agent's conversations on this Mac: **Claude Code, Codex, Antigravity, Kiro** (CLI 3.0, 2.x and 1.x), **Cursor** (CLI chats and IDE transcripts), **Hermes, OpenCode, Pi / oh-my-pi / omo, Gemini CLI, Copilot CLI** and **Ollama** (the prompts `ollama run` remembers; Ollama keeps no replies).

- Type a few words: titles, folders and what you or the agent said all match. Chips filter by harness, this project or the past two weeks.
- The preview shows the matching messages, rendered. **Enter** resumes the thread in a new tab in its own folder with the harness's own command (`claude --resume`, `codex resume`, `kiro-cli chat --resume-id`, `agent --resume`, `hermes --resume`, `opencode --session`, `pi --session`…), or focuses it if it's already running. Antigravity and Cursor IDE threads open their project in the app (neither can resume a thread from a terminal).
- `mods/agent-threads/search.py` (stdlib Python) reads every source read-only and keeps a private FTS5 index in `data/agent-threads/` (owner-only; it holds conversation text). No network. Tests: `python3 -m unittest discover -s mods/agent-threads -p 'test_*.py'`.

### Dispatch: who's stuck, and why

The lower half of the right panel (under Files / Changes / Search). Inspired by [herdr-sheepdog](https://github.com/kccarlos/herdr-sheepdog), but local and quiet: no toasts, nothing moves unless something changed.

- **STUCK**: every agent that needs you, with the reason read from its screen ("Wants your OK: Do you want to proceed? (touch …)", "Hit a limit: 429…", "Asked you: …"), its choices as buttons (numbered prompts, arrow menus, `[Y/n]`), **JUMP**, and **EXPLAIN** (one sentence from Claude Haiku, only when you press it). Agents that say they're working but haven't changed their screen for 4 minutes show as **STALLED**; tasks sent from here that never became an agent (a shell prompt in the way) show as **NOT STARTED**.
- **Say or type a task**: "in a codex session, add tests for the parser", "could you do the following task in a Claude session? …". It works out the harness (default: the last one you used), opens a tab in the space you're in, in the folder you were in, starts it with Herdr's launcher and gives it the task. **SUB-AGENTS** (or saying "with sub-agents" / "3 agents in parallel") asks it to split the work with `hc run`.
- **DISPATCHED**: what you sent, with its pet and how it's doing (typing, needs you, shipped, closed).

### Voice: talk to any CLI agent

`cmd-shift-j`, or click **VOICE** in the status bar. It listens until you stop talking, transcribes on this Mac, and sends it where it belongs. Nothing is written per agent: it works with Claude Code, Codex, Kiro, Cursor, OpenCode, Gemini, a plain shell…

1. **An agent is stuck**: Dispatch connects your voice to it (**VOICE ANSWERS THIS** on its card; **CONNECT** another, or **DISCONNECT**). Say "yes", "two", "no", "always allow", or "no, use pnpm instead". Approvals only happen on clear words: anything else presses nothing and tells you so.
2. **"What's going on?"**: who needs you and why, who's working, who finished. **"Tell me when the auth fix is done"**: a reminder when it finishes.
3. **"In a codex session, …"**, "dispatch …", or nothing focused: a new task in Dispatch (sent after a 4-second countdown you can cancel).
4. Anything else is **typed into the focused terminal**. End with "send it" to press Enter, or turn on **AUTO-SEND**.

The engine is [whisper.cpp](https://github.com/ggml-org/whisper.cpp) with [OpenSuperWhisper](https://github.com/Starmel/OpenSuperWhisper)'s model and language (read from its settings, so whatever you picked there is used here). While voice is on, `whisper-server` keeps the model loaded on 127.0.0.1, so each phrase comes back in about a second. Without whisper.cpp it uses Apple's on-device speech recognition; **GET WHISPER** in Dispatch runs `brew install whisper-cpp` when you click it. Voice's switches live in Dispatch: **ON/OFF** (off stops the mic and unloads the model), **ANSWER STUCK**, **SPEAK BACK** (macOS `say`) and **AUTO-SEND**.

### Pixel Browser

Cmd-click a link an agent printed and it opens in [terminal-browser](https://terminal-browser.com) beside the pane (a new tab of the same browser if one's open), with a Pixel HQ toolbar: ◀ ▶ ⟳, the address, **POINT** (click an element on the page and its context goes to your agent), **REC** and ↗. Video plays in it. The **WEB** pill in the status bar opens one. `mods/pixel-browser/bridge.mjs` gives terminal-browser Herdr's panes so its own agent features work here.

### Past sessions and Codex threads (companion mods)

Two community mods sit beside Pixel HQ Plus (installed into Herdr's home from their own repos, not part of this one):

- **Codex Threads** ([vaibhav0806/herdr-codex-search](https://github.com/vaibhav0806/herdr-codex-search)): the Codex-only search that **Agent Threads** (below) grew from. Still installed; open it from the palette.
- **Agent sessions** ([cunderw/herdr-sessions](https://github.com/cunderw/herdr-sessions)), `cmd-shift-r`: the same for Claude Code, Codex, Pi, oh-my-pi and omo, by title or by what was said, with fork and "send this exchange to my agent".

### Editor and diff

![Editor and diff](docs/screenshots/editor-diff.png)

- **Open a file.** Click a file in **FILES**, or Cmd-click a path an agent printed in a terminal. It opens in **File Editor**: edit, save (`cmd-s`), find (`cmd-f`), Markdown preview (`cmd-shift-v`).
- **See a change.** On a changed file, choose **Open Diff**. **Git Diff** shows it side by side or unified, with changed words highlighted.
  - `J` / `K` move between files
  - `V` marks a file as viewed
  - `S` switches between split and unified
  - you can stage a single hunk

### Files, search and Go to File

- **Leave the project folder.** The Files panel follows your terminal's folder. Press **↑** to go up to the parent folder, then **double-click** any folder to go into it. **⌂** brings you back to the terminal's folder. The terminal itself stays where it is.
- **Search every file**: `cmd-shift-f`, or the lens in the Files header. It searches the project with ripgrep: regex, whole words and match case, then replace in the listed matches. `f4` / `shift-f4` step through the results.
- **Go to File**: `cmd-o`. Type part of a name and press Enter to open it in the editor; `name:12` goes to line 12.

Both need [ripgrep](https://github.com/BurntSushi/ripgrep) (`brew install ripgrep`).

### Browser Pane (optional)

Not installed by default: it lives in `extras/browser-pane/`. Add it with `./install.sh --with-browser-pane`, which also adds it to the layout's `link_handlers`. Some company devices block terminal-browser; on those, leave it out.

Cmd-click a web link in a terminal — a dev server (`http://localhost:5173`), a PR, a preview deploy — and it opens in [terminal-browser](https://terminal-browser.com), a real browser drawn inside a pane beside the one you clicked. One browser pane per tab: the next link replaces it. Sign-in pages still go to your normal browser, and so does everything if terminal-browser isn't installed or can't start.

```sh
curl -fsSL https://terminal-browser.sh/install | bash   # read it first; installs to ~/.local/share/terminal-browser
```

### Stay Awake (like Amphetamine)

The ☕ **AWAKE** pill in the status bar opens a dialog:
- **How long:** *while agents work* (stops 3 minutes after the last one finishes, at most 12 h), 1 h, 3 h, 8 h, or until you stop it.
- **Lid closed** (on by default): the Mac keeps running with the lid shut **while it's on power**. On battery, macOS still sleeps when the lid closes; the dialog says so in red.
- **Screen on:** optional.
- It shows what macOS really holds (`no idle sleep`, `no system sleep`), and stops by itself on battery at 10 %.

It runs macOS's own `/usr/bin/caffeinate`: no admin rights, nothing to install. Agents can switch it on for you:

```sh
~/.config/herdr-app/mods/keep-awake/awake.sh agents     # or 1h, 3h, 8h, forever, off, status
herdr-app do keep-awake.agents                           # the same, as a Herdr command
```

### MusicBox, with Spotify

<img src="docs/screenshots/musicbox.png" width="380" alt="MusicBox">

Press `ctrl-shift-m`:

- Stream SomaFM, or search YouTube and SoundCloud.
- The **Spotify** strip shows what's playing on your Mac and has previous / play-pause / next buttons.
- **MORE** opens **Spotify Mini** (`ctrl-cmd-m`) for playlists, likes and volume.

### Automations

<img src="docs/screenshots/automations.png" width="520" alt="Automations">

Run an agent with a prompt in a folder when something happens:

- on a schedule
- from a button
- when an agent finishes or gets stuck
- when files change
- on a new commit or branch

Each run can have a check script that skips it, plus pre- and post-scripts. Open it from **automations** in the status bar.

### The status bar

![Status bar](docs/screenshots/status-bar.png)

The left side shows the team, typing and needs-you counts. On the right are the MusicBox, switcher, hotkeys and commands, then automations and back / forward (`cmd-shift-←` / `cmd-shift-→`). Pixel HQ's update and changelog buttons are gone. Its self-updater is switched off, because an update would undo this package's changes.

---

## 🧩 Also as single mods

Five of these mods also live in their own repos, so you can add just one to any Herdr layout:

| | Mod | What it does |
|---|---|---|
| 🔎 | [Agent Threads](https://github.com/NebulaTris/herdr-agent-threads) | Search every coding agent's conversations and resume one (`cmd-shift-k`) |
| 🏢 | [Harness HQ](https://github.com/NebulaTris/herdr-harness-hq) | Every coding-agent harness as a pixel pet: installed, running, start or install (`cmd-shift-h`) |
| 🌐 | [Pixel Browser](https://github.com/NebulaTris/herdr-pixel-browser) | Your agents' links in a real browser, inside Herdr |
| 🐕 | [Dispatch](https://github.com/NebulaTris/herdr-dispatch) | Who's stuck and why, plus tasks by voice or text |
| 🎙️ | [Voice](https://github.com/NebulaTris/herdr-voice) | Talk to any CLI agent with local Whisper (`cmd-shift-j`) |

---

## ⌨️ Shortcuts

| Key | Does |
|---|---|
| `ctrl-shift-m` | MusicBox |
| `ctrl-cmd-m` | Spotify Mini |
| `cmd-shift-u` | Agent Usage |
| `cmd-shift-←` / `cmd-shift-→` | back / forward |
| `cmd-z` (in Files) | undo a move or delete |
| `cmd-shift-f` · `f4` / `shift-f4` | search the project · next / previous match |
| `cmd-o` | Go to File |
| `cmd-s` · `cmd-f` · `cmd-shift-v` (in the editor) | save · find · preview |
| `ctrl-shift-l` | switch layout |
| `cmd-shift-j` | Voice: talk to the focused agent, a stuck one, or Dispatch |
| `cmd-shift-h` · `cmd-shift-k` | Harness HQ · Agent Threads |

## 📦 The mods

| Mod | From | What it does here |
|---|---|---|
| `company-brand`, `company-agents`, `company-pane`, `company-status`, `company-tabs`, `company-toast`, `company-hotkeys`, `company-switcher` | Pixel HQ | The office, pets, pane headers, status bar, tab bar and dialogs. **Changed:** Cursor, Rovo and Cerebras pets, interns about 50% larger, no updater or changelog, no installers that edit other tools' settings |
| `company-spaces` | Pixel HQ | The metro line. **Changed:** agent rows with logos, spinner, lights and folding |
| `company-music` | Pixel HQ | MusicBox. **Changed:** Spotify strip |
| `company-usage` | **new** | The sidebar usage section |
| `agent-usage` | Power Tools | The Agent Usage dialog, in Pixel HQ colours |
| `file-explorer`, `file-editor`, `editor-links`, `git-diff` | Power Tools | Files panel, editor, Cmd-click to open, diff. **Changed:** Files can leave the project folder (↑, double-click, ⌂) |
| `project-search`, `go-to-file` | Power Tools | Search panel and Go to File |
| `back-and-forward` | Power Tools | Back / forward history |
| `spotify-mini` | Power Tools | Spotify player, in Pixel HQ colours |
| `browser-pane` (optional, `extras/`) | **new** | Cmd-click a web link → terminal-browser in a pane; falls back to your browser. Installed only with `--with-browser-pane` |
| `automations` | dougcunha/herdr-mods | Automations |
| `keep-awake` | **new** | Stay Awake: keep the Mac running (lid closed on power) while agents work |
| `harness-hub`, `agent-threads` | **new** | Harness HQ, and search over every agent's conversations |
| `pixel-browser` | **new** | terminal-browser in Pixel HQ style: links, POINT, video |
| `dispatch` | **new** | Who's stuck and why, and tasks by voice or text |
| `voice` | **new** | Whisper voice for any CLI agent, with the status pill |

## 🔒 What reaches outside Herdr

| Mod | Runs or reads |
|---|---|
| `company-usage`, `agent-usage` | `node` with Agent Usage's collector. Reads `~/.claude/projects` and `~/.codex/sessions` and keeps totals in `~/.local/state/herdr-usage/`. `agent-usage` may also run `rg` and `docker` |
| `company-music` | `python3` with `ffplay`/`mpv` and `yt-dlp`; its setup guide offers to install them. `osascript` for Spotify: macOS asks once to let Herdr control Spotify |
| `spotify-mini` | `osascript` to control Spotify; downloads cover art from Spotify |
| `automations` | starts the agents you set up (`claude -p`, `codex exec`, or in a tab) and your scripts; keeps its data in `~/.config/herdr-app/data/` |
| `file-explorer`, `file-editor`, `git-diff`, `company-spaces` | `git`, `sh`, `open` |
| `project-search`, `go-to-file` | `rg` (ripgrep) in the project folder |
| `keep-awake` | `/usr/bin/caffeinate`, `pmset -g batt` / `pmset -g assertions`, `ps`, `kill` (only its own caffeinate). Keeps its state in `~/.config/herdr-app/data/keep-awake.json` |
| `browser-pane` (optional) | `terminal-browser` (if installed) in a new pane, for the link you clicked |
| `voice` | the microphone (macOS asks once), `swiftc` once to build its recorder, `whisper-server` / `whisper-cli` on 127.0.0.1, `defaults read` for OpenSuperWhisper's model, `pbcopy`/`pbpaste` (your clipboard is put back), `say` if SPEAK BACK is on. Audio stays on this Mac |
| `dispatch` | `hc read` / `hc keys` on agents' terminals; **EXPLAIN** sends the end of that agent's screen to Claude (`claude -p --model haiku`); **GET WHISPER** runs `brew install whisper-cpp` |

Nothing is sent anywhere by these mods except Spotify Mini's cover-art downloads, MusicBox's streams, and Dispatch's **EXPLAIN** when you press it.

## 🧰 Troubleshooting

| You see | Try |
|---|---|
| Usage says "needs node" | Install Node 18+ and make sure `node` is on your PATH |
| An agent has no logo or light | Only Claude and Codex report status on their own. For Cursor and Rovo, add the hook from `extras/agent-status/` |
| The Spotify strip says "not open" | Open Spotify. Allow Herdr in System Settings → Privacy & Security → Automation |
| A mod fails to load | Run `herdr-app check ~/.config/herdr-app/mods/<mod>` and `herdr-app status` |
| You want the old setup back | Move the folders from `~/.config/herdr-app/backup-pixel-hq-<time>/` back into place |

## 🗑️ Uninstall

Switch to another layout (`ctrl-shift-l`). Then delete `layouts/pixel-hq-plus.*`, `themes/pixel-hq-plus.json` and the mod folders listed above from `~/.config/herdr-app/`. If the installer replaced something of yours, move it back from the backup folder.

## 🖼️ Publish it in the Herdr gallery

This repository already has the gallery's shape: `layouts/`, `mods/`, `keys.json`, `RECIPE.md` and `preview.png`. Push it to a public GitHub repository and add the topic **`herdr-layout`**. It appears at herdr.dev/layouts within the hour.

## 🎨 Design and mod reference

- [`DESIGN.md`](DESIGN.md): the logo, every colour token, type, the pixel geometry, all the pets and how to draw new ones. Start here before restyling anything.
- [`docs/MODS.md`](docs/MODS.md): every mod in detail: where it sits, keys, what it runs, its source and the local patches.

## 🚧 Work in progress

What's still to do (Browser Pane testing, the demo video, fresh screenshots, publishing) is in [`docs/PENDING.md`](docs/PENDING.md).

## 🤝 Contributing upstream

Several changes here could go back to Pixel HQ itself. [`docs/PR-HANDOFF.md`](docs/PR-HANDOFF.md) lists which ones and how to send them.

## 🙏 Credits

Built on [Pixel HQ](https://github.com/bnhan2710/pixel-hq) by bnhan2710 (MIT), [Herdr Power Tools](https://github.com/stefanoginella/herdr-powertools) by Stefano Ginella (Apache-2.0) and [Automations](https://github.com/dougcunha/herdr-mods/tree/main/automations-app) by Douglas Cunha (MIT). See [NOTICE.md](NOTICE.md). Every mod folder keeps its own licence.
