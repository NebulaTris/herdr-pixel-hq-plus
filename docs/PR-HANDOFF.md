# Hand-off: upstream pull requests to Pixel HQ

This repository is a ready-to-use bundle. The plan is also to offer the generally useful parts to
[bnhan2710/pixel-hq](https://github.com/bnhan2710/pixel-hq) as pull requests. Nothing has been opened
yet. This file is the brief for whoever (or whichever agent) does it.

## Before you start (once)

- [ ] **Publish this bundle under your own GitHub account**, then fill in its URL in `README.md`. Two
      lines say `<your fork URL>`: the `git clone` line and the "ask your agent" line. Add the topic
      `herdr-layout` so it appears at herdr.dev/layouts.
- [ ] Set this clone's git identity to your account. To keep your email private, use your GitHub
      noreply address: `git config user.email <id>+<login>@users.noreply.github.com`.
- [ ] Fork `bnhan2710/pixel-hq` (`gh repo fork bnhan2710/pixel-hq --clone`) and add upstream:
      `git remote add upstream https://github.com/bnhan2710/pixel-hq` (gh does this for you).
- [ ] Read upstream's `README.md`, `RECIPE.md` and `UPDATE.md`, and skim recent merged PRs for style
      (title form, screenshots, whether they bump a version).
- [ ] Check that upstream's tests pass on a clean checkout: `bash tests/run-all.sh`. Note any test
      that already fails, so you don't chase it later.
- [ ] Open an issue first for the PRs marked **ask first** below, and wait for a yes before writing them.

## For every PR

1. `git fetch upstream && git switch -c <branch> upstream/main`. One change per branch.
2. Port only that change from this bundle's `mods/company-*`. The changed lines are marked
   `local patch` or `// local:`. Upstream may have moved on, so diff first:
   `diff -u <fork>/mods/<mod>/main.js <bundle>/mods/<mod>/main.js`. Don't copy whole files.
3. Keep upstream's rules. Pixel-art corners only: no `.rounded(>0)` on buttons or dialogs. Every
   `image(...)` / `svg(...)` path must exist in the repo. Use the palette in `RECIPE.md`.
4. Run the checks:
   - `bash tests/run-all.sh`, which includes `test-mod-integrity.test.js` (asset paths, GPUI
     methods, radii).
   - `herdr-app check mods/<mod>` for each changed mod.
5. Try it live. Copy the changed mod into `~/.config/herdr-app/mods/` (back up yours first), switch
   to `pixel-hq` (`ctrl-shift-l`), and check `herdr-app status` shows `errors: []`. Take a
   window-only screenshot (`screencapture -l <window id>`) of a demo space with no private names in it.
6. If you changed what the layout looks like, update upstream's `RECIPE.md` (and `README.md` if it
   lists features).
7. Push to your fork. Open the PR with `gh pr create --repo bnhan2710/pixel-hq`, using the title and
   body template below.
8. Afterwards, answer review comments on the same branch, and rebase on `upstream/main` if it moves.
   When it merges, see "Keeping this bundle in step".

PR body template:

```markdown
## What
<one paragraph: what the person sees and does>

## Why
<the problem it solves>

## How
<files touched; anything new it runs or reads>

## Checked
- `bash tests/run-all.sh` passes
- `herdr-app check mods/<mod>` passes; `herdr-app status` shows no errors
- Screenshot: <image>
```

## The PRs, most useful first

### 1. Agents on the metro line · branch `spaces-agent-rows` · ask first

- **What:** under each station, one 22 px row per agent: a status lamp (blue working with a
  spinner, red needs you, green done, grey idle), the program's logo, and its tab name or title.
  A click focuses the agent. A chevron per station folds its rows (kept in localStorage
  `pixel-hq.spaces.shut`). The block's auto height counts the rows (max 520 px).
- **From:** `mods/company-spaces/main.js`: `agentRows`, `logoOf`, `toggleShut`, the chevron in `row()`,
  the height calculation; `import { …, svg, image }`. Also `mods/company-spaces/logos/`.
