# Pending work

Everything not finished yet, so it can be picked up on another machine. The repo is the whole project:
the layout, 24 mods (plus the optional Browser Pane), the installer, the docs and these notes.

## 1. Terminal-browser (Browser Pane mod)

`extras/browser-pane/` is written but **untested live**. It is not part of the default install or of
the live config on the machine it was built on, because a device policy (Santa) blocks
terminal-browser's app there. Install it with `./install.sh --with-browser-pane`, which copies it into
`mods/` and adds `"browser-pane"` to the layout's `link_handlers`. Its design and code are described in
`docs/MODS.md`.

- [ ] Install terminal-browser on a machine that allows it. Read the installer first:
      `curl -fsSL https://terminal-browser.sh/install -o tb.sh && less tb.sh && bash tb.sh`.
      Running it with `TERMINAL_BROWSER_SKIP_SETUP=1` skips `terminal-browser setup`, which installs
      agent skills.
- [ ] Check it draws inside a Herdr pane: `terminal-browser open https://example.com` in a Herdr
      terminal. If it doesn't render there (graphics protocol), the mod can't work; note it in the
      README.
- [ ] In the layout, Cmd-click a URL in a terminal, and check that:
      - a pane opens beside it, showing the page;
      - a second link replaces that pane;
      - `http://localhost:<port>` works;
      - a sign-in URL (`accounts.google.com`, `id.atlassian.com`) still opens in the system browser.
- [ ] Check what `handleLink` receives for a URL: `link.raw` versus another field. The mod reads
      `link.raw ?? link.url`. Also check what `run("pane.split", …)` returns; the mod stores `.pane`
      to replace the pane next time. Fix both if they differ.
- [ ] The mod remembers a failed start for 24 hours (localStorage `browser-pane.tool.<machine>`), so a
      blocked install doesn't warn on every click. Clear that key after installing.
- [ ] Optional: a setting to open only `localhost` links, and a "close browser pane" key.

## 1b. Files panel: browsing and search

Done: ↑ / double-click / ⌂ in the Files header (local patch 10 in `mods/file-explorer/main.js`), plus
`project-search` (cmd-shift-f) and `go-to-file` (cmd-o) from Power Tools. Search and Go to File were
tested live. Browsing was not tested by hand: its buttons render, but no one has clicked them yet.

- [ ] Click ↑ a few times from a project, double-click into another folder, press ⌂, and check the
      panel follows. Also check that a `cd` in the terminal resets it to the new folder.
- [ ] Search scopes to the project, not to the folder you browsed to. Decide whether it should follow
      the browsed folder.
- [ ] The browsing patch could be offered to Power Tools (stefanoginella/herdr-powertools) as a PR.

## 1c. Stay Awake (keep-awake)

Built and tested live on 2026-12-03:
- 29 unit checks;
- on and off from the dialog, from `herdr-app do` and from `awake.sh`;
- macOS reported PreventSystemSleep and PreventUserIdleSystemSleep for its pid;
- it noticed an outside kill within 20 s, and kept tracking after a reload;
- it left Claude Code's own caffeinate alone;
- a Codex worker turned it on and a Rovo worker turned it off.

Not tested: actually closing the lid.

- [ ] Real lid test, on power: tick Lid closed, START, run `mods/keep-awake/lid-test.sh start`, close
      the lid for 5+ minutes, open it, run `lid-test.sh report`. Expect "no gaps".
- [ ] Watch "while agents work" end by itself: start it, let an agent finish, and check it stops about
      3 minutes later with a notification.
- [ ] Optional, battery with the lid closed: only `sudo pmset -a disablesleep 1` (and back to `0`)
      does this. It needs an admin prompt, and a Mac left like that in a bag can overheat, so it
      would need a hard timer and a battery floor. Decide whether it's worth it.

## 1d. Agents starting agents (herdr-core)

Tested 2026-12-03 with `spawn-pane.sh`: Claude, Codex, Cursor and Rovo each opened in a pane,
reported status, and could see the `herdr-core` skill. Then each one started a sub-agent of
another kind in its own pane, waited for it, read its reply and closed it. All four passed:

| Parent → sub-agent | Result | Notes |
|---|---|---|
| Claude → Codex | `OK` | the sandbox blocked `hc` first; the retry outside it ran, and auto mode allowed it |
| Codex → Cursor | `OK` | asked once to approve the `spawn-pane.sh` command |
| Cursor → Rovo | `OK` | took a long route to read the reply: resized panes instead of `hc read` |
| Rovo → Claude | `OK` | no prompts |

Three things get in the way:

