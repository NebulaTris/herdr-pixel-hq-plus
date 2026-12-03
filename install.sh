#!/usr/bin/env bash
# Installs Pixel HQ Plus into Herdr App: the layout, its theme, every mod it uses, its keys
# and programs. Anything it would replace is moved to a backup folder first. Keys and programs are
# merged: yours stay, and a key you already use is reported, not replaced.
#
#   ./install.sh                 layout + mods + keys + programs, then switch to Pixel HQ Plus
#   ./install.sh --with-agents   also the herdr-core skill (sub-agents in panes) and the status
#                                hook script for Cursor and Rovo (see extras/agent-status)
#   ./install.sh --with-browser-pane   also Browser Pane (Cmd-click a web link -> terminal-browser
#                                in a pane); needs terminal-browser installed and allowed to run
#   ./install.sh --dry-run       print what it would do
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
agents=0; dry=0; browser=0
for a in "$@"; do
  case $a in
    --with-agents) agents=1 ;;
    --with-browser-pane) browser=1 ;;
    --dry-run) dry=1 ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) echo "unknown option: $a" >&2; exit 2 ;;
  esac
done

say() { printf '%s\n' "$*"; }
run() { if [ $dry = 1 ]; then say "  would: $*"; else "$@"; fi; }

command -v jq >/dev/null || { say "jq is needed (brew install jq)."; exit 1; }
[ -d "$home" ] || { say "No Herdr App home at $home. Install Herdr App (herdr.dev) and start it once."; exit 1; }
command -v node >/dev/null || say "note: node is not on PATH; the Usage section in the sidebar needs Node 18+."
command -v rg >/dev/null || [ -x /opt/homebrew/bin/rg ] || say "note: ripgrep (rg) is missing; Search and Go to File need it (brew install ripgrep)."
# Pixel HQ Plus uses two of Herdr's own built-ins: the Changes panel and the spinner. Herdr writes its
# built-in mods into the home on its first start (and restores them on every start), so they aren't in
# this repository. If they're missing, Herdr hasn't run here yet.
for need in mods/changes/main.js mods/workspace-chrome/spinner.svg; do
  [ -e "$home/$need" ] || { say "note: $need (Herdr built-in) is missing. Start Herdr App once, then run this again."; break; }
done

stamp=$(date +%Y%m%d-%H%M%S)
backup="$home/backup-pixel-hq-$stamp"
src="$here"

move_aside() { # $1: path inside the Herdr home
  [ -e "$home/$1" ] || return 0
  run mkdir -p "$backup/$(dirname "$1")"
  run mv "$home/$1" "$backup/$1"
  say "  backed up $1"
}

say "Installing Pixel HQ Plus into $home"

# The layout goes first: a mod folder Herdr sees for the first time with "place" set would
# otherwise dock a stray copy into the layout on screen.
for f in layouts/pixel-hq-plus.json layouts/pixel-hq-plus.svg themes/pixel-hq-plus.json; do
  move_aside "$f"; run mkdir -p "$home/$(dirname "$f")"; run cp "$src/$f" "$home/$f"
done
for d in "$src"/mods/*/; do
  m=$(basename "$d")
  move_aside "mods/$m"
  run mkdir -p "$home/mods/$m"
  [ -f "$d/mod.json" ] && run cp "$d/mod.json" "$home/mods/$m/"
  run cp -R "$d/." "$home/mods/$m/"
done
say "  copied $(ls -d "$src"/mods/*/ | wc -l | tr -d ' ') mods"
if [ $browser = 1 ]; then
  move_aside "mods/browser-pane"; run mkdir -p "$home/mods/browser-pane"
  run cp "$src/extras/browser-pane/mod.json" "$home/mods/browser-pane/"; run cp -R "$src/extras/browser-pane/." "$home/mods/browser-pane/"
  [ $dry = 0 ] && jq '.link_handlers = ((.link_handlers // []) | if index("browser-pane") then . else . + ["browser-pane"] end)' "$home/layouts/pixel-hq-plus.json" > "$home/layouts/pixel-hq-plus.json.tmp" && mv "$home/layouts/pixel-hq-plus.json.tmp" "$home/layouts/pixel-hq-plus.json"
  say "  added Browser Pane (web links open in terminal-browser when it can run)"
