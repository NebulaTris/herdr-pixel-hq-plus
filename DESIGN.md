<div align="center">

<img src="mods/company-brand/logo.png" width="112" alt="Pixel HQ logo: a corgi at a laptop in a night office">

# Pixel HQ Plus · Design System

**A tiny night office for your coding agents. Every pixel is a rectangle.**

</div>

This is the design brief for anyone, person or agent, who changes how Pixel HQ Plus looks: a new mod,
a restyle of someone else's mod, a pet, a screenshot, a video. Read it before you draw anything. The
values come from the code (`themes/pixel-hq-plus.json`, `layouts/pixel-hq-plus.json`,
`mods/company-*`), and the code wins if the two ever disagree.

**Contents:** [Principles](#1-principles) · [Logo](#2-logo) · [Colour](#3-colour) · [Type](#4-type) ·
[Pixel geometry](#5-pixel-geometry) · [Layout](#6-layout) · [Components](#7-components) ·
[The team (pets)](#8-the-team-pets) · [Status language](#9-status-language) · [Motion](#10-motion) ·
[Icons and logos](#11-icons-and-program-logos) · [Restyling another mod](#12-restyling-another-mod) ·
[Screenshots and video](#13-screenshots-and-video) · [Checklist](#14-checklist)

---

## 1. Principles

1. **Hard pixels, never soft.** Corners are notched in 2 px steps and shadows are solid offset blocks.
   Gradients and glows are rare. `.rounded()` above 0 on a pixel element is a bug; Pixel HQ's
   `tests/test-mod-integrity.test.js` flags it.
2. **A night office, not a dashboard.** The base is deep blue-black (Catppuccin Mocha). Colour carries
   meaning: blue means working, pink needs you, green is done. Accents are for identity: a space's
   line colour, a pet.
3. **Labels shout, content talks.** Chrome labels are bold, upper case, mono and small (9–11 px).
   Content (file names, terminal text, agent titles) stays in normal case.
4. **Everything is alive, a little.** Pets type, lamps pulse, trains wait at stations. Motion is a
   loop on one property, never a re-render on a timer.
5. **Quiet by default.** No update nags and no changelog chip; a toast appears only for something
   you need.

## 2. Logo

<img src="mods/company-brand/logo.png" width="96" align="right" alt="logo">

- **File:** `mods/company-brand/logo.png`, 192 × 192 RGBA, made for Pixel HQ by its author. It shows a
  corgi at a laptop in a night office, with a moon, city windows, a plant and a mug.
- **Use:** the sidebar brand block (46 px) shows it at 34 px, beside **PIXEL HQ** in 13 px bold
  mono and **ENGINEERING FLOOR** in 9.5 px bold `dim` mono.
- **Don't:** recolour it, crop the corgi, or put it on a light background. Draw it at whole-number
  scales (1×, 2×) or at a size it downsamples cleanly to.
- **Product name:** "Pixel HQ Plus" in prose, **PIXEL HQ PLUS** in chrome and title cards. "Plus"
  can sit in a blue (`#89b4fa`) pixel chip with canvas-coloured text.

<br clear="right">

## 3. Colour

![Palette](docs/design/palette.png)

The palette is Catppuccin Mocha, as set in `themes/pixel-hq-plus.json` (terminal) and the layout's
`colors` (chrome).

### Surfaces (darkest to lightest)

| Token | Hex | Where |
|---|---|---|
| `canvas` | `#11111b` | behind every block: the window gaps, the office floor, title cards |
| `chrome` | `#181825` | sidebar, tab bar, status row, pet tiles |
| `background` | `#1e1e2e` | terminal background, panel bodies |
| `surface` | `#262637` | cards, hard shadows, borders under the tab bar |
| `raised` | `#313244` | buttons, chips, a box's fill, active tab |
| `line` | `#45475a` | box frames, separators, idle lamps |
| `selection` | `#585b70` | terminal selection |
| `border` / `selected` / `hover` | `#ffffff14` / `#ffffff14` / `#ffffff10` | layout chrome overlays (white at 8% / 8% / 6%) |

### Text

| Token | Hex | Where |
|---|---|---|
| `text` | `#cdd6f4` | primary text, terminal foreground |
| `subtext` | `#bac2de` | ANSI white |
| `dim` | `#a6adc8` | secondary labels, tooltips' second lines |
| `faint` | `#6c7086` | hints, disabled, "no price" |

### Status (fixed meanings: use these colours for nothing else)

| Meaning | Hex | Seen as |
|---|---|---|
| **working** | `#89b4fa` | spinner, typing chip, the moving train; also the accent and the cursor |
| **needs you** | `#f38ba8` | pulsing lamp, the bell, "N need you" pill |
| **done / shipped** | `#a6e3a1` | lamp, ✓, confetti, "shipped" chip |
| **waiting / warning** | `#f9e2af` | the stop you're at, the "!" beside a waving pet, amber gauges |
| idle | `#45475a` | grey lamp, logo at 55% opacity |

### Accents and identity

| Token | Hex | Used for |
|---|---|---|
| peach | `#fab387` | Claude's usage row, MusicBox |
| mauve | `#cba6f7` | automations, interns |
| pink | `#f5c2e7` | ANSI magenta |
| teal | `#94e2d5` | ANSI cyan, the status bar section |
| sky | `#89dceb` | info highlights |
| Spotify green | `#1ed760` | only the play button in the Spotify strip and Spotify Mini |

Metro line colours per space, in order: `#8fa3f0` `#7aa7e8` `#6fc7bd` `#b394f0` `#8fcf94` `#e49ac8`.
Space marks (by ANSI slot): `#22a99a` `#e3814f` `#5b8def` `#8b7cf6` `#3fae6a` `#d9649a`.

**Contrast:** text on chrome is about 12:1 and dim on chrome about 8:1. Faint on chrome (about 3.6:1)
is for hints only, never for something the person must read.

## 4. Type

| Role | Face | Size / weight | Case |
|---|---|---|---|
| Chrome labels, buttons, chips | **JetBrains Mono** (`"JetBrains Mono, Menlo, monospace"`) | 9–11 px, bold | UPPER, +0.5 px tracking |
| Block headers ("USAGE · TODAY", "THIS COMPUTER LINE") | JetBrains Mono | 10 px bold, `dim` | UPPER |
| Names (stations, agents, tabs) | JetBrains Mono | 11–12 px bold | as typed |
| Numbers (tokens, cost, counts) | JetBrains Mono | 10–11 px bold, tabular | `73.4M`, `$18.5`, `456K` |
| Editor and diff | JetBrains Mono | the editor's own size | — |
| Terminal | the person's terminal font | — | — |

Separators are ` · ` (middle dot with spaces). Shortcuts are written `⌘P`, `⌘⇧P` and `ctrl-shift-m`
in the UI, and `cmd-shift-f` in docs.

## 5. Pixel geometry

![Box anatomy](docs/design/box.png)

Every Pixel HQ block is built from two helpers, copied into each `company-*` mod:

```js
// A rectangle with its four corners notched out by 2 px: two overlapping rects.
const notch = (c, [l, r, t, b]) => [
  div().absolute().left(l + 2).right(r + 2).top(t).bottom(b).bg(c),
  div().absolute().left(l).right(r).top(t + 2).bottom(b + 2).bg(c),
];
// A pixel box: a hard shadow 2 px down-right, the frame, then the fill inset 2 px.
const box = (frame, fill, shadow) => [
  ...notch(shadow, [2, 0, 2, 0]),
  ...notch(frame, [0, 2, 0, 2]),
  ...notch(fill, [2, 4, 2, 4]),
];
```

- **The grid is 2 px.** Notches, insets, shadows and borders are 2 px; pixel bars step in 2 px cells.
- **Small solid squares** (`pix(c, w, h)` in `company-spaces`) are 2 px notched rects used for
  lamps (8 px), logo tiles (14–18 px) and buttons (18–24 px).
- **Shadows** are always `surface` (`#262637`) on chrome, offset +2,+2, never blurred.
- **Active state:** the frame turns `muted`, the fill `raised`, and a 2 px `accent` underline sits
  4 px above the bottom edge (tabs, panel buttons).
- **Spacing:** the window has 8 px padding and gaps with no dividers. Inside blocks the rhythm is 3,
  6, 8, 10, 14 px.

## 6. Layout

```
┌───────────── 268 ─────────────┬──────────────────────── work ───────────────────────┬──── 368 ────┐
│ brand            46           │ tabs  [tab][tab][+]            [FILES][CHANGES] 42  │ panel-body  │
│ usage-side       72           ├──────────────────────────────────────────────────────┤  (stack)    │
│ spaces    104 → up to 520     │                                                      │  files      │
│  (metro line + agent rows)    │                 main (terminals, editor,             │  changes    │
│ agents (the office)  weight 1 │                 diff, mod panes)                     │  search     │
│                               │                                                      │             │
│ sidebar-footer   62           ├──────────────────────────────────────────────────────┤             │
│ search-keys       0           │ status (weight 1) │ automations 120 │ back-forward 76 │ 28          │
└───────────────────────────────┴──────────────────────────────────────────────────────┴─────────────┘
```

- The root `row` runs: `sidebar` column, then the `work` column (`tabs`, `work-body` row [`main`,
  `panel`], `status-row`).
- `panel` is hidden until FILES or CHANGES is pressed, or Search is opened (`cmd-shift-f`).
- Root fields: `theme: "pixel-hq-plus"`, `toast: "company-toast"`, `link_handlers: ["editor-links"]`
  (plus `"browser-pane"` when that extra is installed), `preview: "layouts/pixel-hq-plus.svg"`.

## 7. Components

| Component | Recipe |
|---|---|
| **Pixel button** | `box(raised, chrome, surface)`, 28 px high, 9–11 px horizontal padding, 10 px bold UPPER mono, `muted` text that turns `text` on hover |
| **Chip** | a notched `raised` (or status colour at about 22%) block, 18–20 px high, an 8 px square lamp, then the label in the status colour |
| **Lamp** | an 8 × 8 notched square in a status colour. *Working* swaps it for `mods/workspace-chrome/spinner.svg` spinning (`.spin(900)`); *needs you* pulses opacity every 700 ms |
| **Pixel bar** | 64 × 8 px, track `surface`, fill in 2 px cells in the row's colour. It shows today against the busiest of the last 7 days |
| **Station card** | 66 px high: a pixel room with one desk per agent, the name, `branch · N aboard`, status chips, a band in the space colour. It rides a 4 px metro line with sleepers |
| **Agent row** | 22 px, under its station: rail stub, lamp, program logo (14 px), tab name or title (11 px bold). A fold chevron at the station's top right |
| **Usage row** | 20 px: logo (14 px), name, pixel bar, tokens (`91.7M`), cost (`$23.4` / `no price` / `—`) |
| **Dialog** | `chrome` body, `line` frame, a 2 px hard shadow, a header with a bold UPPER title, an `ESC` chip at the right; Spotify green only for Spotify's play button |
| **Toast** | `company-toast`: a pixel box, an icon tile, a title in bold, the body in dim |
| **Status pill** | a chip in the status row: `N typing` (blue), `N need you` (pink, pulsing), `N on break` (dim) |

## 8. The team (pets)

![The team](docs/design/team.png)

Each agent program has a species, drawn in `mods/company-agents/duck.js` from plain rectangles on a
250 × 240 unit body (plus 118 units of desk room on the left). The SVGs in `pets/` are rendered from
that same code by `docs/tools/render-pets.mjs`, so they never drift.

| Program (matched in the app name) | Species | Body | Shade | Eye | Badge | Signature | Job title |
|---|---|---|---|---|---|---|---|
| Claude Code (`claude`) | `crab` | `#D97757` | `#B5593B` | `#2A1A14` | `#F4E9DC` | claws, four legs | Staff Engineer |
| Codex (`codex`) | `bot` | `#5B6CF0` | `#4553C9` | `#DDE4FF` | `#F4E9DC` | screen face `#1B2140`, `>_` glyph, two wide legs | Code Reviewer |
| Cursor (`cursor`) ✨ | `cube` | `#52524C` | `#42413B` | `#15130D` | `#D6D5D1` | three-tone chest cube (white, `#72726D`, `#D6D5D1`) | Frontend Engineer |
| Rovo (`rovo`) ✨ | `rovo` | `#1868DB` | `#0F4FA8` | `#FFFFFF` | `#FFFFFF` | four panels: purple `#BF63F3`, amber `#FCA700`, green `#82B536`, with white seams | Teamwork Lead |
| OpenCode (`opencode`) | `penguin` | `#35425E` | `#2E3A52` | `#1B2130` | `#F2A33A` | round body with a coat gradient, white face, orange feet `#F5A623` | Platform Engineer |
| Antigravity (`antigravity`, `agy`) | `arch` | `#3186FF` | `#E8743B` | `#14131f` | `#F4E9DC` | gradient cube head (red → orange → green → blue), arch logo on the chest | Systems Architect |
| Hermes Agent (`hermes`) | `herald` | `#2F3346` | `#22263A` | `#F5F1E6` | `#E8B04A` | gold helmet `#E8B04A` / `#B8862E`, white wings that flap | Chief of Staff |
| Cerebras (`cerebras`) ✨ | `wafer` | `#F15A22` | `#B8400F` | `#1C1410` | `#FBE3D6` | a 3 × 3 grid of dies (`#FF8A57` / `#D4481A`), five pins down each side | Inference Engineer |
| anything else | `sheep` | `#F1E7D3` | `#4A3B33` | `#FFFFFF` | `#E8744F` | dark face `#4A3B33` | the program's name |

✨ = new in Pixel HQ Plus.

### Moods

| Status | Mood id | What the pet does |
|---|---|---|
| working | `stab` | behind a MacBook (glowing apple), typing; faster with more sub-agents or shell jobs (up to 2×) |
| needs you | `angry` → `scowl` after 60 s | waves a claw; a yellow `!` (`!!` when urgent) blinks beside it |
| done | `happy` | claws up, hops, sparkles; confetti until you look |
| idle | `content` → `snooze` after 2 min → `urge` after 5 min | coffee break with a steaming mug, then a pixel Zzz, then an alarm clock |

**Interns** (sub-agents) sit in front of the desk at 0.58 of a pet's height (local patch 3), at most
three, then `+N`.

### The rest of the staff (species-plus.js)

29 more species live in `mods/company-agents/species-plus.js` (copied into `company-pane` and
`harness-hub`), one per harness: Herdr's whole agent table plus Qwen Code, Cline, Kilo Code, Junie,
OpenHands, CodeBuddy, Trae, Aider, Droid, Roo Code and Windsurf. They're data, not code:
`body/shade/eye/badge`, `sig` (rects on the body: ears, hats, tails, stripes), `over` (on the face:
snouts, beaks), `eyes`, `blink` (pulses), `emblem` (the logo pixelated on the chest: 12 × 12 cells of
6 units at 60,98) and `lid` (the logo on the laptop lid: 9 × 9 cells of 4 units at 107,124).
`custom` drops the square body (Kiro's ghost, Crush's heart), `hem` swaps legs for a ghost's hem,
`nobadge` hides the badge. They're matched on whole words of the program key (`pi` is not
`copilot`), after the eight originals. `ROSTER` in `duck.js` lists all 37 with name and role.
`docs/tools/gen-species.py` builds the file from the logos (Herdr's `icons/` and LobeHub's MIT icons).
Dark harnesses use a lighter `shade` (`#3E3E3E`-ish) so claws and legs read on the night floor.

### Adding a species

1. In `duck.js`, add to `SPECIES` (body, shade, eye, badge and a flag for its signature drawing) and to
   `AGENTS` (`match` on the lower-cased app name, plus `species` and `role`). Mark the lines
   `// local: <Name>`.
2. Draw the signature in `duckMood()` as a `.when(Boolean(sp.flag), el => el.child(rect(x, y, w, h, color)) …)`
   in the 250 × 240 body space. Keep the eyes (`y` 42–72) and the badge (`x` 163–205, `y` 120–176)
   clear.
3. Render the SVG: copy `duck.js` with `from "gpui-kit"` replaced by `from "./pets-shim.mjs"`, then run
   `DUCK=./duck.mjs node docs/tools/render-pets.mjs pets <species>:happy` and rename the output to
   `pets/<program>.svg`.
4. Add it to the README's team table and to this table.

## 9. Status language

The same four states everywhere, in the same colours and words:

| State | Colour | Word on chips | Lamp | Pet |
|---|---|---|---|---|
| working | `#89b4fa` | `typing` | spinner | types |
| blocked | `#f38ba8` | `needs you` | pulsing pink | waves, `!` |
| done | `#a6e3a1` | `shipped` | green | cheers |
| idle | `#45475a` | `on break` / `break` | grey | coffee |

Counts read `3 typing`, `1 needs you`, `2 aboard`, `4 stations`. Never write "error" for a blocked
agent: it's waiting for a person, not broken.

## 10. Motion

- **Native loops only:** `.loop(prop, { from, to, period, easing })` and `.spin(ms)`. No `setInterval`
  re-renders for animation. The only timer is a 1 s tick that decides when a pet steps out.
- **Periods:** a pet's bob is 1200 ms ease-out; typing claws 240 ms (down to 120 ms under load); the
  laptop glow 900 ms; the apple logo 1400 ms; a needs-you lamp pulses every 700 ms and a chip every 900 ms;
  Hermes' wings flap at 1100 ms (520 ms while typing, 240 ms when cheering); the spinner turns every 900 ms;
  cheering sparks 420 ms.
- **Entrances** (dialogs, toasts) are quick (≈150–200 ms) with no bounce.
- **Video and promos:** crisp cuts, slides and card motion. No slow Ken Burns zooms over screenshots,
  and never upscale a screenshot beyond its native pixels (see `docs/video-kit/BRIEF.md`).

## 11. Icons and program logos

- **UI icons** are small SVGs drawn on a pixel grid (no anti-aliased curves): `mods/company-brand/*.svg`
  (keyboard, plus, search, settings, sidebar), `mods/file-explorer/*.svg`, and Herdr's
  `mods/workspace-chrome/spinner.svg`.
- **Program logos** (agent rows, usage rows) are `mods/company-spaces/logos/{claude,codex,cursor,rovo}.png`,
  128 px PNGs shown at 14 px. They're the programs' own marks, used only to label them (see
  `NOTICE.md`). A program without a logo falls back to its `programs.json` tile colour.
- **File icons** in the Files panel come from File Explorer's icon map (`mods/file-explorer/icons/`).

## 12. Restyling another mod

When a mod from elsewhere joins the layout (Power Tools, Automations…), re-skin it rather than leave
it in its own look:

1. Swap its colour constants for the tokens above (its `PALETTE`, `MARK`, `GREEN`… objects), and keep
   the status meanings.
2. Set its mono text to `"JetBrains Mono, Menlo, monospace"`.
3. Where it draws its own buttons or cards, use `box()` / `notch()` instead of `.rounded()`.
4. Keep the original in `backup-<date>-mods/` and list the change in `AGENTS.local.md` (and in
   `docs/MODS.md`), so it can be reapplied after the mod updates.

Done so far: Agent Usage (palette, mono), Spotify Mini (player palette, progress `#89b4fa`), File
Editor and Git Diff (JetBrains Mono). Automations, Search and Go to File still use their own (neutral
dark) styling; see `docs/PENDING.md`.

## 13. Screenshots and video

- Capture **only the Herdr window** (`screencapture -x -o -l <window id>`), from **demo spaces only**.
  Real space names, session titles and usage tables are private.
- Crop to the part that tells the story, and keep 2× (retina) pixels, without upscaling.
- `docs/video-kit/` has clean crops, pet PNGs and the video brief.

## 14. Checklist

- [ ] Only tokens from §3; status colours used only for their status.
- [ ] JetBrains Mono, bold UPPER for chrome labels.
- [ ] `box()` / `notch()` for every block; no `.rounded(>0)` on pixel elements; shadows +2,+2 in `surface`.
- [ ] Sizes on the 2 px grid; the layout node sizes match §6.
- [ ] Motion through `.loop()` / `.spin()` only.
- [ ] Any new pet is in `duck.js`, `pets/`, the README and §8.
- [ ] `herdr-app check mods/<mod>` passes, and `herdr-app status` shows no errors with the layout on screen.
