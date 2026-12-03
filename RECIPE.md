# Pixel HQ Plus

Pixel HQ's pixel-art engineering office for Herdr, extended into a full agent workstation: a
sidebar with today's token usage, spaces drawn as stations on a metro line with every agent listed
under its station, and the office where each agent works at a desk; a right panel with a file
explorer, changes and search above Dispatch (every agent that needs you, and why); an editor and a
side-by-side diff in panes; a status bar with Voice, a browser, Harness HQ, Stay Awake, automations
and back/forward; dialogs for Agent Threads, Harness HQ, Agent Usage and a MusicBox that also
drives Spotify. 27 mods, 37 pixel pets.

![Pixel HQ Plus](preview.png)

## What you see

Dark Catppuccin Mocha colours throughout: background `#1e1e2e`, chrome `#181825`, canvas
`#11111b`, surface `#262637`, raised `#313244`, text `#cdd6f4`, dim `#a6adc8`, accent `#89b4fa`,
working `#89b4fa`, needs you `#f38ba8`, done `#a6e3a1`. Labels in JetBrains Mono, bold, upper case.
Pixel blocks have notched corners (2 px). The window has 8 px padding and gaps and no dividers.

Left to right:

- **Sidebar**, 268 px, top to bottom:
  - **Brand** (46 px): the Pixel HQ mark and "ENGINEERING FLOOR".
  - **Usage** (72 px): "USAGE · TODAY" and a ↻ button; one 20 px row each for Claude (`#fab387`)
    and Codex (`#89b4fa`): its logo (14 px), the name, a 64 × 8 px pixel bar (today against the
    busiest of the last 7 days), today's tokens (`73.4M`) and today's dollars (`$18.5`, or
    "no price" for an unpriced model). The tooltip adds 7 days and the last hour.
  - **Spaces** (grows with its rows, 100 to 520 px): "THIS COMPUTER LINE" with a station count;
    a 4 px metro line in the space colour with sleepers; each space a 66 px station card (a pixel
    room with desks, the name, branch, "N aboard" and chips "N typing / needs you / shipped /
    break"). Under a station with agents, one 22 px row per agent: a status lamp (8 px square;
    a spinning loader while working), the program's logo (14 px), the agent's tab name or title in
    11 px bold. A chevron at the station's top right folds its agents. "new station" ends the line.
  - **Office** (the rest): the agents' pets at desks, interns (0.58 of a pet) in front for
    sub-agents, the floor, and a clash warning when two worktrees of one repo change the same file.
  - **Footer** (62 px): Settings and Add machine.
- **Work column**: a 42 px tab bar (tabs, **+**, then FILES and CHANGES buttons), the panes,
  and a 28 px status row.
- **Right panel**, 368 px (280 to 900), hidden until a panel button is pressed. Top half: a
  stack of Files (File Explorer), Changes (Herdr's) and Search. Bottom half (weight 1, at least
  180 px): **Dispatch**, a "DISPATCH" header with an "N NEEDS YOU" count; a "Say or type a task"
  field with a DISPATCH button and a SUB-AGENTS toggle; Voice's switches (ON/OFF, ANSWER STUCK,
  SPEAK BACK, AUTO-SEND, GET WHISPER); **STUCK**, one card per agent that needs you (its pet,
  tab name, program, "NEEDS YOU" and age, the reason read from its screen, its choices as
  numbered buttons, VOICE ANSWERS THIS / DISCONNECT, JUMP and EXPLAIN); **DISPATCHED**, the tasks
  sent from here with their state.
- **Status row**: "PIXEL HQ", the machine, branch, team count, typing and needs-you pills on the
  left; MUSICBOX, ⌘P SWITCHER, HOTKEYS, ⌘⇧P COMMANDS; then VOICE with its engine (150 px), WEB
  with a browser count (72 px), HQ with "on the floor / installed" (96 px), the ☕ AWAKE pill
  (112 px), "automations" (120 px) and the back / forward arrows (76 px).