fi

# keys.json: add each section and key that is free; report the ones you already use.
keys="$home/keys.json"; [ -f "$keys" ] || echo '{}' > "$keys"
clash=$(jq -r --slurpfile add "$src/keys.json" '
  . as $mine | $add[0] | to_entries[] | .key as $s | .value | to_entries[]
  | select(($mine[$s] // {})[.key] != null and ($mine[$s][.key]) != .value)
  | "  kept yours: \($s) \(.key) = \($mine[$s][.key])  (Pixel HQ wanted \(.value))"' "$keys")
[ -n "$clash" ] && say "$clash"
if [ $dry = 0 ]; then
  mkdir -p "$backup"; cp "$keys" "$backup/keys.json"
  jq --slurpfile add "$src/keys.json" '
    reduce ($add[0] | to_entries[]) as $sec (.; .[$sec.key] = ($sec.value + (.[$sec.key] // {})))' "$keys" > "$keys.tmp" && mv "$keys.tmp" "$keys"
fi
say "  merged keys"

# programs.json: same, by program id.
progs="$home/programs.json"; [ -f "$progs" ] || echo '{"programs":{}}' > "$progs"
if [ $dry = 0 ]; then
  mkdir -p "$backup"; cp "$progs" "$backup/programs.json"
  jq --slurpfile add "$src/programs.json" '.programs = ($add[0].programs + (.programs // {}))' "$progs" > "$progs.tmp" && mv "$progs.tmp" "$progs"
fi
say "  merged programs (Rovo, Rovo Dev, Cursor, Qwen Code, Cline, Kilo Code, Junie, OpenHands, CodeBuddy, Trae, Aider, Droid, Cerebras)"

if [ $agents = 1 ]; then
  skill="$HOME/.agents/skills/herdr-core"
  [ -e "$skill" ] && { run mkdir -p "$backup"; run mv "$skill" "$backup/herdr-core-skill"; }
  run mkdir -p "$skill"; run cp -R "$here/extras/herdr-core-skill/." "$skill/"
  run chmod +x "$skill/scripts/spawn-pane.sh"
  if [ -d "$HOME/.claude" ] && [ ! -e "$HOME/.claude/skills/herdr-core" ]; then
    run mkdir -p "$HOME/.claude/skills"; run ln -s "$skill" "$HOME/.claude/skills/herdr-core"
  fi
  run mkdir -p "$HOME/.cursor/hooks"
  run cp "$here/extras/agent-status/herdr-app-status.sh" "$HOME/.cursor/hooks/"
  run chmod +x "$HOME/.cursor/hooks/herdr-app-status.sh"
  say "  installed the herdr-core skill and the status hook script."
  say "  To wire Cursor and Rovo to it, see extras/agent-status/ (nothing in their configs was changed)."
fi

[ $dry = 1 ] && { say "Dry run: nothing changed."; exit 0; }

if command -v herdr-app >/dev/null; then
  bad=0
  for d in "$home"/mods/*/; do
    m=$(basename "$d"); [ -d "$src/mods/$m" ] || [ "$m" = browser-pane -a $browser = 1 ] || continue
    herdr-app check "$d" >/dev/null 2>&1 || { say "  check FAILED: $m (run: herdr-app check $d)"; bad=1; }
  done
  [ $bad = 0 ] && say "  every mod passed herdr-app check"
  herdr-app do layout.switch --name pixel-hq-plus >/dev/null 2>&1 && say "  switched to Pixel HQ Plus" \
    || say "  open Herdr App and pick the Pixel HQ Plus layout (ctrl-shift-l)"
else
  say "  open Herdr App and pick the Pixel HQ Plus layout (ctrl-shift-l)"
fi
[ -d "$backup" ] && say "Backups: $backup"
say "Done."
