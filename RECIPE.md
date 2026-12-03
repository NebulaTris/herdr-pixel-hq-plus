# Pixel HQ Plus

Pixel HQ's pixel-art engineering office for Herdr, extended into a full agent workstation: a
sidebar with today's token usage, spaces drawn as stations on a metro line with every agent listed
under its station, and the office where each agent works at a desk; a right panel with a file
explorer and changes; an editor and a side-by-side diff in panes; a status bar with
automations and back/forward; and a MusicBox that also drives Spotify.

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
- **Right panel**, 368 px, hidden until a panel button is pressed: Files (File Explorer)
  and Changes (Herdr's).
- **Status row**: "PIXEL HQ", the machine, branch, team count, typing and needs-you pills on the
  left; MUSICBOX, ⌘P SWITCHER, HOTKEYS, ⌘⇧P COMMANDS; then "automations" (120 px) and the
  back / forward arrows (76 px). There is no update pill and no CHANGELOG button.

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
- The Files header has ↑ (parent folder) and, once moved, ⌂ (back to the terminal's folder); a
  double-click on a folder goes into it. cmd-shift-f opens Search in the panel, cmd-o Go to File.

## Built from

- `layouts/pixel-hq-plus.json`, root `theme: "pixel-hq-plus"` (`themes/pixel-hq-plus.json`),
  `toast: "company-toast"`, `link_handlers: ["editor-links"]` (plus `"browser-pane"` when installed with `--with-browser-pane`).
- Node tree: `root` row → `sidebar` column [`brand` company-brand, `usage-side` company-usage,
  `sidebar-lists` column [`spaces` company-spaces, `agents` company-agents], `sidebar-footer`
  company-brand, `search-keys` project-search (0 px, props `{keys: true, show: …}`)] → `work` column [`tabs` company-tabs, `work-body` row [`main`, `panel` column
  [`panel-body` stack: `files` file-explorer, `changes` changes, `search` project-search]],
  `status-row` row [`status` company-status, `keep-awake-status` keep-awake (112 px, props
  `{part: "status"}`), `automations-status` automations (props
  `{part: "status"}`), `back-forward` back-and-forward]].
- Dialogs: company-music, spotify-mini, agent-usage, automations, keep-awake (Stay Awake). Panes: file-editor, git-diff.
- Programs run: `node` (usage), `git`, `sh`, `open`, `osascript` (Spotify), `python3` with
  `ffplay`/`mpv` and `yt-dlp` (MusicBox), `claude`/`codex` (automations), `hc`, `caffeinate`/`pmset` (Stay Awake).
- Art: Pixel HQ's pets and rooms (`company-agents/duck.js`, with Cursor `cube` and Rovo `rovo`
  species added), program logos in `company-spaces/logos/`.

## Watch out

- Pixel HQ's self-updater is switched off (`company-agents/updater.js`): an update would overwrite
  this package's changes. So are its installers that edit other tools' settings (`setup*` in
  `company-agents/main.js`).
- The usage section needs Node 18+; Claude's weekly-limit reading in Agent Usage needs Claude
  Code's status line cache, token history works without it.
- Cursor and Rovo report status only through the hook in `extras/agent-status/`.
- The Spotify strip is macOS only.

## Done when

- `herdr-app check` passes for each folder in `mods/`, and `herdr-app status` shows no mod errors
  with the layout on screen.
- The sidebar shows "USAGE · TODAY" with a Claude and a Codex row within a few seconds.
- A space with a running agent shows that agent's row under its station, with its logo; the
  chevron folds and unfolds it.
- FILES → a click on a file opens File Editor; Open Diff on a changed file opens Git Diff.
- ctrl-shift-m opens the MusicBox with a SPOTIFY strip.
- The status row has no CHANGELOG button and no update pill.