- **Dialogs**: Harness HQ (a grid of 37 harness cards, each its pet, maker, role, READY or NOT
  INSTALLED, and JUMP / NEW TAB / SPLIT / COPY INSTALL / DOCS; filters ALL / INSTALLED / ON THE
  FLOOR); Agent Threads (a search field, harness chips, a result list and a rendered preview);
  Stay Awake (duration choices, Lid closed, Screen on, what macOS really holds); Agent Usage;
  Automations; MusicBox; Spotify Mini.
- **Panes**: File Editor, Git Diff, and Pixel Browser (terminal-browser with a Pixel HQ toolbar:
  ◀ ▶ ⟳, the address, POINT, REC, ↗). There is no update pill and no CHANGELOG button.

## How it behaves

- **Working**: blue; an agent row shows a spinner, the station a moving train, the pet types.
- **Blocked** (needs you): red; lamps pulse every 700 ms, the station glows.
- **Done**: green lamp, a "shipped" chip. **Idle**: grey lamp, logo at 55% opacity.
- A click on an agent row focuses that agent; on a station, shows the space; right click opens the
  space menu; drag reorders. The station chevron folds its agents (kept in localStorage
  `pixel-hq.spaces.shut`).
- A click on the usage section opens the Agent Usage dialog (1040 × 82%); cmd-shift-u too. The
  section runs `agent-usage/collect.mjs` at start and every 5 minutes.
- FILES: a click on a file opens it in the File Editor pane beside the terminal; Open Diff on a
  changed file opens Git Diff. Cmd-click a path in a terminal opens it in the editor; Cmd-click a web link opens it in
  the system browser, or, with the optional Browser Pane (`--with-browser-pane`), in terminal-browser in a pane beside it.
- ctrl-shift-m opens the MusicBox. Its Spotify strip polls the Spotify app every 2 s while open;
  ◀◀ / ▶ / ▶▶ drive it, MORE opens Spotify Mini (ctrl-cmd-m).
- The automations item runs automations and opens their dialog.
- **Dispatch** reads every agent's screen (`hc read`) and lists the ones that need you with the
  reason ("Wants your OK: …", "Hit a limit: 429…", "Asked you: …"). A choice button presses the
  matching keys (`hc keys`); EXPLAIN asks Claude Haiku for one sentence, only when pressed. An
  agent whose screen hasn't changed for 4 minutes while it says it works shows as STALLED. A task
  typed or said ("in a codex session, add tests") opens a tab in the focused space and folder,
  starts that harness with Herdr's launcher and types the task in.
- **Voice** (cmd-shift-j, or the VOICE pill) records until you stop talking, transcribes with
  whisper.cpp's `whisper-server` on 127.0.0.1 using OpenSuperWhisper's model (Apple speech if
  whisper.cpp is missing), then: answers the connected stuck agent on clear words only ("yes",
  "two", "no, use pnpm"), answers "what's going on?", sends "in a codex session, …" to Dispatch
  after a 4-second countdown, or types anything else into the focused terminal ("send it"
  presses Enter). OFF stops the mic and unloads the model.
- **Harness HQ** (cmd-shift-h, or the HQ pill) asks the shell agents start in which harnesses
  are installed, and counts the running ones; pets animate when their harness is on the floor.
- **Agent Threads** (cmd-shift-k) searches a local FTS5 index of every harness's history
  (Claude Code, Codex, Antigravity, Kiro, Cursor, Hermes, OpenCode, Pi, Gemini CLI, Copilot CLI,
  Ollama); Enter resumes the thread in a new tab with the harness's own resume command.
- **Pixel Browser**: cmd-click a web link opens it in terminal-browser in a pane beside the one
  clicked (a new tab of it if one is open); POINT sends the clicked element's context to the
  agent. The WEB pill opens one.
- **Stay Awake** runs `/usr/bin/caffeinate`: while agents work (stops 3 minutes after the last
  finishes, 12 h at most), 1, 3 or 8 h, or forever; Lid closed keeps the Mac running on power;
  it stops itself on battery at 10 %.
