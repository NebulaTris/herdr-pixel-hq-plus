# The mods, in detail

Pixel HQ Plus is 24 mods in `mods/`, one optional mod in `extras/browser-pane/`, and two agent extras
in `extras/`. For each one, this page says where it sits, how to use it, its keys, what it runs
outside Herdr, where it came from, and what was changed locally. For colours and drawing rules, see
[`DESIGN.md`](../DESIGN.md).

Legend: **★ new** (written for this package) · **✎ changed** (someone else's mod, with local patches)
· **= as shipped** (copied unchanged).

| # | Mod | Kind | Source | Status |
|---|---|---|---|---|
| 1 | [company-brand](#company-brand) | sidebar block | Pixel HQ | = |
| 2 | [company-usage](#company-usage) | sidebar block | this package | ★ |
| 3 | [company-spaces](#company-spaces) | sidebar block | Pixel HQ | ✎ |
| 4 | [company-agents](#company-agents) | sidebar block | Pixel HQ | ✎ |
| 5 | [company-tabs](#company-tabs) | tab bar | Pixel HQ | ✎ |
| 6 | [company-pane](#company-pane) | pane headers | Pixel HQ | = |
| 7 | [company-status](#company-status) | status row | Pixel HQ | ✎ |
| 8 | [company-toast](#company-toast) | notifications | Pixel HQ | = |
| 9 | [company-switcher](#company-switcher) | dialog | Pixel HQ | = |
| 10 | [company-hotkeys](#company-hotkeys) | dialog | Pixel HQ | = |
| 11 | [company-music](#company-music) | dialog | Pixel HQ | ✎ |
| 12 | [file-explorer](#file-explorer) | panel | Power Tools | ✎ |
| 13 | [project-search](#project-search) | panel | Power Tools | = |
| 14 | [go-to-file](#go-to-file) | popup | Power Tools | = |
| 15 | [file-editor](#file-editor) | pane | Power Tools | ✎ |
| 16 | [editor-links](#editor-links) | link handler | Power Tools | = |
| 17 | [git-diff](#git-diff) | pane | Power Tools | ✎ |
| 18 | [agent-usage](#agent-usage) | dialog | Power Tools | ✎ |
| 19 | [spotify-mini](#spotify-mini) | dialog | Power Tools | ✎ |
| 20 | [back-and-forward](#back-and-forward) | status block | Power Tools | = |
| 21 | [automations](#automations) | status block + dialog | dougcunha/herdr-mods | = |
| 22 | [keep-awake](#keep-awake) | status block + dialog | this package | ★ |
| + | [browser-pane](#browser-pane-optional) | link handler | this package | ★ optional |
| + | [herdr-core skill](#herdr-core-skill-extras) and [agent status hook](#agent-status-hook-extras) | agent extras | this package | ★ optional |

**Not in this repo, on purpose: Herdr's own mods.** Pixel HQ Plus also uses two mods that come with
Herdr App: `changes` (the CHANGES panel) and `workspace-chrome` (its `spinner.svg`, the ring spinner on
working agents). Herdr writes its built-in mods into `~/.config/herdr-app/mods/` on its first start and
puts them back on every start, so every user already has them. A copy here would go stale with Herdr's
updates, and Herdr moves edited built-ins aside as `<name>-edited`. The installer only checks they're
there, and asks you to start Herdr once if they aren't.

Your own Herdr folder may hold more mods than this repo. That's expected:

| Mods in `~/.config/herdr-app/mods/` | What they are | Needed by Pixel HQ Plus? |
|---|---|---|
| `changes`, `workspace-chrome` | Herdr built-ins | **yes**: comes with Herdr |
| `files`, `spaces`, `agents`, `tabs`, `pane`, `toast`, `menu`, `new-menu`, `picker`, `prompt`, `confirm`, `help`, `peek`, `machine-add`, `worktree`, `workspace-status`, `terminals-bar`, `terminals-pane` | Herdr built-ins for its own layouts (`main`, `terminals`) | no |
| `win98` | Herdr's "Herdr 98" example layout | no |
| `t3-*` and anything else | clones or mods from other layouts you added | no |

So a fresh install is: install Herdr App, start it once, run `./install.sh`.

Removed along the way, and not included: Agent Trail (map tab), Spaces Tree (right-panel tree),
CodeyPacker's Spotify, and Pixel HQ's self-updater, update pill and changelog button.

---

## Sidebar

### company-brand

The top block (46 px): the corgi logo at 34 px, **PIXEL HQ**, and **ENGINEERING FLOOR**, plus
icon buttons (search, keyboard, settings, sidebar toggle). The same mod draws the footer (62 px,
props `{footer: true}`): Settings and Add machine.
*Source:* Pixel HQ (MIT), based on Herdr's `workspace-chrome`.

### company-usage

★ **Today's tokens and cost, always visible.** A 72 px block under the brand.

- **Shows:** the header `USAGE · TODAY` with a ↻ button (it spins while refreshing). Below it, one
  row each for Claude (peach) and Codex (blue): the program logo, its name, and a 64 × 8 px pixel
  bar (today against the busiest of the last 7 days). Then today's tokens (input + output + cache
  read + cache write, e.g. `91.7M`) and today's cost (`$23.4`, `no price` for unpriced models, or `—`).
- **Tooltip:** the last 7 days and the last hour.
- **Click:** opens the Agent Usage dialog (`cmd-shift-u`).
- **How:** at start and every 5 minutes, it runs `node <app home>/mods/agent-usage/collect.mjs`
  (about 1.5 s). The collector reads `~/.claude/projects` and `~/.codex/sessions` and keeps totals in
  `~/.local/state/herdr-usage/`. `sum()` adds the rows up into day, week and hour per program.
- **Needs:** Node 18+ and the `agent-usage` mod (for its collector).
- **Files:** `mod.json` (`place: none`), `main.js`. Logos are borrowed from `company-spaces/logos/`.

### company-spaces

✎ **The metro line.** Every machine is a line (`THIS COMPUTER LINE`, `4 stations`), and every space
is a station on it: a 66 px card with a pixel room, the name, `branch · N aboard`, and chips (`N typing`,
`needs you`, `shipped`, `break`). A train waits at a stop where someone types. The line ends in
`new station`. Right-click a station for the space menu, or drag to reorder.

**Local patch 9: agents on the line.**
- Under each station with agents, there's one 22 px row per agent: a rail stub, then a status lamp.
  The lamp is blue `working` (replaced by Herdr's spinner, `.spin(900)`), pink `needs you`
  (pulsing every 700 ms), green `done` or grey `idle`.
- Then the program logo (`logos/{claude,codex,cursor,rovo}.png`, matched on the app name) and the
  agent's tab name or title. Click a row to focus that agent.
- A chevron at the station's top right folds its rows. Folds are saved in localStorage
  `pixel-hq.spaces.shut`.
- The block's height counts the rows (22 px each, up to 520 px).

*Source:* Pixel HQ (MIT), from Herdr's `spaces`. *Backup of the original:*
`backup-20261203-mods/company-spaces.main.js`.

### company-agents

✎ **The office.** A night office that follows your clock, with windows (one building per space),
a clock, a water cooler, a rack and a plant. Every agent is a pixel pet at its own desk with a
MacBook. You can drag desks on a grid, click a pet to focus it, and use **Find staff** to filter
by name, role, status or space. When two worktrees of one repo change the same file, it shows a
clash warning. A bell and a list gather the agents that need you, and there's a ✓ to settle
shipped staff. The pets themselves are in `duck.js` (see DESIGN.md §8).

Local patches:
- **Cursor, Rovo and Cerebras pets** (`duck.js`, `// local:` lines): the `cube`, `rovo` and `wafer`
  species and their job titles.
- **Patch 3, bigger interns:** height `PET*0.38` → `PET*0.58`, step `0.62` → `0.72`.
- **No settings edits:** `setupOpenCode`, `setupOpenCodeHp`, `setupClaude`, `setupAntigravity`,
  `setupCodex` and `setupHermes` start with `return;`. The mod doesn't write to `~/.claude/settings.json`,
  `~/.codex/`, OpenCode plugins, `~/.gemini` or `~/.hermes`. The HP/SP bars therefore stay empty.
- **No self-update** (`updater.js`): the check and the run return at once, because an update would
  overwrite all of the above.

*Source:* Pixel HQ (MIT), from Pond Agents (MIT).

## Work column

### company-tabs

✎ The 42 px tab bar. It has pixel tabs (a spinner on a working agent's tab; a ✓ or `!` on finished
or blocked ones), a **+** button, and the **FILES** and **CHANGES** panel buttons, with an accent
underline on the open one. Scroll over the bar to switch tabs, or drag a tab to move it.
*Local:* the Agent Trail `MAP` and Spaces Tree `TREE` buttons were added and later removed; the
current file only differs in the panel list. *Backup:* `company-tabs.before-tree-removal.js`.

### company-pane

A desk nameplate on each pane header: the pet, its job title and a status chip. Click the name or
the title to rename it (saved in `pixel-hq-names.json`).

### file-explorer

✎ **The Files panel** (`FILES`, in the right panel). It's a lazy tree of the focused terminal's
folder, with file-type icons, ignored files faded, and dots on folders with changes.
- **Click** a file to open it in File Editor beside the terminal.
- **Right-click** for Open Diff, external apps, rename, duplicate, Trash, or new file / folder.
- **Drag** to move a file, or onto a terminal to paste its path. You can also drop files from Finder.
- `cmd-z` undoes the last move, rename or Trash.
- The lens in the header opens Search.

**Local patch 10, browse beyond the project:**
- **↑** goes to the parent folder.
- **Double-click** a folder to go into it.
- **⌂** (only while you've moved) goes back to the terminal's folder.

This is kept per tab, in memory. A `cd` in the terminal resets it. The header shows the folder's
name, with the full path on hover. *Backup:* `file-explorer.before-browse.js`.
*Source:* Power Tools (Apache-2.0), from Herdr's `files`.

### project-search

**The Search panel** (right panel, child `search`), opened with `cmd-shift-f` or the lens in the
Files header.

- **Search:** every saved file of the project, with match case, whole word and regex, plus include
  and exclude globs. It can also search ignored files.
- **Results:** grouped by file. Click one to open it in File Editor at the line. `f4` / `shift-f4`
  step through matches, and `alt-up` / `alt-down` step through search history.
- **Replace:** only in the listed matches. A file is skipped if it changed since the search, is over
  1 MB, or isn't UTF-8 text. Limits: 2,000 matches, and 500 matching lines a file.
- **Layout:** a second, invisible copy sits in a 0 px `search-keys` block at the bottom of the
  sidebar, so its shortcut works when the panel is closed.
- **Runs:** `rg` (ripgrep) in the project.

*Source:* Power Tools.

### go-to-file

**Quick open** (`cmd-o`): a popup at the top (640 px wide). Type part of a file name, use ↑ / ↓,
then Enter to open the file in File Editor. `name:12` goes to line 12. It includes dotfiles, honours
git ignore rules, and lists recent files first (`go-to-file.recent`). With more than 20,000 paths,
it asks the project's machine to filter.
*Runs:* `rg --files`. *Source:* Power Tools.

### file-editor

✎ **The editor pane.** It opens beside the terminal from Files, Search, Go to File, Git Diff, or a
Cmd-clicked path. Edit, save (`cmd-s`), find (`cmd-f`), go to line, wrap, and a Markdown preview
(`cmd-shift-v`).
*Local patch 8:* the font is JetBrains Mono. *Source:* Power Tools.
*API:* `setShared("file-editor.open", {tab, path, on, at, select})`, then focus the tab's editor pane
or split one in to the right.

### editor-links

Cmd-click (Ctrl-click) a file path in a terminal, such as `src/app.ts:42:7`, `src/app.ts(42,7)` or
`src/app.ts#L5-L12`. It opens in the editor at that line. Archives, binaries, folders and missing
files pass to the next handler, then to Herdr's own opener. It's listed in the layout's
`link_handlers`. *Source:* Power Tools.

### git-diff

✎ **The diff pane.** Open it from Files (Open Diff on a changed file) or from Changes.

- **Views:** side by side or unified (`S`), with changed words highlighted.
- **Keys:** `J` / `K` move between files, `V` marks a file viewed.
- **Staging:** you can stage a single hunk.
- **Compares:** the working tree, commits, or stashes.

*Local patch 8:* JetBrains Mono. *Source:* Power Tools.

### company-status

✎ **The 28 px status row**, left part. It shows `PIXEL HQ`, the machine, the branch, the team
count, and the typing / needs-you / on-break pills. Then the buttons: `MUSICBOX`, `⌘P SWITCHER`,
`HOTKEYS` and `⌘⇧P COMMANDS`. Right-click MUSICBOX to hide it.
*Local:* the update pill is hidden (`.when(false && …)`) and the **CHANGELOG** chip is removed.
*Backup:* `company-status.main.js`.

### automations

**Agents on a trigger.** There's a 120 px status item (`automations`), and a dialog opened from it.

- **What one is:** an agent (Claude or Codex) with a prompt and a folder, run headless or in a tab.
- **Triggers:** on a schedule (daily, every N minutes, weekdays, cron), from a button, when an agent
  finishes or gets stuck, when files matching a glob change, or on a new commit or branch.
- **Options:** a check script that can skip a run, pre- and post-scripts, what to do on overlap
  (skip, queue, parallel), timeouts, notifications, and whether a result file is required.
- **Storage:** definitions in `data/automations.json`, history in `data/automation-runs.json`, and
  each run's files in `data/automation-runs/<run>/`.

*Runs:* `claude -p`, `codex exec`, or the agent in a tab, plus your scripts.
*Source:* dougcunha/herdr-mods (MIT), unchanged.

### back-and-forward

The 76 px ◀ ▶ arrows at the end of the status row. They go back to the tab and pane you were just
in (`cmd-shift-←` / `cmd-shift-→`). *Source:* Power Tools.

### harness-hub

★ **Harness HQ**: every coding-agent harness Herdr knows, at its desk.

- **Status row** (96 px, props `{part: "status"}`): a three-heads glyph, `HQ` and `on the floor/installed`,
  blue while one types, pink (and a pulsing lamp) while one needs you. Click it for the dialog. It
  re-asks `knownAgents()` every 2 min and shares the answer (`harness-hub.known`).
- **Dialog** (1072 × 720, Pixel HQ box, `cmd-shift-h` or palette **Harness HQ…**): a 4-column grid of
  246 × 158 cards, sorted needs-you, typing, on the floor, installed, then roster order. Each card: the
  pet (62 px, animated by the most urgent status, still and dimmed when not installed), program logo,
  name, role, maker, status lamps, `$ <run>`, and buttons: JUMP (`agent.focus`), NEW TAB (`tab.new`
  with the program's `run`), SPLIT (`pane.split right`), COPY INSTALL (clipboard only), DOCS (`open`).
  Filters ALL / INSTALLED / ON THE FLOOR and a search box. MORE: sessions, thread-search,
  agent-usage, automations.
- Files: `main.js`, `harnesses.js` (maker, docs, install command per species), copies of `duck.js` and
  `species-plus.js`, `logos/` for the harnesses Herdr's table doesn't have (LobeHub Icons, MIT; see
  `NOTICE`). The installer's `programs.json` adds those harnesses (Qwen Code, Cline, Kilo Code, Junie,
  OpenHands, CodeBuddy, Trae, Aider, Droid, Cerebras) so Herdr names them, shows their logos and can
  start them.
- Runs only what you click. *Source:* new in Pixel HQ Plus.

### agent-threads

★ **Agent Threads**: Spotlight-style search over every harness's local conversations (1120 × 74 % dialog,
`cmd-shift-k`, palette). Search line with a pixel lens, harness chips (Herdr's icons, counts), THIS PROJECT
and 2 WEEKS toggles, a 400 px list (still pet, title, date, snippet, harness · project · who said it),
a preview (pet, title, folder, matching messages as markdown), and RESUME IN NEW TAB / OPEN IN <APP>.

- `search.py sync|search|detail|harnesses`: one adapter per harness (Claude `projects/*/*.jsonl`; Codex
  `state_*.sqlite` + rollouts; Antigravity `~/.gemini/antigravity*/brain/*/…/transcript*.jsonl`, folder from
  the "Active Document"; Kiro `~/.kiro/sessions/**` and `kiro-cli/data.sqlite3` (`conversations_v2`,
  `conversations`); Cursor `~/.cursor/chats/*/*/store.db` (hex meta, JSON blobs) and
  `projects/*/agent-transcripts`; Hermes `state.db`; OpenCode `opencode.db` and legacy `storage/`;
  Pi/omp/omo `sessions/*/*.jsonl`; Gemini `tmp/*/chats`; Copilot `session-state`; Ollama `history`).
  Locked databases are read from a private copy. User and assistant text only; tool output, injected
  instructions and slash commands are left out.
- Index: `data/agent-threads/threads.sqlite` (0600), refreshed in 4 s batches, newest first.
- *Source:* new in Pixel HQ Plus; design after vaibhav0806/herdr-codex-search (see `NOTICE`).

### keep-awake

★ **Stay Awake**, an Amphetamine-style keep-awake. You tell it (or an agent) before you leave, close
the lid, and the Mac and its agents keep running.

- **Status row** (112 px, props `{part: "status"}`): an 8×8 pixel mug and `AWAKE OFF`, or, when on,
  steam and `AWAKE 2:14` / `AWAKE AGENTS` / `AWAKE ON` in peach. Click it for the dialog. This copy
  does the work: every 20 s it checks the clock, the agents, the battery and that its caffeinate is
  alive, and it takes requests.
- **Dialog** (470 × 486, Pixel HQ box):
  - a status card: what's on, time left or agents working, who started it, the caffeinate pid, and
    **MACOS HOLDS** ✓ no idle sleep / ✓ no system sleep (lid) / screen on, read from
    `pmset -g assertions`;
  - **HOW LONG:** WHILE AGENTS WORK, 1 H, 3 H, 8 H, UNTIL I STOP;
  - **OPTIONS:** Lid closed (default on), Screen on;
  - the power line: green `ON POWER`, or red `ON BATTERY` with "macOS sleeps on lid close on
    battery. Plug in first.";
  - START / STOP / RESTART WITH THESE.
- **Modes and when they stop:**

  | Mode | caffeinate | Stops |
  |---|---|---|
  | while agents work | `-i -s -w <core> -t 43200` | 3 min after no agent is `working`; at most 12 h |
  | 1 h / 3 h / 8 h | `-i -s -w <core> -t <secs>` | by itself at the end |
  | until I stop | `-i -s -w <core>` | when you stop it, or Herdr's core quits |

  `-s` goes only with Lid closed, `-d` only with Screen on. Every mode stops on battery at 10 %, and
  shows a notification when it ends.
- **Safety:** `-w` ties it to the herdr-core daemon (agents run there, so it outlives the window but
  not the agents). It only stops its own caffeinate: the pid it started, checked with `ps` to be
  `/usr/bin/caffeinate`. Claude Code's own `caffeinate -i -t 300` is left alone. If something else
  kills it, the pill notices within 20 s.
- **Agents:**
  - `mods/keep-awake/awake.sh agents | 1h | 3h | 8h | forever | off | status [--no-lid] [--display] [--by name]`
    leaves `data/keep-awake.request.json`, waits for the pill to act, and prints the state and what
    macOS holds;
  - `herdr-app do keep-awake.agents` (`.h1`, `.h3`, `.h8`, `.forever`, `.off`, `.toggle`, `.open`);
  - both need the pixel-hq-plus layout showing (the pill takes the request).
- **Limits:** on battery, closing the lid sleeps the Mac anyway; only `sudo pmset disablesleep 1`
  changes that, and this mod doesn't do it (see `docs/PENDING.md`). Inside Claude Code's sandbox, an
  agent can read `status` but can't switch it on (it can't write Herdr's files or reach its socket).
- **Files:** `core.js` (logic, no Herdr imports), `main.js` (view), `awake.sh`, `lid-test.sh` (a real
  lid test with a heartbeat log), `test.mjs` (`node mods/keep-awake/test.mjs`, 29 checks).
- **Colours:** peach `#fab387` is its accent (coffee), cream `#f5e0dc` the mug; the status colours
  keep their meaning (green power, red battery warning).

## Dialogs

### company-music

✎ **Pixel MusicBox** (`ctrl-shift-m`, the MUSICBOX button, or the boombox in the office).

- **Plays:** streams of SomaFM, Nightwave Plaza and DEF CON Radio, any YouTube, SoundCloud or direct
  stream URL, and song search. Audio only, through `ffplay` or `mpv`, with `yt-dlp` for links.
- **Local patch 7, Spotify inside:** a SPOTIFY strip under the header shows the track and artist,
  with ◀◀, ▶ / ❚❚ (green) and ▶▶. **MORE** opens Spotify Mini. It polls `osascript` every 2 s only
  while the box is open, and never launches Spotify. macOS asks once to let Herdr control Spotify.

*Backup:* `company-music.main.js`.

### spotify-mini

✎ The full Spotify player (`ctrl-cmd-m`, or MORE): cover art, the track, a progress bar,
transport, like, volume, pinned playlists, Spotify search and My Playlists.
*Local patch 6:* the player palette is Pixel HQ's (progress `#89b4fa`). *Runs:* `osascript`, and it
downloads cover art from Spotify. *Source:* Power Tools.

### agent-usage

✎ The full usage dialog (`cmd-shift-u`, or a click on the sidebar usage), 1040 px × 82%. It shows
tokens and cost by day, project and session, limits and pace. *Local:* Pixel HQ palette and mono,
and a bigger overlay. *Runs:* `node` (collector), and optionally `rg` and `docker`.
**Privacy:** it shows project names and session titles, so don't screenshot it for anything public.

### company-switcher

The floor switcher (`ctrl-p` / `cmd-p`): type to search spaces, use the arrows or `1`–`9`, or hold
`ctrl` and press `p` again to cycle.

### company-hotkeys

A read-only cheat sheet of floor, pane and layout shortcuts (the HOTKEYS button).

### company-toast

Every notification (Herdr's and `notify()`), as a pixel box with an icon tile. Set by the layout's
`toast`.

---

## Optional extras

### browser-pane (optional)

★ `extras/browser-pane/`. Install it with `./install.sh --with-browser-pane`.

- **What it does:** Cmd-click a web link in a terminal (a dev server, a PR, a preview deploy) and it
  opens in [terminal-browser](https://terminal-browser.com), a real browser drawn in a pane beside
  the one you clicked. There's one browser pane per tab; the next link replaces it.
- **Fallbacks:** sign-in pages (Google, Microsoft, GitHub login, Atlassian ID, Okta) go to your
  normal browser. So does everything when terminal-browser is missing or can't start, and after a
  failed start it waits 24 h before trying again (localStorage `browser-pane.tool.<machine>`).
- **How:** `mod.json` declares a URL link rule (`^https?://`). `link.js` finds `terminal-browser`
  (on PATH or `~/.local/bin`), checks `--version`, then calls `pane.split` with
  `argv: [terminal-browser, "open", url]`.
- **Status:** written and passes `herdr-app check`, but untested live. It isn't installed on the
  machine it was built on, because a device policy blocks terminal-browser there. See
  `docs/PENDING.md` §1.

### herdr-core skill (extras)

`extras/herdr-core-skill/`, installed with `--with-agents` into `~/.agents/skills/herdr-core`, with a
link in `~/.claude/skills`.

- **What it does:** it tells Claude, Codex or Cursor how to start sub-agents in visible panes.
  `scripts/spawn-pane.sh <claude|codex|cursor|rovo|rovodev> "<task>" [--name] [--cwd] [--worktree B] [--place tab] [--child]`
  runs `hc run --bg --outlive-parent`, then gives the agent a pane: the first beside you, later ones
  stacked below. `--worktree` gives it its own git worktree.
- **Rovo:** `rovo` starts bare, and the task is sent with `hc send` once it reports idle.

### agent status hook (extras)

`extras/agent-status/`. It lets Cursor and Rovo report working, needs-you and done (OSC 7501) the
way Claude does on its own.

- **Files:** `herdr-app-status.sh <state> <app>` (copied to `~/.cursor/hooks/` with `--with-agents`),
  `cursor-hooks.example.json` and `rovo-event-hooks.example.yaml`.
- **Setup:** copy the hook lines from the examples into your own configs yourself. The installer
  never edits `~/.cursor/hooks.json` or `~/.rovo/config.yml`.

---

## Keys added

| Key | Command | From |
|---|---|---|
| `ctrl-shift-m` | MusicBox | company-music |
| `ctrl-cmd-m` | Spotify Mini | spotify-mini |
| `cmd-shift-u` | Agent Usage | agent-usage |
| `cmd-shift-f` · `f4` · `shift-f4` | Search · next · previous | project-search |
| `cmd-o` | Go to File | go-to-file |
| `cmd-shift-←` / `cmd-shift-→` | back / forward | back-and-forward |
| `cmd-z` (in Files) | undo a move, rename or Trash | file-explorer |
| `cmd-s` · `cmd-f` · `cmd-shift-v` (in the editor) | save · find · preview | file-editor |
| `ctrl-p` / `cmd-p` | floor switcher | company-switcher |
| (palette) `Stay Awake…` | Stay Awake dialog and modes | keep-awake |
| `cmd-shift-h` · (palette) `Harness HQ…` | Harness HQ | harness-hub |
| `cmd-shift-k` | Agent Threads | agent-threads |
| `cmd-shift-r` | Past sessions (companion mod) | sessions |

The installer merges these into `keys.json`. A key you already use stays yours, and the installer
prints it.

## Where things live

| Path | What |
|---|---|
| `layouts/pixel-hq-plus.json` / `.svg` | the layout and its picture in Settings |
| `themes/pixel-hq-plus.json` | the terminal theme |
| `mods/<mod>/` | the 24 mods, each with its own LICENSE |
| `extras/` | browser-pane, the herdr-core skill, the agent status hook |
| `keys.json`, `programs.json` | shortcuts and program tiles (Rovo, Rovo Dev, Cursor), merged on install |
| `pets/*.svg` | the pets, rendered from `duck.js` |
| `docs/design/` | the palette, team and box-anatomy images for DESIGN.md |
| `docs/screenshots/`, `docs/video-kit/` | README screenshots; video brief and clean assets |
| `docs/PENDING.md`, `docs/PR-HANDOFF.md` | what's left, and the upstream PR plan |
| `install.sh` | the installer (`--dry-run`, `--with-agents`, `--with-browser-pane`) |