- **Actions:**
  - [ ] Ask in the issue whether upstream wants brand logos (they are trademarks) or its own pixel icons.
        If it wants pixel icons, draw 14 px icons or use `programs.json` tiles, and drop `logos/`.
  - [ ] The spinner uses `mods/workspace-chrome/spinner.svg`, which ships with Herdr. Check that
        `test-mod-integrity` accepts a path outside the repo. If not, add a pixel spinner SVG to
        `company-spaces/`.
  - [ ] Test with 0, 1 and 5 agents in a space, folded and unfolded, plus a space on another machine.

### 2. Cursor, Rovo and Cerebras pets · branch `pets-cursor-rovo-cerebras`

- **What:** a `cube` species for Cursor (graphite body, three-tone chest cube, "Frontend Engineer"),
  a `rovo` species for Rovo, and a `wafer` species for Cerebras (orange chip with dies and pins).
- **From:** `mods/company-agents/duck.js`, lines marked `// local: Cursor`, `// local: Rovo` and `// local: Cerebras`, plus
  wherever `main.js` maps an app name to a species.
- **Actions:**
  - [ ] Check how upstream picks a species per app now, and hook in by the same route.
  - [ ] Screenshot both pets at a desk, idle and working.

### 3. Bigger interns · branch `interns-size` · optional

- **What:** sub-agent interns at `PET*0.58` high instead of `PET*0.38`, with step `0.72` instead of `0.62`.
- **From:** `mods/company-agents/main.js`, the intern block.
- **Actions:**
  - [ ] Show before/after screenshots with three interns. Offer it as optional: it's a matter of taste.

### 4. Spotify in the MusicBox · branch `music-spotify`

- **What:** a SPOTIFY strip under the MusicBox header showing track and artist, with prev /
  play-pause / next. It polls `osascript` every 2 s only while the box is open and never launches
  Spotify. MORE opens `spotify-mini`.
- **From:** `mods/company-music/main.js`: `pollSpotify`, `spotifyDo`, `renderSpotify`, and the call in
  `render()` after the header.
- **Actions:**
  - [ ] Hide MORE when `spotify-mini` isn't installed (upstream doesn't ship it), or drop it.
  - [ ] Show nothing off macOS (`process.platform`, or skip when `osascript` is missing).
  - [ ] Stop polling when the box closes, and check there's no leftover timer.
  - [ ] Add a case to `tests/test-music-player.test.py` or a new JS test if upstream's tests cover render.
  - [ ] Say in the PR that macOS asks once to let Herdr control Spotify.

### 5. Usage in the sidebar · branch `sidebar-usage` · ask first

- **What:** the `company-usage` mod. A 72 px block with today's tokens, a 7-day pixel bar and the
  dollar cost for Claude and Codex; a click opens Agent Usage.
- **From:** `mods/company-usage/`, plus its node in `layouts/pixel-hq-plus.json` (`usage-side`).
- **Actions:**
  - [ ] It depends on Power Tools' `agent-usage/collect.mjs`. Ask whether upstream wants that
        dependency, an optional block (hidden when `agent-usage` is missing), or its own collector.
  - [ ] Handle "no node" and "no data yet" without errors.
  - [ ] Add the block to `layouts/pixel-hq.json` and document it in `RECIPE.md`.

## Leave these out of upstream PRs

These are choices made for this bundle, not fixes:

- `company-agents/updater.js`: the self-update check and run are switched off.
- `company-status/main.js`: the update pill and CHANGELOG button are removed.
- `company-agents/main.js`: `setup*` start with `return;`, so the mod doesn't edit other tools' settings.
  You could suggest an opt-in setting for this, as an issue.
- Colour changes to other people's mods (Power Tools) belong in those repositories, if anywhere.

## Done when

- [ ] Each PR above is open (or its issue was declined), with passing `tests/run-all.sh`, a
      screenshot, and the template filled in.
- [ ] This file lists each PR's link and status.

## Keeping this bundle in step

When upstream merges a PR, take its version into `mods/` here. Re-apply only what is still local (the
list above), run `./install.sh` in a test home (`HERDR_APP_HOME=$(mktemp -d)`), and commit.