- The Files header has ↑ (parent folder) and, once moved, ⌂ (back to the terminal's folder); a
  double-click on a folder goes into it. cmd-shift-f opens Search in the panel, cmd-o Go to File.

## Built from

- `layouts/pixel-hq-plus.json`, root `theme: "pixel-hq-plus"` (`themes/pixel-hq-plus.json`),
  `toast: "company-toast"`, `link_handlers: ["editor-links", "pixel-browser"]` (plus
  `"browser-pane"` when installed with `--with-browser-pane`).
- Node tree: `root` row → `sidebar` column [`brand` company-brand, `usage-side` company-usage,
  `sidebar-lists` column [`spaces` company-spaces, `agents` company-agents], `sidebar-footer`
  company-brand, `search-keys` project-search (0 px, props `{keys: true, show: …}`)] → `work` column [`tabs` company-tabs, `work-body` row [`main`, `panel` column
  [`panel-body` stack: `files` file-explorer, `changes` changes, `search` project-search], `dispatch` dispatch
  (weight 1, min 180)]], `status-row` row [`status` company-status, `voice-status` voice (150 px,
  props `{part: "status"}`), `web-status` pixel-browser (72 px, `{part: "status"}`),
  `harness-status` harness-hub (96 px, `{part: "status"}`), `keep-awake-status` keep-awake (112 px, props
  `{part: "status"}`), `automations-status` automations (props
  `{part: "status"}`), `back-forward` back-and-forward]].
- Dialogs: company-music, spotify-mini, agent-usage, automations, keep-awake (Stay Awake),
  harness-hub, agent-threads. Panes: file-editor, git-diff, pixel-browser.
- Keys (`keys.json`, merged): cmd-shift-h `mod.open:harness-hub`, cmd-shift-k
  `mod.open:agent-threads`, cmd-shift-j `voice.talk`, plus the editor, search and music keys.
- Programs run: `node` (usage), `git`, `sh`, `open`, `osascript` (Spotify), `python3` with
  `ffplay`/`mpv` and `yt-dlp` (MusicBox), `claude`/`codex` (automations), `hc` (read / keys / send for Dispatch and Voice),
  `caffeinate`/`pmset` (Stay Awake), `python3` (Agent Threads' `search.py`), `swiftc` once and
  `whisper-server` (Voice), `claude -p --model haiku` (EXPLAIN only), `terminal-browser`.
- Art: Pixel HQ's pets and rooms (`company-agents/duck.js`, with Cursor `cube` and Rovo `rovo`
  species added, and 28 more species in `species-plus.js` drawn from each harness's logo),
  program logos in `company-spaces/logos/`, rendered pets in `pets/*.svg`.

## Watch out

- Pixel HQ's self-updater is switched off (`company-agents/updater.js`): an update would overwrite
  this package's changes. So are its installers that edit other tools' settings (`setup*` in
  `company-agents/main.js`).
- The usage section needs Node 18+; Claude's weekly-limit reading in Agent Usage needs Claude
  Code's status line cache, token history works without it.
- Cursor and Rovo report status only through the hook in `extras/agent-status/`.
- The Spotify strip, Voice's recorder and Stay Awake are macOS only.
- Voice never presses an approval on unclear words; Dispatch's EXPLAIN is the only part that
  sends screen text off the machine, and only when pressed.
- Pixel Browser needs terminal-browser installed; without it, links go to the system browser.

## Done when

- `herdr-app check` passes for each folder in `mods/`, and `herdr-app status` shows no mod errors
  with the layout on screen.
- The sidebar shows "USAGE · TODAY" with a Claude and a Codex row within a few seconds.
- A space with a running agent shows that agent's row under its station, with its logo; the
  chevron folds and unfolds it.
- FILES → a click on a file opens File Editor; Open Diff on a changed file opens Git Diff.
- ctrl-shift-m opens the MusicBox with a SPOTIFY strip.
- The status row has no CHANGELOG button and no update pill, and shows VOICE, WEB, HQ and AWAKE.
- An agent waiting on a prompt appears under STUCK in Dispatch with its choices as buttons, and
  pressing one answers it.
- cmd-shift-h opens Harness HQ with the installed harnesses marked READY; cmd-shift-k opens Agent
  Threads and Enter on a result resumes it in a new tab.