- [ ] **Claude Code's sandbox blocks `hc` and `herdr-app`.** Inside it, `hc` fails with "cannot open
      core start lock: Operation not permitted", and `herdr-app` can't reach its socket. So a Claude
      agent can't start workers or switch on Stay Awake unless the sandbox allows these:
      - writing to `~/.local/state/herdr-core/`;
      - the sockets `~/.local/state/herdr-core/default/default.sock` and
        `~/.config/herdr-app/herdr-app.sock`;
      - writing to `~/.config/herdr-app/data/`.

      These go in the user's own Claude settings (`/sandbox`). The installer must not edit them.
      Codex, Cursor and Rovo aren't affected.
- [ ] **Prompt Coach runs in sub-agents too** (Claude, Codex and Cursor). Its question box stops a worker on the
      first message another agent sends it, until someone answers. Consider skipping it when
      `HC_TERMINAL_ID` is set and the prompt starts with `<hc from=`.
- [ ] First run in a new folder: each agent asks "trust this folder?" once. Start workers in folders
      the agents already trust, or approve it once by hand.

## 2. Demo video

The first video was removed: its slow zooms read as stretched, and it showed Spaces Tree, which is
gone. `docs/video-kit/` has everything for a new one:

- `BRIEF.md`: requirements, design system, suggested video-shotcraft shots;
- `screens/`: clean crops of the click flow, usage, MusicBox, Spotify Mini and automations;
- `pets/`: every pet as a PNG.

- [ ] Make it with video-shotcraft, following `docs/video-kit/BRIEF.md`.
- [ ] Put it in `docs/demo/` and link it near the top of `README.md`.
- [ ] If you want an animated preview in the README, also export a short GIF (≤ 8 MB).

## 3. Screenshots

- [ ] Retake `docs/screenshots/overview.png` and `sidebar.png` from a demo-only setup. The current
      ones show real space names and session
      titles. Make a few demo spaces (`herdr-app do space.new --folder <demo repo>`). Capture only
      the Herdr window: `screencapture -x -o -l <window id>`, where the id comes from
      `CGWindowListCopyWindowInfo`.
- [ ] Retake `overview.png` and `preview.png` without the right-hand Tree panel (it's gone now).
- [ ] Add an office shot with several pets at desks, like Pixel HQ's `team.gif`, now that Cursor,
      Rovo and Cerebras have pets.
- [ ] Use `docs/video-kit/screens/flow-before.png` and `flow-after.png` in the README's
      "Editor and diff" section as a two-step "click → opens" pair.

## 4. README

Started: a pets table (`pets/*.svg`), a Browser Pane section, and Spaces Tree removed.

- [ ] Restyle it after [Pixel HQ's README](https://github.com/bnhan2710/pixel-hq): centred hero,
      "A real screenshot", "What you get", "The team", a status table for the pets' moods, then
      Install / Update.
- [ ] Put the video (section 2) under the hero.
- [x] Published at https://github.com/NebulaTris/herdr-pixel-hq-plus (README links filled in).

## 5. Publishing

- [ ] Fork `bnhan2710/pixel-hq` to your own account, then put this bundle on top of upstream's
      latest `main`:
  - keep upstream's `LICENSE`, `tests/`, `scripts/`, `pets/*.svg`, `README.vi.md` and `UPDATE.md`;
  - layer this repo's `layouts/`, `themes/`, `mods/`, `extras/`, `docs/`, `install.sh`, `AGENTS.md`,
    `RECIPE.md`, `README.md`, `preview.png` and `keys.json` / `programs.json` over them;
  - merge `NOTICE.md` by hand, keeping upstream's credits.
- [ ] Upstream moved after this bundle was taken. On 2026-12-02 it added song search to the MusicBox
      (#67) and an Update/Changelog fix (#65). Port the local patches onto upstream's latest
      `company-*` mods; don't copy these files over them. The patched lines are marked
      `local patch` / `// local:`.
- [ ] In the fork: run `bash tests/run-all.sh`, then `herdr-app check` on every mod, then
      `./install.sh` in a test home (`HERDR_APP_HOME=$(mktemp -d) ./install.sh`).
- [ ] Use your GitHub noreply address as the commit email. Push, then add the `herdr-layout` topic so
      the fork appears at herdr.dev/layouts.
- [ ] Upstream PRs: see `docs/PR-HANDOFF.md`.

## Done in this repo (for reference)

- Spaces Tree removed: the layout's right-panel `tree` node, the TREE tab button in `company-tabs`,
  and the mod.
- New Cerebras pet (`wafer`) in `mods/company-agents/duck.js`, plus `pets/*.svg` for every species.
- Browser Pane written, then moved to `extras/browser-pane/` (opt-in with `--with-browser-pane`); the
  default layout's `link_handlers` is `["editor-links"]`.
- `DESIGN.md` (logo, palette, pets, geometry) and `docs/MODS.md` (every mod in detail).
- The old public repo was deleted.
- Stay Awake (`mods/keep-awake`), an Amphetamine-style keep-awake, with its pill in the status row.
