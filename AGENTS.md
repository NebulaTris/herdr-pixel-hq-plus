# For coding agents

This repository is a Herdr App layout package: **Pixel HQ Plus** (layout `pixel-hq-plus`, 24 mods, plus the optional Browser Pane in `extras/`).

When someone asks you to install it ("add this layout", "install Pixel HQ Plus", or just gives you this
repository's link):

1. Read `~/.config/herdr-app/AGENTS.md` if it exists (Herdr App's own guide).
2. Tell the person what the mods run outside Herdr: the table "What reaches outside Herdr" in `README.md`.
3. Clone the repository and run its installer, which follows Herdr's rules for adding a layout
   (layout before mods, never overwrite without a backup, merge keys without replacing the person's):
   ```sh
   git clone <this repository> /tmp/pixel-hq-plus && /tmp/pixel-hq-plus/install.sh --dry-run
   /tmp/pixel-hq-plus/install.sh
   ```
   Add `--with-agents` only if the person wants sub-agents in their own panes and Cursor/Rovo status.
   Add `--with-browser-pane` only if they ask for it and terminal-browser can run on their machine
   (some company devices block it).
4. Report the installer's output, including every "kept yours" key clash, and the backup folder.
5. Done when the installer says "every mod passed herdr-app check" and the window shows Pixel HQ Plus
   (`herdr-app status` lists no mod errors).

Do not edit `~/.cursor/hooks.json` or `~/.rovo/config.yml` for the person; point them at
`extras/agent-status/` instead.

Before changing how anything looks, read `DESIGN.md`. Each mod is described in `docs/MODS.md`.
